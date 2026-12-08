import openpyxl, collections, re

wb = openpyxl.load_workbook('PSAS-GANJIL-2026_REKAP-IMPOR.xlsx', read_only=True, data_only=True)
src = openpyxl.load_workbook('PSAS-GANJIL-2026.xlsx', read_only=True, data_only=True)
print('Sheets:', wb.sheetnames)

rows = list(wb['REKAP'].iter_rows(values_only=True))
hdr, data = rows[0], [r for r in rows[1:] if any(c not in (None, '') for c in r)]
print('Header:', list(hdr))
print('Baris REKAP:', len(data))

pes = set()
it = src['DATA-PESERTA'].iter_rows(values_only=True)
h = next(it)
k = h.index('NO-PESERTA')
for r in it:
    if r[k]:
        pes.add(str(r[k]).strip())

jad = {}
it = src['JADWAL'].iter_rows(values_only=True)
h = next(it)
for r in it:
    if r[4]:
        jad[str(r[4]).strip()] = int(float(r[5]))

keys = collections.Counter((r[4], r[7]) for r in data)
print('Pasangan (nopes,mapel) ganda:', sum(1 for v in keys.values() if v > 1))
print('Nopes tidak ada di DATA-PESERTA:', sum(1 for r in data if str(r[4]).strip() not in pes))
bad_len = [r[4] for r in data if len(str(r[9]).split('|')) != jad.get(r[7], -1)]
print('Jumlah jawaban tidak sesuai jumlah soal:', len(bad_len))
bad_val = [r[4] for r in data if not re.fullmatch(r'[ABCD](\|[ABCD])*', str(r[9]))]
print('Jawaban berisi nilai di luar A-D / kosong:', len(bad_val))
print('Mapel di luar JADWAL:', sum(1 for r in data if r[7] not in jad))
print('HP kosong:', sum(1 for r in data if not r[10]))
print('Nopes unik:', len(set(r[4] for r in data)))

print('\nBaris Aditya Pratama (26-0436-001-8):')
for r in data:
    if r[4] == '26-0436-001-8':
        print(r[0], r[3], r[5], r[7], str(r[9])[:30], r[10])
print('\nBaris Afri (26-0437-002-8) di REKAP:', sum(1 for r in data if r[4] == '26-0437-002-8'))
print('\nContoh 3 baris pertama:')
for r in data[:3]:
    print(r)
