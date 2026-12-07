import { NextRequest, NextResponse } from "next/server";
import { createSessionCookie, setAdminCookie, verifyPassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const { password } = await request.json();
  if (!verifyPassword(password || "")) {
    return NextResponse.json({ error: "Invalid password." }, { status: 401 });
  }
  await setAdminCookie(createSessionCookie());
  return NextResponse.json({ ok: true });
}
