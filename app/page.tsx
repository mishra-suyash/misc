"use client";

import { AlertTriangle, CalendarDays, ChevronLeft, ChevronRight, ExternalLink, Flag } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Menu, MenuItem, MessType } from "@/lib/types";

type PublicState = {
  messTypes: MessType[];
  menus: Menu[];
};

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday", "Daily"];
const meals = ["Breakfast", "Lunch", "Snacks", "Dinner", "Meal"];
const weekCycle = ["A", "B", "C", "D"];
const weekAnchor = process.env.NEXT_PUBLIC_WEEK_A_START || "2026-07-27";

function localDateInput(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function dayFromDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return days[(date.getDay() + 6) % 7];
}

function weekFromDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  const anchor = new Date(`${weekAnchor}T00:00:00`);
  const diffWeeks = Math.floor((date.getTime() - anchor.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return weekCycle[((diffWeeks % 4) + 4) % 4];
}

function shiftDate(value: string, daysToAdd: number) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + daysToAdd);
  return localDateInput(date);
}

export default function Home() {
  const [state, setState] = useState<PublicState>({ messTypes: [], menus: [] });
  const [messTypeId, setMessTypeId] = useState("");
  const [diet, setDiet] = useState("");
  const [week, setWeek] = useState("");
  const [date, setDate] = useState(localDateInput);
  const [day, setDay] = useState(() => dayFromDate(localDateInput()));
  const [flagItem, setFlagItem] = useState<{ menu: Menu; item: MenuItem } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/state")
      .then((response) => response.json())
      .then((data: PublicState) => {
        setState(data);
        const todayWeek = weekFromDate(localDateInput());
        const preferredType = data.menus.some((menu) => menu.messTypeId === "unified") ? "unified" : data.messTypes[0]?.id || "";
        const preferredDiet = data.menus.some((menu) => menu.messTypeId === preferredType && menu.diet === "Veg") ? "Veg" : "";
        setMessTypeId(preferredType);
        setDiet(preferredDiet);
        setWeek(data.menus.some((menu) => menu.week === todayWeek) ? todayWeek : data.menus[0]?.week || "");
      });
  }, []);

  const diets = useMemo(
    () => Array.from(new Set(state.menus.filter((menu) => !messTypeId || menu.messTypeId === messTypeId).map((menu) => menu.diet).filter(Boolean))).sort(),
    [messTypeId, state.menus]
  );
  const weeks = useMemo(
    () =>
      Array.from(
        new Set(
          state.menus
            .filter((menu) => (!messTypeId || menu.messTypeId === messTypeId) && (!diet || menu.diet === diet))
            .map((menu) => menu.week)
            .filter(Boolean)
        )
      ).sort(),
    [diet, messTypeId, state.menus]
  );
  const activeMenus = state.menus.filter(
    (menu) => (!messTypeId || menu.messTypeId === messTypeId) && (!diet || menu.diet === diet) && (!week || menu.week === week)
  );
  const visibleItems = activeMenus.flatMap((menu) => menu.items.map((item) => ({ menu, item }))).filter(({ item }) => !day || item.day === day);
  const grouped = meals
    .map((meal) => ({
      meal,
      rows: visibleItems.filter(({ item }) => item.meal === meal)
    }))
    .filter((group) => group.rows.length);
  const activeType = state.messTypes.find((type) => type.id === messTypeId);

  function setDateAndMenu(value: string) {
    setDate(value);
    setDay(dayFromDate(value));
    const nextWeek = weekFromDate(value);
    if (weeks.includes(nextWeek) || state.menus.some((menu) => menu.week === nextWeek)) {
      setWeek(nextWeek);
    }
  }

  function setType(value: string) {
    setMessTypeId(value);
    const typeMenus = state.menus.filter((menu) => menu.messTypeId === value);
    const nextDiet = typeMenus.some((menu) => menu.diet === diet) ? diet : typeMenus[0]?.diet || "";
    const nextWeek = typeMenus.some((menu) => menu.diet === nextDiet && menu.week === week) ? week : weekFromDate(date);
    setDiet(nextDiet);
    setWeek(typeMenus.some((menu) => menu.diet === nextDiet && menu.week === nextWeek) ? nextWeek : typeMenus.find((menu) => menu.diet === nextDiet)?.week || "");
  }

  async function submitFlag() {
    if (!flagItem || !message.trim()) return;
    await fetch("/api/flags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        menuId: flagItem.menu.id,
        itemId: flagItem.item.id,
        itemName: flagItem.item.name,
        day: flagItem.item.day,
        meal: flagItem.item.meal,
        message
      })
    });
    setFlagItem(null);
    setMessage("");
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="logo">M</div>
          <div>
            <h1>Mess Menu</h1>
            <p className="subtle">Today-first mess menus, organized by mess type, diet, week, day, and meal.</p>
          </div>
        </div>
        <a className="button" href="/api/export/all" target="_blank">
          <ExternalLink size={16} /> One-page HTML
        </a>
      </header>

      <div className="container">
        <section className="controls">
          <div className="field">
            <span>Choose Mess Type</span>
            <div className="segmented">
              {state.messTypes.map((type) => (
                <button key={type.id} className={`chip ${messTypeId === type.id ? "active" : ""}`} onClick={() => setType(type.id)}>
                  {type.name}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>Diet</span>
            <select value={diet} onChange={(event) => setDiet(event.target.value)}>
              {diets.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Week</span>
            <select value={week} onChange={(event) => setWeek(event.target.value)}>
              {weeks.map((value) => (
                <option key={value} value={value}>
                  Week {value}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Day</span>
            <select value={day} onChange={(event) => setDay(event.target.value)}>
              <option value="">All days</option>
              {days.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        </section>

        <section className="today-strip">
          <div>
            <span className="label">Showing</span>
            <strong>
              {activeType?.name || "Mess"} / {diet || "Diet"} / Week {week || "-"} / {day}
            </strong>
          </div>
          <div className="date-controls">
            <button className="icon-button" title="Previous day" onClick={() => setDateAndMenu(shiftDate(date, -1))}>
              <ChevronLeft size={16} />
            </button>
            <input type="date" value={date} onChange={(event) => setDateAndMenu(event.target.value)} />
            <button className="icon-button" title="Next day" onClick={() => setDateAndMenu(shiftDate(date, 1))}>
              <ChevronRight size={16} />
            </button>
          </div>
        </section>

        {grouped.length ? (
          <section className="menu-grid">
            {grouped.map((group) => (
              <article className="card meal-card" key={group.meal}>
                <header>
                  <h2>{group.meal}</h2>
                  <CalendarDays size={18} />
                </header>
                <ul className="items">
                  {group.rows.map(({ menu, item }) => (
                    <li className="item" key={item.id}>
                      <div className="row">
                        <div>
                          <strong>{item.name}</strong>
                          <small>
                            {item.day} / {menu.title}
                            {item.notes ? ` / ${item.notes}` : ""}
                          </small>
                        </div>
                        <button className="icon-button" title="Flag inconsistency" onClick={() => setFlagItem({ menu, item })}>
                          <Flag size={16} />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        ) : (
          <div className="empty">
            <AlertTriangle size={22} />
            <p>No menu items match the current filters.</p>
          </div>
        )}
      </div>

      {flagItem && (
        <div className="backdrop">
          <div className="modal">
            <h2>Flag inconsistency</h2>
            <p className="meta">{flagItem.item.name}</p>
            <label className="field">
              <span>What looks wrong?</span>
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Example: This item is missing today or should be under dinner." />
            </label>
            <div className="actions">
              <button className="button" onClick={() => setFlagItem(null)}>
                Cancel
              </button>
              <button className="button primary" onClick={submitFlag}>
                Submit flag
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
