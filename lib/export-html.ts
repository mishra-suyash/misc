import type { Store } from "./types";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderOnePageHtml(store: Store) {
  const typeName = (id: string) => store.messTypes.find((type) => type.id === id)?.name || id;
  const sections = store.menus
    .map((menu) => {
      const grouped = menu.items.reduce<Record<string, typeof menu.items>>((acc, item) => {
        const key = `${item.day} - ${item.meal}`;
        acc[key] = acc[key] || [];
        acc[key].push(item);
        return acc;
      }, {});
      return `<section>
        <h2>${escapeHtml(menu.title)}</h2>
        <p class="meta">${escapeHtml(typeName(menu.messTypeId))} / ${escapeHtml(menu.diet)} / Week ${escapeHtml(menu.week)}</p>
        ${Object.entries(grouped)
          .map(
            ([label, items]) => `<h3>${escapeHtml(label)}</h3><ul>${items
              .map((item) => `<li>${escapeHtml(item.name)}${item.notes ? `<small>${escapeHtml(item.notes)}</small>` : ""}</li>`)
              .join("")}</ul>`
          )
          .join("")}
      </section>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>All Mess Menus</title>
<style>
body{font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:0;background:#f7f4ed;color:#1f2933}
main{max-width:980px;margin:0 auto;padding:32px 18px}
h1{font-size:32px;margin:0 0 24px}h2{font-size:23px;margin:0 0 6px}h3{font-size:15px;margin:20px 0 8px;color:#4b5563}
section{break-inside:avoid;border-top:2px solid #1f2933;padding:24px 0}.meta{margin:0;color:#667085}ul{columns:2;gap:28px;padding-left:20px}
li{margin:0 0 8px}small{display:block;color:#667085;margin-top:2px}@media print{body{background:white}main{padding:0}ul{columns:2}}
</style>
</head>
<body><main><h1>All Mess Menus</h1>${sections}</main></body></html>`;
}
