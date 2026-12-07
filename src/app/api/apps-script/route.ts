import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const filePath = path.join(
      process.cwd(),
      "google-apps-script",
      "Code.gs"
    );
    const code = await readFile(filePath, "utf8");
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
