import openpyxl, re, collections

wb = openpyxl.load_workbook('PSAS-GANJIL-2026.xlsx', read_only=True, data_only=True)

def rows(name):
    it = wb[name].iter_rows(values_only=True)
    hdr = next(it)
    out = [r for r in it if r is not None and any(c is not None and str(c).strip() != '' for c in r)]
    return hdr, out

def digits(s):
    return re.sub(r'\D', '', str(s or ''))

def nm(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip().lower()

def kls(s):
    return re.sub(r'[^0-9a-z]', '', str(s or '').lower())

ph, pes = rows('DATA-PESERTA')
pi = {str(x).strip(): i for i, x in enumerate(ph) if x is not None}
by_digits, by_email, by_name = {}, {}, collections.defaultdict(list)
for r in pes:
    d = digits(r[pi['NO-PESERTA']])
    if d:
        by_digits[d] = r
    e = str(r[pi['EMAIL_BELAJAR']] or '').strip().lower()
    if e:
        by_email[e] = r
    by_name[(nm(r[pi['NAMA']]), kls(r[pi['KLS']]))].append(r)

h, p = rows('PSAS')
hi = {str(x).strip(): i for i, x in enumerate(h) if x is not None}

stat = collections.Counter()
unmatched = []
for idx, r in enumerate(p, start=2):
    raw = r[hi['Nomor Peserta']]
    d = digits(raw)
    if d in by_digits:
        stat['cocok_digit_langsung' if str(raw).strip() == str(by_digits[d][pi['NO-PESERTA']]).strip() else 'cocok_setelah_normalisasi'] += 1
        continue
    em = str(r[hi['Email_Belajar']] or '').strip().lower()
    em2 = str(r[hi['Email Address']] or '').strip().lower()
    via = None
    if em in by_email:
        via = ('email_belajar', by_email[em])
    elif em2 in by_email:
        via = ('email_address', by_email[em2])
    else:
        k = (nm(r[hi['Nama Lengkap']]), kls(r[hi['Kelas']]))
        if len(by_name.get(k, [])) == 1:
            via = ('nama+kelas', by_name[k][0])
    stat['rescue_' + (via[0] if via else 'GAGAL')] += 1
    unmatched.append((idx, raw, r[hi['Nama Lengkap']], r[hi['Kelas']], em, via[0] if via else None, via[1][pi['NO-PESERTA']] if via else None))

print('STAT:', dict(stat))
print('\nTidak cocok langsung (baris excel, nopes_form, nama, kelas, email, rescue, nopes_resmi):')
for u in unmatched[:60]:
    print(u)
print('... total', len(unmatched))

print('\nRescue yang nopes_form-nya mirip nopes_resmi (cek salah ketik):')
n = 0
for u in unmatched:
    if u[6] and n < 15:
        print(u[1], '->', u[6]); n += 1

print('\nBaris mapel non-standar / langka:')
for idx, r in enumerate(p, start=2):
    mp = str(r[hi['Mata Pelajaran']]).strip()
    if mp in ('IPA', 'IPS', 'PKN') or mp.startswith('Pendidikan agama'):
        print(idx, repr(mp), r[hi['Nama Lengkap']], r[hi['Kelas']], r[hi['Nomor Peserta']], r[hi['Timestamp']])

print('\nBaris jawaban tidak lengkap:')
ans = [i for i, x in enumerate(h) if x and 'Jawaban Soal' in str(x)]
for idx, r in enumerate(p, start=2):
    miss = [j - ans[0] + 1 for j in ans if r[j] is None or str(r[j]).strip() == '']
    if miss:
        print(idx, r[hi['Nama Lengkap']], r[hi['Kelas']], str(r[hi['Mata Pelajaran']])[:20], 'kosong no:', miss)

print('\nContoh email beda (form vs DATA-PESERTA):')
n = 0
for idx, r in enumerate(p, start=2):
    d = digits(r[hi['Nomor Peserta']])
    if d in by_digits:
        a = str(r[hi['Email_Belajar']] or '').strip().lower()
        b = str(by_digits[d][pi['EMAIL_BELAJAR']] or '').strip().lower()
        if a != b and n < 12:
            print(idx, repr(a), 'vs', repr(b)); n += 1

print('\nDATA-PESERTA nopes kosong:')
for r in pes:
    if not digits(r[pi['NO-PESERTA']]):
        print(r[pi['No']], r[pi['NAMA']], r[pi['KLS']])
