import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { Menu, Store } from "./types";

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "store.json");
const seedPath = path.join(dataDir, "seed.json");

const now = () => new Date().toISOString();

export const defaultStore: Store = {
  messTypes: [
    { id: "pure-veg", name: "Pure Veg Menu", active: true },
    { id: "north-indian", name: "North Indian", active: true },
    { id: "south-indian", name: "South Indian", active: true },
    { id: "unified", name: "Unified", active: true },
    { id: "protein", name: "Protein Mess", active: true }
  ],
  menus: [],
  flags: []
};

export async function readStore(): Promise<Store> {
  try {
    const raw = await readFile(storePath, "utf8");
    return JSON.parse(raw) as Store;
  } catch {
    const seed = await readSeedStore();
    await writeStore(seed);
    return seed;
  }
}

async function readSeedStore() {
  try {
    const raw = await readFile(seedPath, "utf8");
    return JSON.parse(raw) as Store;
  } catch {
    return defaultStore;
  }
}

export async function writeStore(store: Store) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(storePath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

export function touchMenu(menu: Menu): Menu {
  return { ...menu, updatedAt: now() };
}

export function makeId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}
