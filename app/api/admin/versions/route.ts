import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { activateVersion, readVersionIndex } from "@/lib/store";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await readVersionIndex());
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { versionId } = (await request.json()) as { versionId?: string };
  if (!versionId) return NextResponse.json({ error: "Version is required." }, { status: 400 });

  const result = await activateVersion(versionId);
  if (!result) return NextResponse.json({ error: "Version was not found." }, { status: 404 });

  return NextResponse.json({ activeVersion: result.version, store: result.store });
}
