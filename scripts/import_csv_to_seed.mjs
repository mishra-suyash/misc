import { randomUUID, createHash } from "crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import path from "path";

const csvDir = path.join(process.cwd(), "menu_csv");
const dataDir = path.join(process.cwd(), "data");
const seedPath = path.join(dataDir, "seed.json");
const storePath = path.join(dataDir, "store.json");

const messTypes = [
  { id: "pure-veg", name: "Pure Veg Menu", active: true },
  { id: "north-indian", name: "North Indian", active: true },
  { id: "south-indian", name: "South Indian", active: true },
  { id: "unified", name: "Unified", active: true },
  { id: "protein", name: "Protein Mess", active: true }
];

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function parseCsv(input) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  if (!rows.length) return [];

  const headers = rows[0].map((value) => value.trim());
  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, (values[index] || "").trim()]))
  );
}

function weeks(value) {
  const found = String(value || "")
    .toUpperCase()
    .match(/[ABCD]/g);
  return [...new Set(found && found.length ? found : ["A"])];
}

const now = new Date().toISOString();
const menus = new Map();

for (const filename of readdirSync(csvDir).filter((file) => file.endsWith(".csv")).sort()) {
  const filePath = path.join(csvDir, filename);
  for (const row of parseCsv(readFileSync(filePath, "utf8"))) {
    for (const week of weeks(row.week)) {
      const title = row.title || path.basename(filename, ".csv");
      const key = [row.messTypeId || "unified", row.diet || "Veg", week, title].join("|");
      if (!menus.has(key)) {
        const idBase = slug(key);
        menus.set(key, {
          id: `menu-${idBase}`,
          title: weekTitle(title, week),
          messTypeId: row.messTypeId || "unified",
          diet: row.diet || "Veg",
          week,
          source: filename,
          createdAt: now,
          updatedAt: now,
          items: []
        });
      }
      const menu = menus.get(key);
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

function weekTitle(title, week) {
  const cleaned = title.replace(/\s*\(.*?week.*?\)\s*/i, "").replace(/\s*week\s*[- ]*[A-D](\s*&\s*[A-D])?\s*/i, "").trim();
  return `${cleaned || title} - Week ${week}`;
}

const store = {
  messTypes,
  menus: [...menus.values()].sort((a, b) =>
    [a.messTypeId, a.diet, a.week, a.title].join("|").localeCompare([b.messTypeId, b.diet, b.week, b.title].join("|"))
  ),
  flags: []
};

mkdirSync(dataDir, { recursive: true });
writeFileSync(seedPath, `${JSON.stringify(store, null, 2)}\n`);
writeFileSync(storePath, `${JSON.stringify(store, null, 2)}\n`);
console.log(`Imported ${store.menus.length} menus and ${store.menus.reduce((sum, menu) => sum + menu.items.length, 0)} items.`);
