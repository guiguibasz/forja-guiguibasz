import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get("token") ?? "").trim();

  try {
    const filePath = path.join(
      process.cwd(),
      "google-apps-script",
      "Code.gs"
    );
    let code = await readFile(filePath, "utf8");
    if (token) {
      code = code.replace(
        /var SYNC_TOKEN = "[^"]*";/,
        `var SYNC_TOKEN = ${JSON.stringify(token)};`
      );
    }
    return new NextResponse(code, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch {
    return NextResponse.json(
      { error: "Arquivo google-apps-script/Code.gs não encontrado." },
      { status: 404 }
    );
  }
}
