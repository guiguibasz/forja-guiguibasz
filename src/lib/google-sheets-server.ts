import { createSign } from "node:crypto";
import { SHEET_HEADERS, SHEET_TABS } from "@/lib/sheets-normalizer";

export interface ServiceAccountCredentials {
  sheetId: string;
  clientEmail: string;
  privateKey: string;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/**
 * Generates an OAuth2 access token using a Google Service Account private key
 * via Node's built-in crypto module (zero external googleapis dependency).
 */
async function getServiceAccountAccessToken(
  creds: ServiceAccountCredentials
): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: creds.clientEmail,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: nowSec + 3600,
      iat: nowSec,
    })
  );

  const unsigned = `${header}.${claim}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64UrlEncode(
    signer.sign(creds.privateKey.replace(/\\n/g, "\n"))
  );

  const jwt = `${unsigned}.${signature}`;
  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Falha ao autenticar Service Account: ${errText}`);
  }

  const data = (await resp.json()) as { access_token: string };
  return data.access_token;
}

function valuesToObjects(values: unknown[][] | undefined): Record<string, unknown>[] {
  if (!values || values.length < 2) return [];
  const headers = values[0].map((h) => String(h ?? "").trim());
  const rows: Record<string, unknown>[] = [];
  for (let i = 1; i < values.length; i += 1) {
    const rowArr = values[i];
    if (!rowArr || rowArr.every((cell) => String(cell ?? "").trim() === "")) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    headers.forEach((header, idx) => {
      if (header) obj[header] = rowArr[idx] ?? "";
    });
    rows.push(obj);
  }
  return rows;
}

async function sheetsFetch(
  creds: ServiceAccountCredentials,
  token: string,
  path: string,
  init?: RequestInit
) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${creds.sheetId}${path}`;
  const resp = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!resp.ok) {
    const msg = await resp.text();
    throw new Error(`Google Sheets API (${resp.status}): ${msg}`);
  }
  return resp.json();
}

async function ensureTabsExist(
  creds: ServiceAccountCredentials,
  token: string
) {
  const meta = (await sheetsFetch(
    creds,
    token,
    "?fields=sheets.properties.title,spreadsheetUrl"
  )) as {
    spreadsheetUrl?: string;
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const existing = new Set(
    (meta.sheets ?? [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const missing = Object.values(SHEET_TABS).filter((tab) => !existing.has(tab));
  if (missing.length > 0) {
    await sheetsFetch(creds, token, ":batchUpdate", {
      method: "POST",
      body: JSON.stringify({
        requests: missing.map((title) => ({
          addSheet: { properties: { title } },
        })),
      }),
    });

    for (const tab of missing) {
      await sheetsFetch(
        creds,
        token,
        `/values/${encodeURIComponent(tab)}!A1:append?valueInputOption=RAW`,
        {
          method: "POST",
          body: JSON.stringify({ values: [SHEET_HEADERS[tab]] }),
        }
      );
    }
  }

  return meta.spreadsheetUrl;
}

export async function pullWithServiceAccount(creds: ServiceAccountCredentials) {
  const token = await getServiceAccountAccessToken(creds);
  const spreadsheetUrl = await ensureTabsExist(creds, token);

  const ranges = [
    `${SHEET_TABS.PLANS}!A:P`,
    `${SHEET_TABS.LOGS}!A:N`,
    `${SHEET_TABS.METRICS}!A:G`,
  ]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join("&");

  const data = (await sheetsFetch(
    creds,
    token,
    `/values:batchGet?${ranges}`
  )) as {
    valueRanges?: Array<{ values?: unknown[][] }>;
  };

  const vr = data.valueRanges ?? [];
  return {
    planRows: valuesToObjects(vr[0]?.values),
    logRows: valuesToObjects(vr[1]?.values),
    metricRows: valuesToObjects(vr[2]?.values),
    spreadsheetUrl,
  };
}

async function upsertTabRows(
  creds: ServiceAccountCredentials,
  token: string,
  tabName: keyof typeof SHEET_HEADERS,
  idField: string,
  incomingRows: Record<string, string | number>[]
) {
  if (incomingRows.length === 0) return;

  const headers = SHEET_HEADERS[tabName];
  const existingData = (await sheetsFetch(
    creds,
    token,
    `/values/${encodeURIComponent(tabName)}!A:Z`
  )) as { values?: unknown[][] };

  const rawRows = existingData.values ?? [];
  const headerRow =
    rawRows.length > 0
      ? rawRows[0].map((h) => String(h ?? "").trim())
      : headers;

  const existingIds = new Map<string, number>();
  const idColIdx = headerRow.indexOf(idField);
  for (let i = 1; i < rawRows.length; i += 1) {
    const idVal = idColIdx >= 0 ? String(rawRows[i][idColIdx] ?? "").trim() : "";
    if (idVal) existingIds.set(idVal, i + 1);
  }

  const toAppend: (string | number)[][] = [];
  const updateBatch: Array<{ range: string; values: (string | number)[][] }> = [];

  for (const row of incomingRows) {
    const ordered = headerRow.map((h) => row[h] ?? "");
    const rowId = String(row[idField] ?? "").trim();
    const existingRowNum = rowId ? existingIds.get(rowId) : undefined;
    if (existingRowNum) {
      updateBatch.push({
        range: `${tabName}!A${existingRowNum}`,
        values: [ordered],
      });
    } else {
      toAppend.push(ordered);
    }
  }

  if (updateBatch.length > 0) {
    await sheetsFetch(creds, token, "/values:batchUpdate", {
      method: "POST",
      body: JSON.stringify({
        valueInputOption: "USER_ENTERED",
        data: updateBatch,
      }),
    });
  }

  if (toAppend.length > 0) {
    await sheetsFetch(
      creds,
      token,
      `/values/${encodeURIComponent(tabName)}!A1:append?valueInputOption=USER_ENTERED`,
      {
        method: "POST",
        body: JSON.stringify({ values: toAppend }),
      }
    );
  }
}

export async function pushWithServiceAccount(
  creds: ServiceAccountCredentials,
  payload: {
    sets: Record<string, string | number>[];
    plans: Record<string, string | number>[];
    metrics: Record<string, string | number>[];
  }
) {
  const token = await getServiceAccountAccessToken(creds);
  await ensureTabsExist(creds, token);

  await upsertTabRows(creds, token, SHEET_TABS.LOGS, "log_id", payload.sets);
  await upsertTabRows(creds, token, SHEET_TABS.METRICS, "entry_id", payload.metrics);

  // Replace plan rows cleanly for any updated plan_ids
  if (payload.plans.length > 0) {
    const planIds = new Set(payload.plans.map((p) => String(p.plan_id)));
    const hasIncomingActive = payload.plans.some(
      (p) => String(p.is_active).toUpperCase() === "TRUE"
    );
    const current = (await sheetsFetch(
      creds,
      token,
      `/values/${encodeURIComponent(SHEET_TABS.PLANS)}!A:P`
    )) as { values?: unknown[][] };
    const existingObjs = valuesToObjects(current.values)
      .filter((r) => !planIds.has(String(r.plan_id ?? "")))
      .map((r) => (hasIncomingActive ? { ...r, is_active: "FALSE" } : r));

    const headers = SHEET_HEADERS[SHEET_TABS.PLANS];
    const combined = [
      headers,
      ...existingObjs.map((obj) => headers.map((h) => String(obj[h] ?? ""))),
      ...payload.plans.map((obj) => headers.map((h) => obj[h] ?? "")),
    ];

    await sheetsFetch(
      creds,
      token,
      `/values/${encodeURIComponent(SHEET_TABS.PLANS)}!A:P:clear`,
      { method: "POST" }
    );
    await sheetsFetch(
      creds,
      token,
      `/values/${encodeURIComponent(SHEET_TABS.PLANS)}!A1?valueInputOption=USER_ENTERED`,
      {
        method: "PUT",
        body: JSON.stringify({ values: combined }),
      }
    );
  }
}
