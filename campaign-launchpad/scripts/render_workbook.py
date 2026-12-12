#!/usr/bin/env python3
"""Render Campaign Launchpad plan data as a formatted Excel workbook."""

import argparse
import json
from math import isfinite
from pathlib import Path
from textwrap import wrap

from openpyxl import Workbook
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo


SHEETS = (
    "Brief & Learnings",
    "Audiences",
    "Exclusions",
    "Journey & Events",
    "Assets & Copy",
    "Rollout & QA",
    "Measurement",
    "Decisions & Actions",
)
FONT_NAME = "Helvetica Neue"
TAB_COLORS = ("334155", "0369A1", "0369A1", "0F766E", "0F766E", "4338CA", "4338CA", "334155")


def valid_cell(value):
    if isinstance(value, str):
        return len(value) <= 32767 and ILLEGAL_CHARACTERS_RE.search(value) is None
    if isinstance(value, (int, float)):
        return isfinite(value)
    return value is None


def validate(plan):
    if not isinstance(plan, dict):
        raise ValueError("The plan must be a JSON object.")
    title = plan.get("title")
    if not isinstance(title, str) or not title.strip() or len(title) > 200 or not valid_cell(title):
        raise ValueError("Use a non-empty title of at most 200 characters.")
    sheets = plan.get("sheets")
    if not isinstance(sheets, list) or not all(isinstance(sheet, dict) for sheet in sheets):
        raise ValueError("Supply the eight worksheet objects in sheets.")
    if tuple(sheet.get("name") for sheet in sheets) != SHEETS:
        raise ValueError("Sheet names and order must match the Campaign Launchpad skill.")

    for sheet in sheets:
        name, headers, rows = sheet["name"], sheet.get("headers"), sheet.get("rows")
        if not isinstance(headers, list) or len(headers) < 2 or not all(
            isinstance(header, str) and header.strip() and valid_cell(header) for header in headers
        ):
            raise ValueError(f"{name}: supply at least two non-empty column headers.")
        if len({header.strip().casefold() for header in headers}) != len(headers):
            raise ValueError(f"{name}: column headers must be unique.")
        if not isinstance(rows, list):
            raise ValueError(f"{name}: rows must be a list.")
        for index, row in enumerate(rows, start=1):
            if not isinstance(row, list) or len(row) != len(headers) or not all(map(valid_cell, row)):
                raise ValueError(f"{name}: data row {index} must supply one valid value per column.")


def set_value(cell, value):
    cell.value = value
    if isinstance(value, str):
        cell.data_type = "s"  # Keep campaign copy and imported values literal.


def add_sheet(workbook, spec, title, color, index):
    headers, rows = spec["headers"], spec["rows"]
    sheet = workbook.create_sheet(spec["name"])
    sheet.sheet_view.showGridLines = False
    sheet.sheet_properties.tabColor = color
    sheet.freeze_panes = "B3"

    sheet.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len(headers))
    banner = sheet["A1"]
    set_value(banner, f"{title}  |  {sheet.title}")
    banner.fill = PatternFill("solid", fgColor=color)
    banner.font = Font(name=FONT_NAME, bold=True, size=14, color="FFFFFF")
    banner.alignment = Alignment(vertical="center", wrap_text=True, indent=1)
    sheet.row_dimensions[1].height = 38

    widths = []
    for number, column in enumerate(zip(headers, *rows), start=1):
        values = (line for value in column if value is not None for line in str(value).splitlines())
        width = min(52, max(14, max(map(len, values), default=0) + 4))
        widths.append(width)
        sheet.column_dimensions[get_column_letter(number)].width = width

    for row_number, row in enumerate([headers, *rows], start=2):
        is_header = row_number == 2
        line_count = 1
        for column, (value, width) in enumerate(zip(row, widths), start=1):
            cell = sheet.cell(row_number, column)
            set_value(cell, value)
            cell.font = Font(name=FONT_NAME, bold=is_header, size=10, color="FFFFFF" if is_header else "0F172A")
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            if is_header:
                cell.fill = PatternFill("solid", fgColor=color)
            if value is not None:
                wrap_width = max(1, int((width - 3) * 0.9))
                lines = sum(max(1, len(wrap(line, width=wrap_width))) for line in str(value).split("\n"))
                line_count = max(line_count, lines)
        sheet.row_dimensions[row_number].height = min(409, max(22 if is_header else 18, 14 * line_count + 4))

    last_column = get_column_letter(len(headers))
    if rows:
        table = Table(displayName=f"CampaignPlan{index}", ref=f"A2:{last_column}{len(rows) + 2}")
        table.tableStyleInfo = TableStyleInfo(name="TableStyleMedium2", showRowStripes=True)
        sheet.add_table(table)
    else:
        sheet.auto_filter.ref = f"A2:{last_column}2"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("plan", type=Path, help="Input JSON plan")
    parser.add_argument("output", type=Path, help="Output .xlsx file")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".xlsx":
        parser.error("The output filename must end in .xlsx.")
    try:
        plan = json.loads(args.plan.read_text(encoding="utf-8"))
        validate(plan)
    except (OSError, ValueError) as error:
        parser.error(str(error))

    workbook = Workbook()
    workbook.remove(workbook.active)
    workbook.properties.title = plan["title"]
    workbook.properties.subject = "Campaign plan"
    for index, (spec, color) in enumerate(zip(plan["sheets"], TAB_COLORS), start=1):
        add_sheet(workbook, spec, plan["title"], color, index)
    workbook.save(args.output)


if __name__ == "__main__":
    main()
