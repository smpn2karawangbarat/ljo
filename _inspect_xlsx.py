import openpyxl

wb = openpyxl.load_workbook('PSAS-GANJIL-2026.xlsx', read_only=True, data_only=True)
print('SHEETS:', wb.sheetnames)
for ws in wb.worksheets:
    print()
    print('=== SHEET:', repr(ws.title), '| dims:', ws.max_row, 'x', ws.max_column)
    for i, row in enumerate(ws.iter_rows(min_row=1, max_row=3, values_only=True), 1):
        print(i, [(str(c)[:40] if c is not None else None) for c in row])
