from collections.abc import Iterable, Sequence
from io import BytesIO

from openpyxl import Workbook
from openpyxl.cell.cell import ILLEGAL_CHARACTERS_RE
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

XLSX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def spreadsheet(sheets: Iterable[tuple[str, Sequence[str], Iterable[Sequence[object]]]]) -> BytesIO:
    book = Workbook()
    book.remove(book.active)
    for name, headers, rows in sheets:
        sheet = book.create_sheet(name)
        sheet.append(list(headers))
        widths = [len(header) for header in headers]
        for cell in sheet[1]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill("solid", fgColor="123B5D")
        for row_number, row in enumerate(rows, 2):
            sheet.append([ILLEGAL_CHARACTERS_RE.sub("", value) if isinstance(value, str) else value for value in row])
            for column, cell in enumerate(sheet[row_number]):
                if isinstance(cell.value, str):
                    cell.data_type = "s"
                if cell.value is not None:
                    widths[column] = max(widths[column], len(str(cell.value)))
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        for column, width in enumerate(widths, 1):
            sheet.column_dimensions[get_column_letter(column)].width = max(12, min(width + 3, 46))
    output = BytesIO()
    book.save(output)
    output.seek(0)
    return output
