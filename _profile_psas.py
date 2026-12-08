import openpyxl, collections, re

wb = openpyxl.load_workbook('PSAS-GANJIL-2026.xlsx', read_only=True, data_only=True)

def rows(name):
    ws = wb[name]
    it = ws.iter_rows(values_only=True)
    hdr = next(it)
    out = []
    for r in it:
        if r is None or all(c is None or str(c).strip() == '' for c in r):
            continue
        out.append(r)
    return hdr, out

for n in wb.sheetnames:
    h, r = rows(n)
    print(n, 'non-empty data rows:', len(r))

h, p = rows('PSAS')
hi = {str(x).strip(): i for i, x in enumerate(h) if x is not None}
print('\nPSAS columns:', len(h))
ans_idx = [i for i, x in enumerate(h) if x and 'Jawaban Soal' in str(x)]
print('answer cols:', len(ans_idx))

ph, pes = rows('DATA-PESERTA')
pi = {str(x).strip(): i for i, x in enumerate(ph) if x is not None}
pes_by = {}
for r in pes:
    k = str(r[pi['NO-PESERTA']]).strip() if r[pi['NO-PESERTA']] is not None else ''
    pes_by.setdefault(k, []).append(r)
print('DATA-PESERTA unique nopes:', len(pes_by), 'dup nopes:', [k for k, v in pes_by.items() if len(v) > 1][:10])

jh, jad = rows('JADWAL')
ji = {str(x).strip(): i for i, x in enumerate(jh) if x is not None}
jad_map = {str(r[ji['MATA PELAJARAN']]).strip(): (r[ji['KODE MAPEL']], r[ji['JUMLAH SOAL']]) for r in jad}
print('\nJADWAL mapel:')
for k, v in jad_map.items():
    print('  ', repr(k), v)

mapel_cnt = collections.Counter(str(r[hi['Mata Pelajaran']]).strip() for r in p)
print('\nPSAS Mata Pelajaran distribusi:')
for k, v in mapel_cnt.most_common():
    print('  ', v, repr(k), 'IN JADWAL' if k in jad_map else '*** TIDAK ADA DI JADWAL')

nop = [str(r[hi['Nomor Peserta']]).strip() if r[hi['Nomor Peserta']] is not None else '' for r in p]
bad_fmt = [x for x in nop if not re.fullmatch(r'\d{2}-\d{4}-\d{3}-\d', x)]
print('\nNopes format tidak standar:', len(bad_fmt), collections.Counter(bad_fmt).most_common(15))
not_found = [x for x in nop if x not in pes_by]
print('Nopes tidak ada di DATA-PESERTA:', len(not_found), collections.Counter(not_found).most_common(15))

key = collections.Counter((nop[i], str(r[hi['Mata Pelajaran']]).strip()) for i, r in enumerate(p))
dups = {k: v for k, v in key.items() if v > 1}
print('Kombinasi (nopes,mapel) duplikat:', len(dups), 'total baris ekstra:', sum(v - 1 for v in dups.values()))

vals = collections.Counter()
filled = collections.Counter()
for r in p:
    mp = str(r[hi['Mata Pelajaran']]).strip()
    n = int(float(jad_map[mp][1])) if mp in jad_map and jad_map[mp][1] else 40
    c = 0
    for j in ans_idx[:n]:
        v = r[j]
        vals[str(v).strip() if v is not None else '<KOSONG>'] += 1
        if v is not None and str(v).strip() != '':
            c += 1
    filled[(n, c)] += 1
print('\nNilai sel jawaban:', vals.most_common(20))
print('Distribusi (jumlah_soal, terisi):', sorted(filled.items())[:30])

print('\nKelas PSAS:', collections.Counter(str(r[hi['Kelas']]).strip() for r in p).most_common(40))
print('HP:', collections.Counter(str(r[hi['HP yg digunakan']]).strip() for r in p).most_common(10))
print('Mulai:', collections.Counter(str(r[hi['Mulai']]).strip() for r in p).most_common(5))
print('Cek:', collections.Counter(str(r[hi['Cek']]).strip() for r in p).most_common(5))
print('Score sample:', collections.Counter(str(r[hi['Score']]) for r in p).most_common(8))
ts = collections.Counter(type(r[hi['Timestamp']]).__name__ for r in p)
print('Timestamp types:', ts)
em_mis = 0
for i, r in enumerate(p):
    s = pes_by.get(nop[i])
    if s and str(s[0][pi['EMAIL_BELAJAR']]).strip().lower() != str(r[hi['Email_Belajar']]).strip().lower():
        em_mis += 1
print('Email_Belajar beda dengan DATA-PESERTA:', em_mis)
