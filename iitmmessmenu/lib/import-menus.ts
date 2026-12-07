import { createHash, randomUUID } from "crypto";
import { readdir, readFile } from "fs/promises";
import path from "path";
import { parseCsv } from "./csv";
import { defaultStore } from "./store";
import type { Store } from "./types";

const csvDir = path.join(process.cwd(), "menu_csv");

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function weeks(value: string) {
  const found = value.toUpperCase().match(/[ABCD]/g);
  return [...new Set(found && found.length ? found : ["A"])];
}

function weekTitle(title: string, week: string) {
  const cleaned = title.replace(/\s*\(.*?week.*?\)\s*/i, "").replace(/\s*week\s*[- ]*[A-D](\s*&\s*[A-D])?\s*/i, "").trim();
  return `${cleaned || title} - Week ${week}`;
}

export async function storeFromMenuCsvFolder(): Promise<Store> {
  const timestamp = new Date().toISOString();
  const menus = new Map<string, Store["menus"][number]>();
  const filenames = (await readdir(csvDir)).filter((file) => file.endsWith(".csv")).sort();

  for (const filename of filenames) {
    const rows = parseCsv(await readFile(path.join(csvDir, filename), "utf8"));
    for (const row of rows) {
      const title = row.title || path.basename(filename, ".csv");
      const messTypeId = row.messtypeid || "unified";
      const diet = row.diet || "Veg";
      for (const week of weeks(row.week || "A")) {
        const key = [messTypeId, diet, week, title].join("|");
        if (!menus.has(key)) {
          menus.set(key, {
            id: `menu-${slug(key)}`,
            title: weekTitle(title, week),
            messTypeId,
            diet,
            week,
            source: filename,
            createdAt: timestamp,
            updatedAt: timestamp,
            items: []
          });
        }

        const menu = menus.get(key);
        if (!menu || !row.item) continue;
        const itemKey = `${menu.id}|${row.day}|${row.meal}|${row.item}|${row.notes || ""}`;
        menu.items.push({
          id: `item-${createHash("sha1").update(itemKey).digest("hex").slice(0, 16) || randomUUID()}`,
          day: row.day || "Daily",
          meal: row.meal || "Meal",
          name: row.item,
          notes: row.notes || undefined
        });
      }
    }
  }

  return {
    messTypes: defaultStore.messTypes,
    menus: [...menus.values()].sort((a, b) =>
      [a.messTypeId, a.diet, a.week, a.title].join("|").localeCompare([b.messTypeId, b.diet, b.week, b.title].join("|"))
    ),
    flags: []
  };
}
