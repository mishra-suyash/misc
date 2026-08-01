import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { DataVersion, Menu, Store, VersionIndex } from "./types";

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "store.json");
const seedPath = path.join(dataDir, "seed.json");
const versionsDir = path.join(dataDir, "versions");
const versionIndexPath = path.join(dataDir, "versions.json");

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

export async function readVersionIndex(): Promise<VersionIndex> {
  try {
    const raw = await readFile(versionIndexPath, "utf8");
    const index = JSON.parse(raw) as VersionIndex;
    return { activeVersionId: index.activeVersionId, versions: index.versions || [] };
  } catch {
    return { versions: [] };
  }
}

export async function writeVersionIndex(index: VersionIndex) {
  await mkdir(dataDir, { recursive: true });
  await writeFile(versionIndexPath, `${JSON.stringify(index, null, 2)}\n`, "utf8");
}

export async function saveVersion(store: Store, details: Pick<DataVersion, "label" | "source">) {
  const createdAt = now();
  const id = `version-${createdAt.replace(/[^0-9]/g, "")}-${randomUUID().slice(0, 8)}`;
  const filename = `${id}.json`;
  const version: DataVersion = {
    id,
    label: details.label,
    source: details.source,
    createdAt,
    filename,
    menuCount: store.menus.length,
    itemCount: store.menus.reduce((sum, menu) => sum + menu.items.length, 0)
  };

  await mkdir(versionsDir, { recursive: true });
  await writeFile(path.join(versionsDir, filename), `${JSON.stringify(store, null, 2)}\n`, "utf8");

  const index = await readVersionIndex();
  await writeVersionIndex({ ...index, versions: [version, ...index.versions.filter((item) => item.id !== id)] });
  return version;
}

export async function readVersionStore(versionId: string) {
  const index = await readVersionIndex();
  const version = index.versions.find((item) => item.id === versionId);
  if (!version) return null;
  const raw = await readFile(path.join(versionsDir, version.filename), "utf8");
  return { version, store: JSON.parse(raw) as Store };
}

export async function activateVersion(versionId: string) {
  const result = await readVersionStore(versionId);
  if (!result) return null;
  await writeStore(result.store);
  const index = await readVersionIndex();
  await writeVersionIndex({ ...index, activeVersionId: versionId });
  return result;
}

export function touchMenu(menu: Menu): Menu {
  return { ...menu, updatedAt: now() };
}

export function makeId(prefix: string) {
  return `${prefix}-${randomUUID()}`;
}
