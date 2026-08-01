import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore, makeId } from "@/lib/store";

export async function POST(request: NextRequest) {
  const body = await request.json();
  if (!body.menuId || !body.itemName || !body.message) {
    return NextResponse.json({ error: "Missing flag details." }, { status: 400 });
  }

  const store = await readStore();
  store.flags.unshift({
    id: makeId("flag"),
    menuId: body.menuId,
    itemId: body.itemId,
    itemName: body.itemName,
    day: body.day || "",
    meal: body.meal || "",
    message: body.message,
    status: "open",
    createdAt: new Date().toISOString()
  });
  await writeStore(store);
  return NextResponse.json({ ok: true });
}
