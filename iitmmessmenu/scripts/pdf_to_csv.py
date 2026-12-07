#!/usr/bin/env python3
"""Convert mess menu PDFs into CSV files using table extraction rules."""

from __future__ import annotations

import argparse
import csv
import re
from pathlib import Path

import pdfplumber

DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]
MEALS = {"BREAKFAST": "Breakfast", "LUNCH": "Lunch", "SNACKS": "Snacks", "DINNER": "Dinner"}


def clean(value: object) -> str:
    text = "" if value is None else str(value)
    text = text.replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def split_items(value: str) -> list[str]:
    return [line.strip(" -") for line in value.split("\n") if line.strip(" -")]


def infer_metadata(pdf_path: Path, title: str) -> dict[str, str]:
    source = f"{pdf_path.stem} {title}".lower()
    if "pure veg" in source or "without onion and garlic" in source:
        mess_type = "pure-veg"
    elif "protein" in source:
        mess_type = "protein"
    elif "south" in source:
        mess_type = "south-indian"
    elif "north" in source:
        mess_type = "north-indian"
    else:
        mess_type = "unified"

    diet = "Non-Veg" if re.search(r"non[ -]?veg", source) else "Veg"
    week_text = source.replace("&", " ").replace(",", " ").replace("_", " ")
    weeks = sorted(set(re.findall(r"\b([abcd])\b", week_text, flags=re.I)))
    if not weeks:
        weeks = sorted(set(re.findall(r"week\s*[-( ]*([abcd])", source, flags=re.I)))

    return {
        "title": title or pdf_path.stem,
        "messTypeId": mess_type,
        "diet": diet,
        "week": "&".join(week.upper() for week in weeks) or ""
    }


def day_columns(table: list[list[object]]) -> tuple[int, dict[int, str]]:
    for index, row in enumerate(table):
        labels = [clean(cell).upper() for cell in row]
        if sum(label in DAYS for label in labels) >= 5:
            return index, {column: label.title() for column, label in enumerate(labels) if label in DAYS}
    raise ValueError("Could not find a weekday header row.")


def parse_pdf(pdf_path: Path) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    with pdfplumber.open(pdf_path) as document:
        for page in document.pages:
            tables = page.extract_tables()
            for table in tables:
                if not table:
                    continue
                title = clean(table[0][0])
                metadata = infer_metadata(pdf_path, title)
                header_index, columns = day_columns(table)
                current_meal = ""
                pending_common: list[str] = []

                for raw_row in table[header_index + 1 :]:
                    row = [clean(cell) for cell in raw_row]
                    first = row[0].upper() if row else ""
                    meal = MEALS.get(first)
                    common = row[1] if len(row) > 1 and not any(row[2:]) else ""

                    if meal:
                        current_meal = meal
                        for item in pending_common:
                            for day in columns.values():
                                rows.append({**metadata, "day": day, "meal": current_meal, "item": item, "notes": "common"})
                        pending_common = []
                        if common:
                            for item in split_items(common):
                                for day in columns.values():
                                    rows.append({**metadata, "day": day, "meal": current_meal, "item": item, "notes": "common"})
                        continue

                    if common:
                        pending_common.extend(split_items(common))
                        continue

                    if not current_meal:
                        continue

                    for column, day in columns.items():
                        if column >= len(row):
                            continue
                        for item in split_items(row[column]):
                            rows.append({**metadata, "day": day, "meal": current_meal, "item": item, "notes": ""})

    return rows


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("inputs", nargs="+", type=Path)
    parser.add_argument("--out-dir", type=Path, default=Path("menu_csv"))
    args = parser.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    for input_path in args.inputs:
        for pdf_path in sorted(input_path.glob("*.pdf") if input_path.is_dir() else [input_path]):
            rows = parse_pdf(pdf_path)
            out_path = args.out_dir / f"{pdf_path.stem}.csv"
            with out_path.open("w", newline="", encoding="utf-8") as handle:
                writer = csv.DictWriter(handle, fieldnames=["title", "messTypeId", "diet", "week", "day", "meal", "item", "notes"])
                writer.writeheader()
                writer.writerows(rows)
            print(f"{out_path}: {len(rows)} rows")


if __name__ == "__main__":
    main()
