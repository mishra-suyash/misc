import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { renderOnePageHtml } from "@/lib/export-html";
import { readStore } from "@/lib/store";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const html = renderOnePageHtml(await readStore());
  return new NextResponse(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "content-disposition": "attachment; filename=all-mess-menus.html"
    }
  });
}
