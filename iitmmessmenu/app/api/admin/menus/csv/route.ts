import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { menuFromCsv } from "@/lib/csv";
import { readStore, writeStore } from "@/lib/store";

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "CSV file is required." }, { status: 400 });
  }

  const text = await file.text();
  const menu = menuFromCsv(text, {
    title: String(formData.get("title") || ""),
    messTypeId: String(formData.get("messTypeId") || ""),
    diet: String(formData.get("diet") || ""),
    week: String(formData.get("week") || ""),
    source: file.name
  });

  const store = await readStore();
  store.menus.unshift(menu);
  await writeStore(store);
  return NextResponse.json({ menu });
}
