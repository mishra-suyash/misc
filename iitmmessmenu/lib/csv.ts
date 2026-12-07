import { randomUUID } from "crypto";
import type { CsvRow, Menu, MenuItem } from "./types";

const normalized = (value: string) => value.trim().toLowerCase().replace(/[\s_-]+/g, "");

function parseLine(line: string) {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      i += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell.trim());
  return cells;
}

export function parseCsv(input: string): CsvRow[] {
  const lines = input.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter(Boolean);
  if (!lines.length) return [];
  const headers = parseLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = parseLine(line);
    return headers.reduce<CsvRow>((row, header, index) => {
      row[normalized(header)] = cells[index] || "";
      return row;
    }, {});
  });
}

function get(row: CsvRow, names: string[]) {
  for (const name of names) {
    const value = row[normalized(name)];
    if (value) return value;
  }
  return "";
}

export function menuFromCsv(text: string, fallback: Partial<Menu>): Menu {
  const rows = parseCsv(text);
  const items: MenuItem[] = rows
    .map((row) => ({
      id: randomUUID(),
      day: get(row, ["day", "weekday"]) || "Daily",
      meal: get(row, ["meal", "slot", "type"]) || "Meal",
      name: get(row, ["item", "items", "menu", "name", "dish"]),
      notes: get(row, ["notes", "note", "remarks"])
    }))
    .filter((item) => item.name);

  const first = rows[0] || {};
  const timestamp = new Date().toISOString();
  return {
    id: fallback.id || `menu-${randomUUID()}`,
    title: fallback.title || get(first, ["title"]) || "Uploaded Menu",
    messTypeId: fallback.messTypeId || get(first, ["messTypeId", "messType"]) || "unified",
    diet: fallback.diet || get(first, ["diet"]) || "Veg",
    week: fallback.week || get(first, ["week"]) || "A",
    source: fallback.source || "CSV upload",
    createdAt: fallback.createdAt || timestamp,
    updatedAt: timestamp,
    items
  };
}

export function toCsv(menu: Menu) {
  const rows = ["title,messTypeId,diet,week,day,meal,item,notes"];
  for (const item of menu.items) {
    rows.push([menu.title, menu.messTypeId, menu.diet, menu.week, item.day, item.meal, item.name, item.notes || ""].map(quote).join(","));
  }
  return rows.join("\n");
}

function quote(value: string) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
