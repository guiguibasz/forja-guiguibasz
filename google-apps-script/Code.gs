/**
 * FORJA — Google Apps Script Bridge (Custo R$ 0 / Sem Google Cloud Console)
 *
 * Como instalar em 60 segundos:
 * 1. Crie uma nova planilha em https://sheets.new
 * 2. Vá em Extensões -> Apps Script
 * 3. Apague o código inicial, cole TODO este arquivo e salve (Cmd+S)
 * 4. (Opcional) Se quiser senha extra, preencha SYNC_TOKEN abaixo; se deixar "" funciona direto pela URL secreta
 * 5. Selecione a função "setupSheet" no menu superior e clique em "Executar" (cria as 4 abas e cabeçalhos!)
 * 6. Clique em "Implantar" -> "Nova implantação" -> Tipo: "App da Web"
 *    - Executar como: "Eu"
 *    - Quem pode acessar: "Qualquer pessoa"
 * 7. Copie a URL gerada (/exec) e cole no app Forja na aba "Instinct".
 */

var SYNC_TOKEN = "";

var TABS = {
  PLANS: "Planos_Treino",
  LOGS: "Sessoes_Log",
  EXERCISES: "Exercicios_Base",
  METRICS: "Medidas_Evolucao",
};

var HEADERS = {
  Planos_Treino: [
    "plan_id",
    "plan_name",
    "is_active",
    "day_id",
    "day_name",
    "day_order",
    "exercise_order",
    "exercise_id",
    "exercise_name",
    "muscle_group",
    "target_sets",
    "target_reps",
    "rest_seconds",
    "notes",
    "updated_at",
    "weekdays",
  ],
  Sessoes_Log: [
    "log_id",
    "date",
    "timestamp",
    "source",
    "plan_id",
    "day_name",
    "exercise_id",
    "exercise_name",
    "set_number",
    "weight_kg",
    "reps",
    "rpe",
    "status",
    "notes",
  ],
  Exercicios_Base: [
    "exercise_id",
    "name",
    "muscle_group",
    "equipment",
    "cues",
    "common_mistakes",
    "youtube_query",
  ],
  Medidas_Evolucao: [
    "entry_id",
    "date",
    "weight_kg",
    "body_fat_pct",
    "waist_cm",
    "notes",
    "source",
  ],
};

function setupSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HEADERS).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    var expected = HEADERS[tabName];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(expected);
    } else if (sheet.getLastColumn() < expected.length) {
      sheet.getRange(1, 1, 1, expected.length).setValues([expected]);
    }
    var headerRange = sheet.getRange(1, 1, 1, expected.length);
    headerRange
      .setBackground("#09090b")
      .setFontColor("#10b981")
      .setFontWeight("bold");
    sheet.setFrozenRows(1);
  });
}

function doGet(e) {
  return handleRequest({
    action: (e && e.parameter && e.parameter.action) || "ping",
    token: (e && e.parameter && e.parameter.token) || "",
    payload: {},
  });
}

function doPost(e) {
  var body = {};
  if (e && e.postData && e.postData.contents) {
    body = JSON.parse(e.postData.contents);
  }
  return handleRequest(body);
}

function handleRequest(body) {
  try {
    var expectedToken = String(SYNC_TOKEN || "").trim();
    if (expectedToken && expectedToken !== "troque-por-um-token-secreto") {
      if (String(body.token || "").trim() !== expectedToken) {
        return jsonResponse({ error: "Token inválido." });
      }
    }

    setupSheet();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var action = body.action || "ping";

    if (action === "ping") {
      return jsonResponse({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
      });
    }

    if (action === "pull") {
      return jsonResponse({
        ok: true,
        spreadsheetUrl: ss.getUrl(),
        planRows: readObjects(ss.getSheetByName(TABS.PLANS)),
        logRows: readObjects(ss.getSheetByName(TABS.LOGS)),
        metricRows: readObjects(ss.getSheetByName(TABS.METRICS)),
      });
    }

    if (action === "push") {
      var payload = body.payload || {};
      if (payload.sets && payload.sets.length > 0) {
        upsertRows(ss.getSheetByName(TABS.LOGS), HEADERS.Sessoes_Log, "log_id", payload.sets);
      }
      if (payload.metrics && payload.metrics.length > 0) {
        upsertRows(ss.getSheetByName(TABS.METRICS), HEADERS.Medidas_Evolucao, "entry_id", payload.metrics);
      }
      if (payload.plans && payload.plans.length > 0) {
        replacePlanRows(ss.getSheetByName(TABS.PLANS), HEADERS.Planos_Treino, payload.plans);
      }
      return jsonResponse({ ok: true, spreadsheetUrl: ss.getUrl() });
    }

    return jsonResponse({ error: "Ação desconhecida: " + action });
  } catch (err) {
    return jsonResponse({ error: err.message || String(err) });
  }
}

function readObjects(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) {
    return String(h || "").trim();
  });
  var out = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var obj = {};
    var hasAny = false;
    for (var j = 0; j < headers.length; j++) {
      var val = row[j];
      if (val instanceof Date) {
        val = Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
      }
      if (val !== "" && val !== null && val !== undefined) hasAny = true;
      if (headers[j]) obj[headers[j]] = val;
    }
    if (hasAny) out.push(obj);
  }
  return out;
}

function upsertRows(sheet, headers, idField, items) {
  var values = sheet.getDataRange().getValues();
  var rowHeaders = values.length > 0 ? values[0].map(String) : headers;
  var idCol = rowHeaders.indexOf(idField);
  var indexById = {};
  for (var i = 1; i < values.length; i++) {
    var id = idCol >= 0 ? String(values[i][idCol] || "").trim() : "";
    if (id) indexById[id] = i + 1;
  }

  items.forEach(function (item) {
    var ordered = rowHeaders.map(function (h) {
      return item[h] !== undefined ? item[h] : "";
    });
    var idVal = String(item[idField] || "").trim();
    if (idVal && indexById[idVal]) {
      sheet.getRange(indexById[idVal], 1, 1, ordered.length).setValues([ordered]);
    } else {
      sheet.appendRow(ordered);
      if (idVal) indexById[idVal] = sheet.getLastRow();
    }
  });
}

function replacePlanRows(sheet, headers, incomingPlanRows) {
  var targetPlanIds = {};
  var hasIncomingActive = false;
  incomingPlanRows.forEach(function (r) {
    targetPlanIds[String(r.plan_id)] = true;
    if (String(r.is_active).toUpperCase() === "TRUE") {
      hasIncomingActive = true;
    }
  });

  var existing = readObjects(sheet)
    .filter(function (r) {
      return !targetPlanIds[String(r.plan_id)];
    })
    .map(function (r) {
      if (hasIncomingActive) {
        r.is_active = "FALSE";
      }
      return r;
    });

  var allRows = [headers];
  existing.concat(incomingPlanRows).forEach(function (obj) {
    allRows.push(
      headers.map(function (h) {
        return obj[h] !== undefined ? obj[h] : "";
      })
    );
  });

  sheet.clearContents();
  sheet.getRange(1, 1, allRows.length, headers.length).setValues(allRows);
  sheet
    .getRange(1, 1, 1, headers.length)
    .setBackground("#09090b")
    .setFontColor("#10b981")
    .setFontWeight("bold");
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
