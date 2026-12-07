#!/usr/bin/env python3
"""Export Traditional Chinese (tc) game data from datamined CSV files.

The main MogboardExporter reads game data from a local sqpack, which needs a
Traditional Chinese game client. This script builds the same data/game/tc/*.json
files from the SaintCoinach CSVs published in
https://github.com/thewakingsands/ffxiv-datamining-tc instead, so the tc data
can be updated without the client.

Usage, from this directory:

    python3 export.py -o ../../data/game

Pass --source <dir> to read CSVs from a local directory instead of GitHub.
Only the Python standard library is needed.
"""

import argparse
import csv
import io
import json
import os
import re
import urllib.request

DEFAULT_REPO = "thewakingsands/ffxiv-datamining-tc"
SHEETS = ["Item", "ItemUICategory", "ItemSearchCategory", "ClassJobCategory", "Materia"]

# Mirrors MogboardExporter.Data/ItemKind.cs ("ItemKind is custom").
ITEM_KIND_NAMES = {1: "武器", 2: "道具", 3: "防具", 4: "飾品", 5: "藥品食品", 6: "素材", 7: "其他"}
ITEM_KIND_UI_CATEGORIES = {
    1: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 84, 87, 88, 89, 96, 97, 98],
    2: [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 99],
    3: [11, 34, 35, 36, 37, 38, 39],
    4: [40, 41, 42, 43],
    5: [44, 45, 46, 47],
    6: [48, 49, 50, 51, 52, 53, 54, 55, 56],
}
UI_CATEGORY_TO_KIND = {iuc: kind for kind, iucs in ITEM_KIND_UI_CATEGORIES.items() for iuc in iucs}


def read_sheet(source, repo, ref, name):
    if source:
        with open(os.path.join(source, f"{name}.csv"), encoding="utf-8-sig", newline="") as f:
            text = f.read()
    else:
        url = f"https://raw.githubusercontent.com/{repo}/{ref}/{name}.csv"
        with urllib.request.urlopen(url) as res:
            text = res.read().decode("utf-8-sig")
    rows = csv.reader(io.StringIO(text, newline=""))
    next(rows)  # key row
    header = next(rows)  # column names
    next(rows)  # column types
    return {name: i for i, name in enumerate(header) if name}, list(rows)


def to_bool(value):
    return value == "True"


def to_text(value):
    # The CSVs use CRLF for in-game line breaks; the sqpack exporter emits LF.
    return value.replace("\r\n", "\n")


def dump(data, path):
    # Match the System.Text.Json output of the C# exporters: non-ASCII and
    # HTML-sensitive characters escaped as uppercase \uXXXX, no whitespace.
    text = json.dumps(data, ensure_ascii=True, separators=(",", ":"))
    text = re.sub(r"\\u([0-9a-f]{4})", lambda m: "\\u" + m.group(1).upper(), text)
    for ch in "<>&'+`":
        text = text.replace(ch, f"\\u{ord(ch):04X}")
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("-o", "--output", required=True, help="The data/game directory to write tc/ into.")
    parser.add_argument("--source", help="A local directory with the CSV files, instead of GitHub.")
    parser.add_argument("--repo", default=DEFAULT_REPO, help=f"The GitHub repository to read from (default {DEFAULT_REPO}).")
    parser.add_argument("--ref", default="main", help="The branch, tag or commit to read from (default main).")
    args = parser.parse_args()

    sheets = {name: read_sheet(args.source, args.repo, args.ref, name) for name in SHEETS}
    out_dir = os.path.join(args.output, "tc")
    os.makedirs(out_dir, exist_ok=True)

    cols, rows = sheets["ItemSearchCategory"]
    isc = {
        r[0]: {"id": int(r[0]), "name": r[cols["Name"]], "category": int(r[cols["Category"]]), "order": int(r[cols["Order"]])}
        for r in rows
    }

    cols, rows = sheets["ItemUICategory"]
    iuc = {r[0]: {"id": int(r[0]), "name": r[cols["Name"]]} for r in rows}

    cols, rows = sheets["ClassJobCategory"]
    cjc = {r[0]: {"id": int(r[0]), "name": r[cols["Name"]]} for r in rows}

    item_kinds = {str(k): {"id": k, "name": v} for k, v in ITEM_KIND_NAMES.items()}

    cols, rows = sheets["Materia"]
    materia = {
        r[0]: {
            "id": int(r[0]),
            "slots": [int(r[cols[f"Value[{i}]"]]) for i in range(16)],
            "items": [int(r[cols[f"Item[{i}]"]]) for i in range(16)],
        }
        for r in rows
    }

    cols, rows = sheets["Item"]
    items = {}
    for r in rows:
        search_category = int(r[cols["ItemSearchCategory"]])
        if search_category <= 0:
            continue  # Only items that can be listed on the market board.
        ui_category = int(r[cols["ItemUICategory"]])
        items[r[0]] = {
            "id": int(r[0]),
            "name": to_text(r[cols["Name"]]),
            "description": to_text(r[cols["Description"]]),
            "iconId": int(r[cols["Icon"]]),
            "levelItem": int(r[cols["Level{Item}"]]),
            "levelEquip": int(r[cols["Level{Equip}"]]),
            "rarity": int(r[cols["Rarity"]]),
            "itemKind": UI_CATEGORY_TO_KIND.get(ui_category, 7),
            "stackSize": int(r[cols["StackSize"]]),
            "canBeHq": to_bool(r[cols["CanBeHq"]]),
            "itemSearchCategory": search_category,
            "itemUiCategory": ui_category,
            "classJobCategory": int(r[cols["ClassJobCategory"]]),
        }

    for name, data in [("isc", isc), ("iuc", iuc), ("cjc", cjc), ("itemKinds", item_kinds), ("materia", materia), ("items", items)]:
        dump(data, os.path.join(out_dir, f"{name}.json"))
        print(f"Wrote {len(data)} rows to tc/{name}.json")


if __name__ == "__main__":
    main()
