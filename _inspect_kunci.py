import openpyxl, re, collections

wb = openpyxl.load_workbook('PSAS-GANJIL-2026.xlsx', read_only=True, data_only=True)
it = wb['KUNCI'].iter_rows(values_only=True)
h = next(it)
print('Header:', h)
j = {}
for r in wb['JADWAL'].iter_rows(min_row=2, values_only=True):
    if r[4]:
        j[str(r[7]).strip()] = (str(r[4]).strip(), int(float(r[5])))
print('JADWAL kode -> (mapel, jumlah soal):', j)
print()
for r in it:
    if r[1] is None:
        continue
    raw = str(r[4] or '')
    parts = raw.split('|')
    while parts and parts[-1].strip() == '':
        parts.pop()
    bad = [(i + 1, p) for i, p in enumerate(parts) if p.strip().upper() not in ('A', 'B', 'C', 'D')]
    kode = str(r[1]).strip()
    exp = j.get(kode, ('?', None))[1]
    mapel_j = j.get(kode, ('?', None))[0]
    same_name = mapel_j.lower() == str(r[3]).strip().lower()
    print(kode, 'TK', r[2], '| panjang kunci:', len(parts), '| soal JADWAL:', exp, '| nama sama dgn JADWAL:', same_name, '| tidak valid:', bad[:6], '| nama KUNCI:', r[3])
