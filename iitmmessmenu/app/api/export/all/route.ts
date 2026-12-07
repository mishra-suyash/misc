import { NextResponse } from "next/server";
import { renderOnePageHtml } from "@/lib/export-html";
import { readStore } from "@/lib/store";

export async function GET() {
  return new NextResponse(renderOnePageHtml(await readStore()), {
    headers: { "content-type": "text/html; charset=utf-8" }
  });
}
