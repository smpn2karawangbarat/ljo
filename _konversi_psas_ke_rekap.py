# -*- coding: utf-8 -*-
import openpyxl, re, sys, difflib, collections, datetime
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SRC = 'PSAS-GANJIL-2026.xlsx'
OUT_XLSX = 'PSAS-GANJIL-2026_REKAP-IMPOR.xlsx'
OUT_MD = 'LAPORAN_IMPOR_REKAP.md'
HP_OPTIONS = ['Sendiri', 'Teman', 'Pengawas', 'Sekolah', 'Lainnya']
REKAP_HEADERS = ['Timestamp', 'Email Address', 'Score', 'Nama Lengkap', 'Nomor Peserta', 'Kelas', 'Email_Belajar', 'Mata Pelajaran', 'Mulai', 'Jawaban', 'HP yg digunakan', 'Selesai']
MAPEL_ALIAS = {'pkn': 'pendidikan pancasila', 'ppkn': 'pendidikan pancasila'}
VALID = set('ABCD')
MAX_KOSONG = 3
# koreksi manual atas permintaan: (digit nopes resmi, mapel di form) -> kode mapel benar
MAPEL_OVERRIDE = {('2603170137', 'ipa'): 'PAI', ('2605070298', 'ips'): 'PAI'}


def s(v):
    return '' if v is None else str(v).strip()


def digits(v):
    return re.sub(r'\D', '', s(v))


def norm_txt(v):
    return re.sub(r'[^a-z0-9]+', ' ', s(v).lower()).strip()


def norm_name(v):
    return re.sub(r'[^a-z]+', ' ', s(v).lower()).strip()


def norm_kelas(v):
    t = re.sub(r'[^0-9a-z]', '', s(v).lower())
    for rm, n in (('viii', '8'), ('vii', '7'), ('ix', '9')):
        if t.startswith(rm):
            return n + t[len(rm):]
    return t


def name_sim(a, b):
    a = norm_name(a)
    b = norm_name(b)
    if not a or not b:
        return 0.0
    r1 = difflib.SequenceMatcher(None, a, b).ratio()
    r2 = difflib.SequenceMatcher(None, ' '.join(sorted(a.split())), ' '.join(sorted(b.split()))).ratio()
    return max(r1, r2)


def lev(a, b, maxd=2):
    if abs(len(a) - len(b)) > maxd:
        return maxd + 1
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def mk(hdr):
    return {re.sub(r'[^A-Z0-9/]', '', h.upper()): i for i, h in enumerate(hdr) if h}


def fmt_ts(v):
    return v.strftime('%Y-%m-%d %H:%M:%S') if isinstance(v, datetime.datetime) else s(v)


wb = openpyxl.load_workbook(SRC, read_only=True, data_only=True)


def table(name):
    it = wb[name].iter_rows(values_only=True)
    hdr = [s(x) for x in next(it)]
    out = []
    for n, r in enumerate(it, start=2):
        r = list(r) + [None] * (len(hdr) - len(r))
        out.append((n, r))
    return hdr, out


# ---------- DATA-PESERTA ----------
ph, prow = table('DATA-PESERTA')
pi = mk(ph)
PES = []
P_BY_D = {}
P_BY_EMAIL = {}
P_BY_NAME = collections.defaultdict(list)
P_BY_KLS = collections.defaultdict(list)
n_pes_dup = 0
for n, r in prow:
    d = digits(r[pi['NOPESERTA']])
    if not d or not s(r[pi['NAMA']]):
        continue
    if d in P_BY_D:
        n_pes_dup += 1
        continue
    o = dict(nopes=s(r[pi['NOPESERTA']]), d=d, nama=s(r[pi['NAMA']]), kls=s(r[pi['KLS']]), email=s(r[pi['EMAILBELAJAR']]))
    PES.append(o)
    P_BY_D[d] = o
    if o['email']:
        P_BY_EMAIL[o['email'].lower()] = o
    P_BY_NAME[norm_name(o['nama'])].append(o)
    P_BY_KLS[norm_kelas(o['kls'])].append(o)

# ---------- JADWAL ----------
jh, jrow = table('JADWAL')
ji = mk(jh)
JAD = []
for n, r in jrow:
    if not s(r[ji['MATAPELAJARAN']]):
        continue
    JAD.append(dict(mapel=s(r[ji['MATAPELAJARAN']]), kode=s(r[ji['KODEMAPEL']]), n=int(float(r[ji['JUMLAHSOAL']] or 40))))
JAD_BY = {}
for j in JAD:
    JAD_BY[norm_txt(j['mapel'])] = j
    JAD_BY[norm_txt(j['kode'])] = j


def resolve_mapel(v):
    t = norm_txt(v)
    if t in JAD_BY:
        return JAD_BY[t], ''
    if t in MAPEL_ALIAS:
        return JAD_BY[MAPEL_ALIAS[t]], 'alias mapel: %s -> %s' % (s(v), JAD_BY[MAPEL_ALIAS[t]]['mapel'])
    best = None
    bs = 0.0
    for j in JAD:
        r = difflib.SequenceMatcher(None, t, norm_txt(j['mapel'])).ratio()
        if r > bs:
            best, bs = j, r
    if best is not None and bs >= 0.9:
        return best, 'mapel mirip: %s -> %s' % (s(v), best['mapel'])
    return None, ''


def resolve_peserta(rec):
    raw = s(rec['nopes'])
    d = digits(raw)
    if d in P_BY_D:
        o = P_BY_D[d]
        return o, ('EXACT' if raw == o['nopes'] else 'NORMALISASI_FORMAT'), 'TINGGI', [], ''
    cands = {}

    def add(o, ev):
        cands.setdefault(o['nopes'], [o, set()])[1].add(ev)
    for em, ev in ((s(rec['eb']).lower(), 'email_belajar'), (s(rec['ea']).lower(), 'email_address')):
        if em and em in P_BY_EMAIL:
            add(P_BY_EMAIL[em], ev)
    nk = norm_name(rec['nama'])
    kk = norm_kelas(rec['kelas'])
    for o in P_BY_NAME.get(nk, []):
        add(o, 'nama_sama')
    if kk in P_BY_KLS:
        for o in P_BY_KLS[kk]:
            if name_sim(rec['nama'], o['nama']) >= 0.85:
                add(o, 'nama_mirip_kelas_sama')
    if len(d) >= 6:
        for o in PES:
            if lev(d, o['d'], 2) <= 2:
                add(o, 'nopes_mirip')
    ranked = []
    for key, (o, ev) in cands.items():
        ns = name_sim(rec['nama'], o['nama'])
        cm = bool(kk) and kk == norm_kelas(o['kls'])
        strong = bool(ev & {'email_belajar', 'email_address', 'nopes_mirip', 'nama_mirip_kelas_sama'}) or (cm and 'nama_sama' in ev)
        score = ns + 0.3 * bool(ev & {'email_belajar', 'email_address'}) + 0.3 * ('nopes_mirip' in ev) + 0.2 * cm
        ranked.append((score, ns, o, ev, cm, strong))
    ranked.sort(key=lambda x: -x[0])
    ok = [x for x in ranked if x[1] >= 0.75 and x[5] and (x[1] >= 0.9 or (x[3] & {'email_belajar', 'email_address'}))]
    if not ok:
        info = '; '.join('%s (%s, sim %.2f)' % (x[2]['nopes'], x[2]['nama'], x[1]) for x in ranked[:2])
        return None, 'GAGAL', '', [], ('kandidat ditolak: ' + info) if info else 'tidak ada kandidat'
    if len(ok) > 1 and ok[0][0] - ok[1][0] < 0.1:
        info = '; '.join('%s (%s, sim %.2f)' % (x[2]['nopes'], x[2]['nama'], x[1]) for x in ok[:2])
        return None, 'GAGAL', '', [], 'ambigu: ' + info
    sc, ns, o, ev, cm, strong = ok[0]
    ev = set(ev)
    if cm:
        ev.add('kelas_sama')
    conf = 'TINGGI' if (ns >= 0.85 and ev & {'email_belajar', 'email_address', 'nopes_mirip'}) else 'SEDANG'
    return o, 'DIPULIHKAN', conf, sorted(ev), ''


# ---------- PSAS (hasil Google Form) ----------
hdr, rows = table('PSAS')
hi = mk(hdr)
ans_cols = {}
for i, h in enumerate(hdr):
    m = re.search(r'\[No\.?\s*(\d+)\]', h)
    if m and 'jawaban' in h.lower():
        ans_cols[int(m.group(1))] = i

recs = []
n_blank = 0
for n, r in rows:
    if not any(s(c) for c in r):
        n_blank += 1
        continue
    g = lambda k: r[hi[k]] if k in hi else None
    recs.append(dict(row=n, ts=g('TIMESTAMP'), nama=g('NAMALENGKAP'), kelas=g('KELAS'), nopes=g('NOMORPESERTA'), eb=g('EMAILBELAJAR'), ea=g('EMAILADDRESS'), mapel=g('MATAPELAJARAN'), hp=g('HPYGDIGUNAKAN'), r=r, status='', reason='', notes=[], off=None, jad=None, how='', conf='', ev=[], ans=None))

WARN = []
for rec in recs:
    o, how, conf, ev, why = resolve_peserta(rec)
    if o is None:
        rec['status'] = 'DITOLAK_NOPES_TIDAK_VALID'
        rec['reason'] = 'nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; ' + why
        continue
    rec['off'], rec['how'], rec['conf'], rec['ev'] = o, how, conf, ev
    if how == 'NORMALISASI_FORMAT':
        rec['notes'].append('format nopes dinormalisasi (%s -> %s)' % (s(rec['nopes']), o['nopes']))
    if how == 'DIPULIHKAN':
        rec['notes'].append('nopes dikoreksi %s -> %s (keyakinan %s; bukti: %s)' % (s(rec['nopes']), o['nopes'], conf, ','.join(ev)))
    ns = name_sim(rec['nama'], o['nama'])
    if ns < 0.6:
        WARN.append((rec['row'], s(rec['nama']), o['nopes'], 'NAMA_BEDA', 'nama form: %s | nama resmi: %s | sim %.2f' % (s(rec['nama']), o['nama'], ns)))
        rec['notes'].append('nama beda dengan DATA-PESERTA')
    if s(rec['kelas']) and norm_kelas(rec['kelas']) != norm_kelas(o['kls']):
        WARN.append((rec['row'], s(rec['nama']), o['nopes'], 'KELAS_BEDA', 'kelas form: %s | kelas resmi: %s' % (s(rec['kelas']), o['kls'])))
    if s(rec['eb']).lower() != o['email'].lower():
        rec['notes'].append('email form beda dengan DATA-PESERTA')
    ov = MAPEL_OVERRIDE.get((o['d'], norm_txt(rec['mapel'])))
    if ov:
        j = JAD_BY[norm_txt(ov)]
        note = 'mapel dikoreksi manual: %s -> %s (salah pilih opsi di Form)' % (s(rec['mapel']), j['mapel'])
    else:
        j, note = resolve_mapel(rec['mapel'])
    if j is None:
        rec['status'] = 'DITOLAK_MAPEL_TIDAK_DIKENAL'
        rec['reason'] = 'mata pelajaran tidak ada di JADWAL: %s' % s(rec['mapel'])
        continue
    rec['jad'] = j
    if note:
        rec['notes'].append(note)
        WARN.append((rec['row'], s(rec['nama']), o['nopes'], 'MAPEL_DIPETAKAN', note))


def tkey(rec):
    return (rec['ts'] if isinstance(rec['ts'], datetime.datetime) else datetime.datetime.min, rec['row'])


def answers_of(rec):
    return [s(rec['r'][ans_cols[k]]).upper() if k in ans_cols else '' for k in range(1, rec['jad']['n'] + 1)]


groups = collections.defaultdict(list)
for rec in recs:
    if rec['off'] and rec['jad'] and not rec['status']:
        groups[(rec['off']['nopes'], rec['jad']['mapel'])].append(rec)

ok_recs = []
for key, lst in groups.items():
    lst.sort(key=tkey)
    first = lst[0]
    for dup in lst[1:]:
        same = answers_of(dup) == answers_of(first)
        dup['status'] = 'DUPLIKAT_DILEWATI'
        dup['reason'] = 'duplikat nopes+mapel dengan baris %d (dipertahankan karena paling awal); jawaban %s' % (first['row'], 'sama' if same else 'BEDA')
    ans = answers_of(first)
    miss = [i + 1 for i, a in enumerate(ans) if a == '']
    bad = ['%d=%s' % (i + 1, a) for i, a in enumerate(ans) if a and a not in VALID]
    if len(miss) > MAX_KOSONG or bad:
        later = []
        for d in lst[1:]:
            da = answers_of(d)
            if all(a in VALID for a in da):
                later.append(d['row'])
        extra = (' | catatan: duplikat lengkap ada di baris %s (tidak diimpor sesuai aturan ambil yang pertama)' % ','.join(str(x) for x in later)) if later else ''
        if len(miss) > MAX_KOSONG:
            first['status'] = 'DITOLAK_JAWABAN_TIDAK_LENGKAP'
            first['reason'] = 'soal kosong no: %s (jumlah soal %d)%s' % (','.join(str(x) for x in miss), first['jad']['n'], extra)
        else:
            first['status'] = 'DITOLAK_JAWABAN_TIDAK_VALID'
            first['reason'] = 'nilai jawaban tidak valid: %s%s' % (','.join(bad), extra)
        continue
    if miss:
        first['kosong'] = miss
        first['notes'].append('soal kosong no %s dipulihkan (maks %d soal), dihitung salah di Score' % (','.join(str(x) for x in miss), MAX_KOSONG))
        WARN.append((first['row'], s(first['nama']), first['off']['nopes'], 'JAWABAN_KOSONG_DIIMPOR', 'soal kosong no: %s' % ','.join(str(x) for x in miss)))
    over = [k for k in ans_cols if k > first['jad']['n'] and s(first['r'][ans_cols[k]])]
    if over:
        first['notes'].append('ada jawaban melebihi jumlah soal (no %s) diabaikan' % ','.join(str(x) for x in sorted(over)))
    hp = s(first['hp'])
    hpm = [x for x in HP_OPTIONS if x.lower() == hp.lower()]
    if hpm:
        first['hpv'] = hpm[0]
    else:
        first['hpv'] = hp
        first['notes'].append('HP kosong' if not hp else 'HP tidak standar: ' + hp)
        WARN.append((first['row'], s(first['nama']), first['off']['nopes'], 'HP_KOSONG' if not hp else 'HP_TIDAK_STANDAR', hp or '(kosong)'))
    first['ans'] = ans
    first['status'] = 'IMPOR_DIPULIHKAN' if first['how'] == 'DIPULIHKAN' else 'IMPOR_OK'
    ok_recs.append(first)

ok_recs.sort(key=tkey)

# ---------- tulis workbook ----------
HFILL = PatternFill('solid', fgColor='1F4E78')


def put(ws, row):
    ws.append(row)
    for c in ws[ws.max_row]:
        if isinstance(c.value, str):
            c.data_type = 's'


def make_sheet(wb2, title, headers, data, first=False):
    ws = wb2.active if first else wb2.create_sheet()
    ws.title = title
    put(ws, headers)
    for c in ws[1]:
        c.font = Font(bold=True, color='FFFFFF')
        c.fill = HFILL
        c.alignment = Alignment(vertical='center')
    for row in data:
        put(ws, list(row))
    ws.freeze_panes = 'A2'
    if ws.max_row > 1:
        ws.auto_filter.ref = ws.dimensions
    for i in range(1, len(headers) + 1):
        w = max([len(str(ws.cell(row=r, column=i).value or '')) for r in range(1, min(ws.max_row, 200) + 1)] + [8])
        ws.column_dimensions[get_column_letter(i)].width = min(w + 2, 60)
    return ws


rekap_rows = []
for rec in ok_recs:
    o = rec['off']
    ts = fmt_ts(rec['ts'])
    rekap_rows.append([ts, o['email'], '', o['nama'], o['nopes'], o['kls'], o['email'], rec['jad']['mapel'], '', '|'.join(rec['ans']), rec['hpv'], ts])

stat = collections.Counter(r['status'] for r in recs)
how_cnt = collections.Counter(r['how'] for r in recs if r['off'])
email_diff = sum(1 for r in recs if 'email form beda dengan DATA-PESERTA' in r['notes'])
per_mapel = collections.Counter(r['jad']['mapel'] for r in ok_recs)
per_mapel_tgl = collections.Counter((r['jad']['mapel'], fmt_ts(r['ts'])[:10]) for r in ok_recs)
n_src = len(recs)

summary = [
    ['Sheet sumber', 'PSAS (hasil Google Form)'],
    ['Baris data sumber (tidak kosong)', n_src],
    ['Baris kosong dilewati', n_blank],
    ['Peserta resmi di DATA-PESERTA', len(PES)],
    ['TOTAL BERHASIL DIIMPOR KE REKAP', len(ok_recs)],
    ['  - nopes sudah benar (exact)', sum(1 for r in ok_recs if r['how'] == 'EXACT')],
    ['  - nopes hanya beda format (spasi dll), dinormalisasi', sum(1 for r in ok_recs if r['how'] == 'NORMALISASI_FORMAT')],
    ['  - nopes salah ketik, DIPULIHKAN (perlu cek, lihat sheet DIPULIHKAN)', sum(1 for r in ok_recs if r['how'] == 'DIPULIHKAN')],
    ['  - jawaban kosong 1-3 soal, dipulihkan dan diimpor (kosong = salah)', sum(1 for r in ok_recs if r.get('kosong'))],
    ['DITOLAK: nopes tidak valid / tidak bisa dipulihkan', stat['DITOLAK_NOPES_TIDAK_VALID']],
    ['DITOLAK: mapel tidak dikenal', stat['DITOLAK_MAPEL_TIDAK_DIKENAL']],
    ['DITOLAK: jawaban tidak lengkap (lebih dari 3 soal kosong)', stat['DITOLAK_JAWABAN_TIDAK_LENGKAP']],
    ['DITOLAK: jawaban tidak valid (bukan A-D)', stat['DITOLAK_JAWABAN_TIDAK_VALID']],
    ['DILEWATI: duplikat (nopes+mapel), ambil yang pertama', stat['DUPLIKAT_DILEWATI']],
    ['Cek: impor + ditolak + duplikat', len(ok_recs) + stat['DITOLAK_NOPES_TIDAK_VALID'] + stat['DITOLAK_MAPEL_TIDAK_DIKENAL'] + stat['DITOLAK_JAWABAN_TIDAK_LENGKAP'] + stat['DITOLAK_JAWABAN_TIDAK_VALID'] + stat['DUPLIKAT_DILEWATI']],
    ['Info: baris yang email form-nya beda dengan DATA-PESERTA (REKAP memakai email resmi)', email_diff],
    ['Info: peringatan (nama/kelas beda, mapel dipetakan, HP) - lihat sheet PERINGATAN', len(WARN)],
]
for m, c in sorted(per_mapel.items()):
    summary.append(['Diimpor per mapel: ' + m, c])
for (m, t), c in sorted(per_mapel_tgl.items()):
    summary.append(['Diimpor per mapel & tanggal Timestamp: %s | %s' % (m, t), c])
summary += [
    ['Catatan', 'Score dikosongkan (Score di Form hanya jumlah soal terjawab, bukan nilai).'],
    ['Catatan', 'Mulai dikosongkan (waktu mulai tidak tercatat di Form). Selesai = Timestamp Form.'],
    ['Catatan', 'Nama, kelas, email di REKAP memakai data resmi DATA-PESERTA.'],
]

detail = []
for rec in sorted(recs, key=lambda x: x['row']):
    o = rec['off']
    detail.append([rec['row'], fmt_ts(rec['ts']), s(rec['nama']), s(rec['kelas']), s(rec['nopes']), s(rec['mapel']), o['nopes'] if o else '', o['nama'] if o else '', rec['status'], ' | '.join(([rec['reason']] if rec['reason'] else []) + rec['notes'])])
skipped = [d for d in detail if d[8].startswith('DITOLAK') or d[8].startswith('DUPLIKAT')]
rescued = []
for rec in sorted(recs, key=lambda x: x['row']):
    if rec['how'] == 'DIPULIHKAN':
        rescued.append([rec['row'], s(rec['nama']), s(rec['kelas']), s(rec['nopes']), rec['off']['nopes'], rec['off']['nama'], rec['off']['kls'], rec['conf'], ','.join(rec['ev']), rec['status']])

wb2 = openpyxl.Workbook()
make_sheet(wb2, 'REKAP', REKAP_HEADERS, rekap_rows, first=True)
make_sheet(wb2, 'LAPORAN', ['Item', 'Nilai'], summary)
make_sheet(wb2, 'DETAIL', ['Baris PSAS', 'Timestamp', 'Nama (form)', 'Kelas (form)', 'Nopes (form)', 'Mapel (form)', 'Nopes resmi', 'Nama resmi', 'Status', 'Catatan'], detail)
make_sheet(wb2, 'DITOLAK_DILEWATI', ['Baris PSAS', 'Timestamp', 'Nama (form)', 'Kelas (form)', 'Nopes (form)', 'Mapel (form)', 'Nopes resmi', 'Nama resmi', 'Status', 'Alasan'], skipped)
make_sheet(wb2, 'DIPULIHKAN', ['Baris PSAS', 'Nama (form)', 'Kelas (form)', 'Nopes (form)', 'Nopes resmi', 'Nama resmi', 'Kelas resmi', 'Keyakinan', 'Bukti', 'Status'], rescued)
make_sheet(wb2, 'PERINGATAN', ['Baris PSAS', 'Nama (form)', 'Nopes resmi', 'Jenis', 'Detail'], WARN)
wb2.save(OUT_XLSX)

# ---------- laporan markdown ----------


def e(x):
    return s(x).replace('|', '/')


L = []
L.append('# Laporan Impor PSAS (Google Form) ke REKAP')
L.append('')
L.append('Sumber: `%s` sheet `PSAS` | Hasil: `%s` | Dibuat: %s' % (SRC, OUT_XLSX, datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S')))
L.append('')
L.append('## Ringkasan')
L.append('')
L.append('| Item | Nilai |')
L.append('|---|---|')
for a, b in summary:
    L.append('| %s | %s |' % (e(a), e(b)))
L.append('')
L.append('## Aturan impor')
L.append('')
L.append('1. Kunci utama: Nomor Peserta (dicocokkan dengan DATA-PESERTA, format dinormalisasi ke digit).')
L.append('2. Nopes salah ketik dipulihkan hanya jika nama mirip (>=0.75) DAN ada bukti tambahan (email sama / nopes mirip selisih <=2 digit / kelas sama). Selain itu ditolak.')
L.append('3. Duplikat (nopes+mapel): diambil yang Timestamp paling awal.')
L.append('4. Jawaban kosong maksimal 3 soal: diimpor (posisi kosong dipertahankan, dihitung salah). Lebih dari 3 kosong atau nilai bukan A-D: ditolak.')
L.append('5. Nama mapel dicocokkan tanpa membedakan huruf besar/kecil; PKN dipetakan ke Pendidikan Pancasila.')
L.append('')
L.append('## Ditolak / dilewati (%d baris)' % len(skipped))
L.append('')
L.append('| Baris | Status | Nama (form) | Kelas | Nopes (form) | Mapel | Alasan |')
L.append('|---|---|---|---|---|---|---|')
for d in skipped:
    L.append('| %s | %s | %s | %s | %s | %s | %s |' % (d[0], d[8], e(d[2]), e(d[3]), e(d[4]), e(d[5])[:25], e(d[9])))
L.append('')
L.append('## Nopes dipulihkan (%d baris) - mohon diverifikasi' % len(rescued))
L.append('')
L.append('| Baris | Nama (form) | Nopes form | Nopes resmi | Nama resmi | Keyakinan | Bukti | Status |')
L.append('|---|---|---|---|---|---|---|---|')
for x in rescued:
    L.append('| %s | %s | %s | %s | %s | %s | %s | %s |' % (x[0], e(x[1]), e(x[3]), e(x[4]), e(x[5]), x[7], e(x[8]), x[9]))
L.append('')
L.append('## Peringatan (%d)' % len(WARN))
L.append('')
L.append('| Baris | Nopes resmi | Jenis | Detail |')
L.append('|---|---|---|---|')
for w in WARN:
    L.append('| %s | %s | %s | %s |' % (w[0], e(w[2]), w[3], e(w[4])))
with open(OUT_MD, 'w', encoding='utf-8') as f:
    f.write('\n'.join(L) + '\n')

# ---------- cetak ringkas ----------
print('OUTPUT:', OUT_XLSX, '|', OUT_MD)
for a, b in summary:
    if not a.startswith('Diimpor per mapel & tanggal'):
        print(a, '=>', b)
for a, b in summary:
    if a.startswith('Diimpor per mapel & tanggal'):
        print(a, '=>', b)
print()
print('DITOLAK / DILEWATI:')
for d in skipped:
    print(d[0], d[8], '|', d[2], '|', d[4], '|', d[9][:160])
print()
print('DIPULIHKAN keyakinan SEDANG:')
for x in rescued:
    if x[7] != 'TINGGI':
        print(x[0], x[1], '|', x[3], '->', x[4], x[5], '|', x[8])
