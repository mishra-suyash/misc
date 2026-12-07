import { NextResponse } from "next/server";
import { readStore } from "@/lib/store";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({
    messTypes: store.messTypes.filter((type) => type.active),
    menus: store.menus
  });
}
