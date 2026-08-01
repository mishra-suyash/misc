"use client";

import { Check, DatabaseBackup, Download, LogOut, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { DataVersion, Menu, MenuFlag, MenuItem, MessType, Store, VersionIndex } from "@/lib/types";

const blankStore: Store = { messTypes: [], menus: [], flags: [] };
const newItem = (): MenuItem => ({ id: crypto.randomUUID(), day: "Monday", meal: "Breakfast", name: "" });

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [store, setStore] = useState<Store>(blankStore);
  const [selectedMenuId, setSelectedMenuId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [importingAll, setImportingAll] = useState(false);
  const [switchingVersion, setSwitchingVersion] = useState(false);
  const [versions, setVersions] = useState<VersionIndex>({ versions: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    loadState();
  }, []);

  const selectedMenu = useMemo(() => store.menus.find((menu) => menu.id === selectedMenuId) || store.menus[0], [selectedMenuId, store.menus]);

  async function loadState() {
    const response = await fetch("/api/admin/state");
    if (response.status === 401) {
      setLoggedIn(false);
      return;
    }
    const data = (await response.json()) as Store;
    setStore(data);
    setSelectedMenuId((current) => current || data.menus[0]?.id || "");
    setLoggedIn(true);
    await loadVersions();
  }

  async function loadVersions() {
    const response = await fetch("/api/admin/versions");
    if (response.ok) {
      setVersions((await response.json()) as VersionIndex);
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (!response.ok) {
      setError("Invalid password.");
      return;
    }
    setPassword("");
    await loadState();
  }

  async function save(nextStore = store) {
    const response = await fetch("/api/admin/state", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(nextStore)
    });
    if (response.ok) await loadState();
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setLoggedIn(false);
  }

  function updateStore(next: Store) {
    setStore(next);
  }

  function upsertMessType(type: MessType) {
    updateStore({
      ...store,
      messTypes: store.messTypes.some((item) => item.id === type.id) ? store.messTypes.map((item) => (item.id === type.id ? type : item)) : [...store.messTypes, type]
    });
  }

  function updateMenu(menu: Menu) {
    updateStore({
      ...store,
      menus: store.menus.map((item) => (item.id === menu.id ? { ...menu, updatedAt: new Date().toISOString() } : item))
    });
  }

  async function uploadCsv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploading(true);
    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/menus/csv", { method: "POST", body: formData });
    setUploading(false);
    if (response.ok) {
      event.currentTarget.reset();
      await loadState();
    }
  }

  async function importAllCsv() {
    setImportingAll(true);
    const response = await fetch("/api/admin/menus/import-all", { method: "POST" });
    setImportingAll(false);
    if (response.ok) {
      const data = (await response.json()) as { store: Store };
      setStore(data.store);
      setSelectedMenuId(data.store.menus[0]?.id || "");
      await loadVersions();
    }
  }

  async function selectVersion(versionId: string) {
    if (!versionId || versionId === versions.activeVersionId) return;
    setSwitchingVersion(true);
    const response = await fetch("/api/admin/versions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ versionId })
    });
    setSwitchingVersion(false);
    if (response.ok) {
      const data = (await response.json()) as { store: Store };
      setStore(data.store);
      setSelectedMenuId(data.store.menus[0]?.id || "");
      await loadVersions();
    }
  }

  function setFlagStatus(flag: MenuFlag, status: MenuFlag["status"]) {
    updateStore({
      ...store,
      flags: store.flags.map((item) => (item.id === flag.id ? { ...item, status, resolvedAt: new Date().toISOString() } : item))
    });
  }

  if (!loggedIn) {
    return (
      <main className="shell">
        <div className="container">
          <form className="panel stack" onSubmit={login} style={{ maxWidth: 420, margin: "10vh auto" }}>
            <div>
              <h1>Admin</h1>
              <p className="subtle">Use `ADMIN_PASSWORD` from the environment. Development fallback is `admin`.</p>
            </div>
            <label className="field">
              <span>Password</span>
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus />
            </label>
            {error ? <p className="meta">{error}</p> : null}
            <button className="button primary">Login</button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="logo">A</div>
          <div>
            <h1>Admin Dashboard</h1>
            <p className="subtle">Manage mess options, menus, CSV uploads, and user flags.</p>
          </div>
        </div>
        <div className="actions">
          <a className="button" href="/api/admin/export/all">
            <Download size={16} /> Export HTML
          </a>
          <button className="button" onClick={() => save()}>
            <Save size={16} /> Save
          </button>
          <button className="button" onClick={logout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <div className="container admin-grid">
        <aside className="stack">
          <section className="panel stack">
            <h2>Mess Options</h2>
            {store.messTypes.map((type) => (
              <div className="stack" key={type.id}>
                <input value={type.name} onChange={(event) => upsertMessType({ ...type, name: event.target.value })} />
                <label className="row">
                  <span className="label">Active</span>
                  <input style={{ width: 20 }} type="checkbox" checked={type.active} onChange={(event) => upsertMessType({ ...type, active: event.target.checked })} />
                </label>
              </div>
            ))}
            <button className="button" onClick={() => upsertMessType({ id: `mess-${crypto.randomUUID()}`, name: "New Mess Type", active: true })}>
              <Plus size={16} /> Add mess option
            </button>
          </section>

          <section className="panel stack">
            <h2>CSV Upload</h2>
            <form className="stack" onSubmit={uploadCsv}>
              <input name="title" placeholder="Menu title" />
              <select name="messTypeId" defaultValue={store.messTypes[0]?.id}>
                {store.messTypes.map((type) => (
                  <option value={type.id} key={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
              <input name="diet" placeholder="Diet, e.g. Veg" />
              <input name="week" placeholder="Week, e.g. A" />
              <input name="file" type="file" accept=".csv,text/csv" required />
              <button className="button primary" disabled={uploading}>
                <Upload size={16} /> {uploading ? "Uploading..." : "Create menu"}
              </button>
            </form>
            <p className="meta">CSV columns: day, meal, item, notes. Optional: title, messTypeId, diet, week.</p>
          </section>

          <section className="panel stack">
            <h2>Data Versions</h2>
            <label className="field">
              <span>Active Version</span>
              <select value={versions.activeVersionId || ""} onChange={(event) => selectVersion(event.target.value)} disabled={switchingVersion || !versions.versions.length}>
                <option value="">Current unsaved data</option>
                {versions.versions.map((version) => (
                  <option value={version.id} key={version.id}>
                    {version.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="button primary" onClick={importAllCsv} disabled={importingAll}>
              <DatabaseBackup size={16} /> {importingAll ? "Importing..." : "Import all CSVs"}
            </button>
            <VersionSummary version={versions.versions.find((version) => version.id === versions.activeVersionId)} />
          </section>
        </aside>

        <section className="stack">
          <section className="panel stack">
            <div className="actions">
              <h2>Menus</h2>
              <button
                className="button"
                onClick={() => {
                  const timestamp = new Date().toISOString();
                  const menu: Menu = {
                    id: `menu-${crypto.randomUUID()}`,
                    title: "New Menu",
                    messTypeId: store.messTypes[0]?.id || "unified",
                    diet: "Veg",
                    week: "A",
                    source: "Manual",
                    createdAt: timestamp,
                    updatedAt: timestamp,
                    items: [newItem()]
                  };
                  updateStore({ ...store, menus: [menu, ...store.menus] });
                  setSelectedMenuId(menu.id);
                }}
              >
                <Plus size={16} /> New menu
              </button>
            </div>
            <select value={selectedMenu?.id || ""} onChange={(event) => setSelectedMenuId(event.target.value)}>
              {store.menus.map((menu) => (
                <option key={menu.id} value={menu.id}>
                  {menu.title}
                </option>
              ))}
            </select>

            {selectedMenu ? (
              <MenuEditor
                menu={selectedMenu}
                messTypes={store.messTypes}
                onChange={updateMenu}
                onDelete={() => {
                  const next = { ...store, menus: store.menus.filter((menu) => menu.id !== selectedMenu.id) };
                  updateStore(next);
                  setSelectedMenuId(next.menus[0]?.id || "");
                }}
              />
            ) : (
              <div className="empty">No menus yet.</div>
            )}
          </section>

          <section className="panel stack">
            <h2>User Flags</h2>
            {store.flags.length ? (
              store.flags.map((flag) => (
                <article className={`flag ${flag.status}`} key={flag.id}>
                  <div className="actions">
                    <div>
                      <strong>{flag.itemName}</strong>
                      <p className="meta">
                        {flag.day} / {flag.meal} / {flag.status}
                      </p>
                    </div>
                    <div className="actions">
                      <button className="icon-button" title="Accept flag" onClick={() => setFlagStatus(flag, "accepted")}>
                        <Check size={16} />
                      </button>
                      <button className="icon-button" title="Reject flag" onClick={() => setFlagStatus(flag, "rejected")}>
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                  <p>{flag.message}</p>
                </article>
              ))
            ) : (
              <div className="empty">No submitted flags.</div>
            )}
          </section>
        </section>
      </div>
    </main>
  );
}

function MenuEditor({
  menu,
  messTypes,
  onChange,
  onDelete
}: {
  menu: Menu;
  messTypes: MessType[];
  onChange: (menu: Menu) => void;
  onDelete: () => void;
}) {
  const setItem = (item: MenuItem) => onChange({ ...menu, items: menu.items.map((value) => (value.id === item.id ? item : value)) });

  return (
    <div className="stack">
      <div className="editor-grid">
        <label className="field">
          <span>Title</span>
          <input value={menu.title} onChange={(event) => onChange({ ...menu, title: event.target.value })} />
        </label>
        <label className="field">
          <span>Mess Type</span>
          <select value={menu.messTypeId} onChange={(event) => onChange({ ...menu, messTypeId: event.target.value })}>
            {messTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Diet</span>
          <input value={menu.diet} onChange={(event) => onChange({ ...menu, diet: event.target.value })} />
        </label>
        <label className="field">
          <span>Week</span>
          <input value={menu.week} onChange={(event) => onChange({ ...menu, week: event.target.value })} />
        </label>
      </div>

      <div className="actions">
        <h3>Items</h3>
        <button className="button" onClick={() => onChange({ ...menu, items: [...menu.items, newItem()] })}>
          <Plus size={16} /> Add item
        </button>
      </div>

      {menu.items.map((item) => (
        <div className="item-editor" key={item.id}>
          <input value={item.day} onChange={(event) => setItem({ ...item, day: event.target.value })} placeholder="Day" />
          <input value={item.meal} onChange={(event) => setItem({ ...item, meal: event.target.value })} placeholder="Meal" />
          <textarea value={item.name} onChange={(event) => setItem({ ...item, name: event.target.value })} placeholder="Menu item" />
          <button className="icon-button" title="Remove item" onClick={() => onChange({ ...menu, items: menu.items.filter((value) => value.id !== item.id) })}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}

      <div className="actions">
        <button className="button danger" onClick={onDelete}>
          <Trash2 size={16} /> Delete menu
        </button>
      </div>
    </div>
  );
}

function VersionSummary({ version }: { version?: DataVersion }) {
  if (!version) {
    return <p className="meta">No saved version is active yet.</p>;
  }

  return (
    <p className="meta">
      {version.menuCount} menus / {version.itemCount} items / {version.source}
    </p>
  );
}
