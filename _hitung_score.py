# -*- coding: utf-8 -*-
import openpyxl, re, sys, collections
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SRC = 'PSAS-GANJIL-2026.xlsx'
TARGET = 'PSAS-GANJIL-2026_REKAP-IMPOR.xlsx'


def s(v):
    return '' if v is None else str(v).strip()


def norm(v):
    return re.sub(r'[^a-z0-9]+', ' ', s(v).lower()).strip()


# ---- baca KUNCI & JADWAL dari file asli (read-only) ----
src = openpyxl.load_workbook(SRC, read_only=True, data_only=True)
kode_by_mapel = {}
n_by_mapel = {}
for r in list(src['JADWAL'].iter_rows(values_only=True))[1:]:
    if r[4]:
        kode_by_mapel[norm(r[4])] = s(r[7]).upper()
        n_by_mapel[norm(r[4])] = int(float(r[5]))

KUNCI = {}
KUNCI_ERR = {}
for r in list(src['KUNCI'].iter_rows(values_only=True))[1:]:
    if r[1] is None:
        continue
    kode = s(r[1]).upper()
    tk = str(int(float(r[2])))
    parts = s(r[4]).split('|')
    while parts and parts[-1].strip() == '':
        parts.pop()
    parts = [p.strip().upper() for p in parts]
    bad = [i + 1 for i, p in enumerate(parts) if p not in ('A', 'B', 'C', 'D')]
    if bad:
        KUNCI_ERR[(kode, tk)] = 'kunci tidak valid/multi-jawaban di soal no %s' % ','.join(str(x) for x in bad)
    else:
        KUNCI[(kode, tk)] = parts


def tingkat(kelas):
    m = re.match(r'\s*(\d+)', s(kelas))
    return m.group(1) if m else ''


# ---- buka file hasil impor, hitung skor ----
wb = openpyxl.load_workbook(TARGET)
ws = wb['REKAP']
hdr = [s(c.value) for c in ws[1]]
ix = {h: i for i, h in enumerate(hdr)}
SC = ix['Score'] + 1

rows_skor = []
st = collections.Counter()
for r in range(2, ws.max_row + 1):
    nopes = s(ws.cell(r, ix['Nomor Peserta'] + 1).value)
    if not nopes:
        continue
    nama = s(ws.cell(r, ix['Nama Lengkap'] + 1).value)
    kelas = s(ws.cell(r, ix['Kelas'] + 1).value)
    mapel = s(ws.cell(r, ix['Mata Pelajaran'] + 1).value)
    jaw = s(ws.cell(r, ix['Jawaban'] + 1).value).split('|')
    tk = tingkat(kelas)
    kode = kode_by_mapel.get(norm(mapel), '')
    n = n_by_mapel.get(norm(mapel), len(jaw))
    key = (kode, tk)
    if key not in KUNCI:
        why = KUNCI_ERR.get(key, 'kunci tidak ditemukan untuk kode %s tingkat %s' % (kode or '?', tk or '?'))
        ws.cell(r, SC).value = None
        rows_skor.append([r, nopes, nama, kelas, mapel, kode, tk, '', '', '', '', 'TIDAK_DINILAI', why])
        st['TIDAK_DINILAI'] += 1
        continue
    kunci = KUNCI[key]
    if len(kunci) != n:
        ws.cell(r, SC).value = None
        rows_skor.append([r, nopes, nama, kelas, mapel, kode, tk, '', '', '', '', 'TIDAK_DINILAI', 'panjang kunci %d != jumlah soal %d' % (len(kunci), n)])
        st['TIDAK_DINILAI'] += 1
        continue
    jaw = (jaw + [''] * n)[:n]
    benar = sum(1 for a, k in zip(jaw, kunci) if a.strip().upper() == k)
    kosong = sum(1 for a in jaw if not a.strip())
    salah = n - benar - kosong
    score = round(benar * 100.0 / n, 2)
    ws.cell(r, SC).value = score
    rows_skor.append([r, nopes, nama, kelas, mapel, kode, tk, benar, salah, kosong, score, 'DINILAI', 'ada soal kosong (dihitung salah)' if kosong else ''])
    st['DINILAI'] += 1

# ---- sheet SKOR ----
if 'SKOR' in wb.sheetnames:
    del wb['SKOR']
sk = wb.create_sheet('SKOR')
sh = ['Baris REKAP', 'Nomor Peserta', 'Nama', 'Kelas', 'Mata Pelajaran', 'Kode', 'Tingkat', 'Benar', 'Salah', 'Kosong', 'Score', 'Status', 'Catatan']
sk.append(sh)
for c in sk[1]:
    c.font = Font(bold=True, color='FFFFFF')
    c.fill = PatternFill('solid', fgColor='1F4E78')
for row in rows_skor:
    sk.append(row)
sk.freeze_panes = 'A2'
sk.auto_filter.ref = sk.dimensions
for i, w in enumerate([11, 16, 32, 8, 38, 7, 8, 8, 8, 8, 8, 15, 45], 1):
    sk.column_dimensions[get_column_letter(i)].width = w

# ---- ringkasan di sheet LAPORAN ----
lp = wb['LAPORAN']
lp.append([])
lp.append(['SCORE - dinilai', st['DINILAI']])
lp.append(['SCORE - tidak dinilai (kunci tidak ada/multi-jawaban)', st['TIDAK_DINILAI']])
lp.append(['SCORE - rumus', 'persen benar = benar / jumlah soal x 100 (kosong dihitung salah)'])
for (kode, tk), why in sorted(KUNCI_ERR.items()):
    lp.append(['SCORE - kunci bermasalah: %s tingkat %s' % (kode, tk), why])

wb.save(TARGET)

sc = [x[10] for x in rows_skor if x[11] == 'DINILAI']
print('Dinilai:', st['DINILAI'], '| Tidak dinilai:', st['TIDAK_DINILAI'])
if sc:
    print('Min/Maks/Rata-rata: %.2f / %.2f / %.2f' % (min(sc), max(sc), sum(sc) / len(sc)))
print('Kunci bermasalah:', dict(KUNCI_ERR))
per = collections.defaultdict(list)
for x in rows_skor:
    if x[11] == 'DINILAI':
        per[(x[4], x[6])].append(x[10])
for k, v in sorted(per.items()):
    print('  ', k, 'n=%d rata2=%.2f' % (len(v), sum(v) / len(v)))
print('Tidak dinilai:')
for x in rows_skor:
    if x[11] != 'DINILAI':
        print('  ', x[0], x[2], x[4], x[12])
print('Contoh baris dengan soal kosong:')
for x in [y for y in rows_skor if y[9]][:5]:
    print('  ', x[0], x[2], 'benar', x[7], 'salah', x[8], 'kosong', x[9], 'score', x[10])
