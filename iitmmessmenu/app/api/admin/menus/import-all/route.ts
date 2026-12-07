import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { storeFromMenuCsvFolder } from "@/lib/import-menus";
import { readStore, readVersionIndex, saveVersion, writeStore, writeVersionIndex } from "@/lib/store";

export async function POST() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const currentStore = await readStore();
  const backup = await saveVersion(currentStore, {
    label: `Backup before CSV import - ${new Date().toLocaleString("en-IN")}`,
    source: "Current active data"
  });

  const nextStore = await storeFromMenuCsvFolder();
  const imported = await saveVersion(nextStore, {
    label: `CSV import - ${new Date().toLocaleString("en-IN")}`,
    source: "menu_csv"
  });

  await writeStore(nextStore);
  const index = await readVersionIndex();
  await writeVersionIndex({ ...index, activeVersionId: imported.id });

  return NextResponse.json({ backup, activeVersion: imported, store: nextStore });
}
