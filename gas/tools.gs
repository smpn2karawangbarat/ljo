/**
 * tools.gs - Alat bantu admin LJO (menu di Google Sheet).
 * Port dari tools-data/_konversi_psas_ke_rekap.py: sheet PSAS (Google Form) -> sheet REKAP.
 *
 * Menu: Tools LJO (muncul saat spreadsheet dibuka; butuh script TERIKAT ke spreadsheet).
 * Tidak perlu deploy web app: cukup `clasp push`. Semua fungsi memakai awalan T_ agar
 * tidak bentrok dengan Kode.js (satu namespace global).
 *
 * Hasil:
 *  - Kolom AZ di sheet PSAS: status per baris (BERHASIL / SIAP IMPOR / GAGAL / DILEWATI + alasan).
 *  - Sheet laporan: IMPOR_LAPORAN, IMPOR_DETAIL, IMPOR_DITOLAK, IMPOR_DIPULIHKAN, IMPOR_PERINGATAN.
 *  - Sheet opsional KOREKSI (Baris PSAS | Nopes benar | Mapel benar) untuk koreksi manual.
 */
var TOOLS_CFG = {
  SHEET_PSAS: 'PSAS',
  SHEET_PESERTA: 'DATA-PESERTA',
  SHEET_JADWAL: 'JADWAL',
  SHEET_REKAP: 'REKAP',
  SHEET_KOREKSI: 'KOREKSI',
  STATUS_COL: 52,            // kolom AZ
  STATUS_HEADER: 'STATUS_IMPOR',
  HP_OPTIONS: ['Sendiri', 'Teman', 'Pengawas', 'Sekolah', 'Lainnya'],
  MAX_KOSONG: 3,
  MAPEL_ALIAS: { 'pkn': 'pendidikan pancasila', 'ppkn': 'pendidikan pancasila' },
  REKAP_HEADERS: ['Timestamp', 'Email Address', 'Score', 'Nama Lengkap', 'Nomor Peserta', 'Kelas',
    'Email_Belajar', 'Mata Pelajaran', 'Mulai', 'Jawaban', 'HP yg digunakan', 'Selesai'],
  REPORT_SHEETS: ['IMPOR_LAPORAN', 'IMPOR_DETAIL', 'IMPOR_DITOLAK', 'IMPOR_DIPULIHKAN', 'IMPOR_PERINGATAN']
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tools LJO')
    .addItem('1. Cek PSAS (simulasi, tidak ke REKAP)', 'toolsCekPsas')
    .addItem('2. Cek + Impor PSAS ke REKAP', 'toolsImporPsas')
    .addSeparator()
    .addItem('Buat sheet KOREKSI (koreksi manual)', 'toolsBuatKoreksi')
    .addItem('Hapus status kolom AZ (PSAS)', 'toolsHapusStatus')
    .addToUi();
}

function toolsCekPsas() { T_jalankan_(false); }
function toolsImporPsas() { T_jalankan_(true); }

function toolsBuatKoreksi() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(TOOLS_CFG.SHEET_KOREKSI);
  if (sh) { SpreadsheetApp.getUi().alert('Sheet KOREKSI sudah ada.'); return; }
  sh = ss.insertSheet(TOOLS_CFG.SHEET_KOREKSI);
  sh.appendRow(['Baris PSAS', 'Nopes benar', 'Mapel benar']);
  sh.getRange('A1:C1').setFontWeight('bold');
  sh.getRange('E1').setValue('Isi nomor baris di sheet PSAS, lalu Nopes benar dan/atau Mapel benar (nama atau kode mapel). Kosongkan yang tidak dikoreksi. Jalankan menu Cek lagi.');
  SpreadsheetApp.getUi().alert('Sheet KOREKSI dibuat.');
}

function toolsHapusStatus() {
  var ui = SpreadsheetApp.getUi();
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TOOLS_CFG.SHEET_PSAS);
  if (!sh) { ui.alert('Sheet PSAS tidak ditemukan.'); return; }
  var r = ui.alert('Hapus status', 'Hapus isi kolom ' + T_colLetter_(TOOLS_CFG.STATUS_COL) + ' (kecuali header) di sheet PSAS? Data REKAP tidak berubah.', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  var n = sh.getLastRow() - 1;
  if (n > 0) sh.getRange(2, TOOLS_CFG.STATUS_COL, n, 1).clearContent();
  ui.alert('Status dihapus.');
}

// ========== util ==========
function T_s_(v) { return v == null ? '' : String(v).trim(); }
function T_digits_(v) { return T_s_(v).replace(/\D/g, ''); }
function T_txt_(v) { return T_s_(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function T_name_(v) { return T_s_(v).toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }
function T_kelas_(v) {
  var t = T_s_(v).toLowerCase().replace(/[^0-9a-z]/g, '');
  var rm = [['viii', '8'], ['vii', '7'], ['ix', '9']];
  for (var i = 0; i < rm.length; i++) if (t.indexOf(rm[i][0]) === 0) return rm[i][1] + t.slice(rm[i][0].length);
  return t;
}
function T_colLetter_(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
function T_mk_(hdr) {
  var o = {};
  for (var i = 0; i < hdr.length; i++) {
    if (!hdr[i]) continue;
    o[String(hdr[i]).toUpperCase().replace(/[^A-Z0-9\/]/g, '')] = i;
  }
  return o;
}
function T_fmtTs_(v, tz) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, tz, 'yyyy-MM-dd HH:mm:ss');
  return T_s_(v);
}

// Kemiripan teks mirip difflib.SequenceMatcher.ratio (Ratcliff/Obershelp)
function T_matches_(a, b) {
  if (!a || !b) return 0;
  var best = 0, ai = 0, bj = 0;
  var prev = [];
  for (var j = 0; j <= b.length; j++) prev.push(0);
  for (var i = 1; i <= a.length; i++) {
    var cur = [0];
    for (j = 1; j <= b.length; j++) {
      if (a.charAt(i - 1) === b.charAt(j - 1)) {
        var v = prev[j - 1] + 1;
        cur.push(v);
        if (v > best) { best = v; ai = i - v; bj = j - v; }
      } else cur.push(0);
    }
    prev = cur;
  }
  if (!best) return 0;
  return best + T_matches_(a.slice(0, ai), b.slice(0, bj)) + T_matches_(a.slice(ai + best), b.slice(bj + best));
}
function T_ratio_(a, b) {
  if (!a.length && !b.length) return 1;
  return 2 * T_matches_(a, b) / (a.length + b.length);
}
function T_sortWords_(s) { return s.split(' ').sort().join(' '); }
function T_nameSim_(a, b) {
  a = T_name_(a); b = T_name_(b);
  if (!a || !b) return 0;
  return Math.max(T_ratio_(a, b), T_ratio_(T_sortWords_(a), T_sortWords_(b)));
}
function T_lev_(a, b, maxd) {
  if (Math.abs(a.length - b.length) > maxd) return maxd + 1;
  var prev = [];
  for (var j = 0; j <= b.length; j++) prev.push(j);
  for (var i = 1; i <= a.length; i++) {
    var cur = [i];
    for (j = 1; j <= b.length; j++) {
      cur.push(Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) !== b.charAt(j - 1) ? 1 : 0)));
    }
    prev = cur;
  }
  return prev[prev.length - 1];
}

function T_table_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" tidak ditemukan.');
  var v = sh.getDataRange().getValues();
  if (!v.length) throw new Error('Sheet "' + name + '" kosong.');
  var hdr = v[0].map(T_s_);
  var rows = [];
  for (var i = 1; i < v.length; i++) rows.push({ n: i + 1, r: v[i] });
  return { hdr: hdr, idx: T_mk_(hdr), rows: rows };
}
function T_need_(idx, keys, sheet) {
  var miss = [];
  keys.forEach(function (k) { if (idx[k] == null) miss.push(k); });
  if (miss.length) throw new Error('Kolom sheet ' + sheet + ' tidak ditemukan: ' + miss.join(', '));
}

// ========== inti: hitung (tanpa menulis apa pun) ==========
function T_hitung_() {
  var C = TOOLS_CFG;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  var sc = C.STATUS_COL - 1;

  // --- PSAS ---
  var psas = T_table_(ss, C.SHEET_PSAS);
  var hdr = psas.hdr, hi = psas.idx;
  for (var h = sc; h < hdr.length; h++) {
    if (hdr[h] && !(h === sc && hdr[h] === C.STATUS_HEADER)) {
      throw new Error('Kolom ' + T_colLetter_(h + 1) + ' di sheet PSAS sudah berisi header "' + hdr[h] + '". Kolom status harus ' + T_colLetter_(C.STATUS_COL) + ' dan kosong. Ubah TOOLS_CFG.STATUS_COL di tools.gs.');
    }
  }
  T_need_(hi, ['TIMESTAMP', 'NAMALENGKAP', 'KELAS', 'NOMORPESERTA', 'MATAPELAJARAN'], 'PSAS');
  var ansCols = {};
  for (var i = 0; i < hdr.length && i < sc; i++) {
    var m = hdr[i].match(/\[No\.?\s*(\d+)\]/i);
    if (m && hdr[i].toLowerCase().indexOf('jawaban') >= 0) ansCols[parseInt(m[1], 10)] = i;
  }

  // --- DATA-PESERTA ---
  var pt = T_table_(ss, C.SHEET_PESERTA), pi = pt.idx;
  T_need_(pi, ['NOPESERTA', 'NAMA', 'KLS', 'EMAILBELAJAR'], C.SHEET_PESERTA);
  var PES = [], byD = {}, byEmail = {}, byName = {}, byKls = {};
  pt.rows.forEach(function (x) {
    var r = x.r, d = T_digits_(r[pi.NOPESERTA]);
    if (!d || !T_s_(r[pi.NAMA])) return;
    if (byD[d]) return;
    var o = { nopes: T_s_(r[pi.NOPESERTA]), raw: r[pi.NOPESERTA], d: d, nama: T_s_(r[pi.NAMA]), kls: T_s_(r[pi.KLS]), email: T_s_(r[pi.EMAILBELAJAR]) };
    PES.push(o); byD[d] = o;
    if (o.email) byEmail[o.email.toLowerCase()] = o;
    var nk = T_name_(o.nama); (byName[nk] = byName[nk] || []).push(o);
    var kk = T_kelas_(o.kls); (byKls[kk] = byKls[kk] || []).push(o);
  });

  // --- JADWAL ---
  var jt = T_table_(ss, C.SHEET_JADWAL), ji = jt.idx;
  T_need_(ji, ['MATAPELAJARAN', 'JUMLAHSOAL'], C.SHEET_JADWAL);
  var JAD = [], jadBy = {};
  jt.rows.forEach(function (x) {
    var r = x.r;
    if (!T_s_(r[ji.MATAPELAJARAN])) return;
    var j = { mapel: T_s_(r[ji.MATAPELAJARAN]), kode: ji.KODEMAPEL != null ? T_s_(r[ji.KODEMAPEL]) : '', n: parseInt(r[ji.JUMLAHSOAL], 10) || 40 };
    JAD.push(j);
    jadBy[T_txt_(j.mapel)] = j;
    if (j.kode) jadBy[T_txt_(j.kode)] = j;
  });
  function resolveMapel(v) {
    var t = T_txt_(v);
    if (jadBy[t]) return { j: jadBy[t], note: '' };
    var al = C.MAPEL_ALIAS[t];
    if (al && jadBy[al]) return { j: jadBy[al], note: 'alias mapel: ' + T_s_(v) + ' -> ' + jadBy[al].mapel };
    var best = null, bs = 0;
    JAD.forEach(function (j) { var r = T_ratio_(t, T_txt_(j.mapel)); if (r > bs) { best = j; bs = r; } });
    if (best && bs >= 0.9) return { j: best, note: 'mapel mirip: ' + T_s_(v) + ' -> ' + best.mapel };
    return { j: null, note: '' };
  }

  // --- REKAP yang sudah ada (cegah dobel) ---
  var rekapSet = {};
  var rk = ss.getSheetByName(C.SHEET_REKAP);
  if (rk && rk.getLastRow() > 1) {
    var rv = rk.getRange(2, 1, rk.getLastRow() - 1, 12).getValues();
    rv.forEach(function (r) { rekapSet[T_digits_(r[4]) + '|' + T_txt_(r[7])] = true; });
  }

  // --- KOREKSI manual (opsional) ---
  var koreksi = {};
  var ks = ss.getSheetByName(C.SHEET_KOREKSI);
  if (ks && ks.getLastRow() > 1) {
    ks.getRange(2, 1, ks.getLastRow() - 1, 3).getValues().forEach(function (r) {
      var n = parseInt(r[0], 10);
      if (n) koreksi[n] = { nopes: T_digits_(r[1]), mapel: T_s_(r[2]) };
    });
  }

  function resolvePeserta(rec) {
    var raw = T_s_(rec.nopes), d = T_digits_(raw);
    if (byD[d]) { var o0 = byD[d]; return { o: o0, how: raw === o0.nopes ? 'EXACT' : 'NORMALISASI_FORMAT', conf: 'TINGGI', ev: [], why: '' }; }
    var cands = {};
    function add(o, ev) { if (!cands[o.nopes]) cands[o.nopes] = { o: o, ev: {} }; cands[o.nopes].ev[ev] = true; }
    var em1 = T_s_(rec.eb).toLowerCase(), em2 = T_s_(rec.ea).toLowerCase();
    if (em1 && byEmail[em1]) add(byEmail[em1], 'email_belajar');
    if (em2 && byEmail[em2]) add(byEmail[em2], 'email_address');
    var nk = T_name_(rec.nama), kk = T_kelas_(rec.kelas);
    (byName[nk] || []).forEach(function (o) { add(o, 'nama_sama'); });
    if (byKls[kk]) byKls[kk].forEach(function (o) { if (T_nameSim_(rec.nama, o.nama) >= 0.85) add(o, 'nama_mirip_kelas_sama'); });
    if (d.length >= 6) PES.forEach(function (o) { if (T_lev_(d, o.d, 2) <= 2) add(o, 'nopes_mirip'); });
    var ranked = [];
    Object.keys(cands).forEach(function (key) {
      var o = cands[key].o, ev = cands[key].ev;
      var ns = T_nameSim_(rec.nama, o.nama);
      var cm = !!kk && kk === T_kelas_(o.kls);
      var hasEm = !!(ev.email_belajar || ev.email_address);
      var strong = hasEm || !!ev.nopes_mirip || !!ev.nama_mirip_kelas_sama || (cm && !!ev.nama_sama);
      var score = ns + (hasEm ? 0.3 : 0) + (ev.nopes_mirip ? 0.3 : 0) + (cm ? 0.2 : 0);
      ranked.push({ score: score, ns: ns, o: o, ev: ev, cm: cm, strong: strong, hasEm: hasEm });
    });
    ranked.sort(function (a, b) { return b.score - a.score; });
    var ok = ranked.filter(function (x) { return x.ns >= 0.75 && x.strong && (x.ns >= 0.9 || x.hasEm); });
    function info(arr) { return arr.slice(0, 2).map(function (x) { return x.o.nopes + ' (' + x.o.nama + ', sim ' + x.ns.toFixed(2) + ')'; }).join('; '); }
    if (!ok.length) return { o: null, why: ranked.length ? 'kandidat ditolak: ' + info(ranked) : 'tidak ada kandidat' };
    if (ok.length > 1 && ok[0].score - ok[1].score < 0.1) return { o: null, why: 'ambigu: ' + info(ok) };
    var b = ok[0], evl = Object.keys(b.ev);
    if (b.cm) evl.push('kelas_sama');
    var conf = (b.ns >= 0.85 && (b.ev.email_belajar || b.ev.email_address || b.ev.nopes_mirip)) ? 'TINGGI' : 'SEDANG';
    return { o: b.o, how: 'DIPULIHKAN', conf: conf, ev: evl.sort(), why: '' };
  }

  // --- bangun record ---
  var recs = [], nBlank = 0, nSudah = 0;
  var priorStatus = {};
  psas.rows.forEach(function (x) {
    var r = x.r, empty = true;
    for (var c = 0; c < sc && c < r.length; c++) if (T_s_(r[c])) { empty = false; break; }
    if (empty) { nBlank++; return; }
    var g = function (k) { return hi[k] != null ? r[hi[k]] : null; };
    var prior = r.length > sc ? T_s_(r[sc]) : '';
    var rec = { row: x.n, ts: g('TIMESTAMP'), nama: g('NAMALENGKAP'), kelas: g('KELAS'), nopes: g('NOMORPESERTA'),
      eb: g('EMAILBELAJAR'), ea: g('EMAILADDRESS'), mapel: g('MATAPELAJARAN'), hp: g('HPYGDIGUNAKAN'), r: r,
      status: '', reason: '', notes: [], off: null, jad: null, how: '', conf: '', ev: [], ans: null, prior: prior };
    if (/^BERHASIL/i.test(prior)) { rec.status = 'SUDAH_BERHASIL'; nSudah++; }
    recs.push(rec);
  });

  var WARN = [];
  recs.forEach(function (rec) {
    if (rec.status) return;
    var kor = koreksi[rec.row] || {};
    var res;
    if (kor.nopes) {
      if (byD[kor.nopes]) res = { o: byD[kor.nopes], how: 'KOREKSI_MANUAL', conf: 'TINGGI', ev: [], why: '' };
      else res = { o: null, why: 'KOREKSI nopes ' + kor.nopes + ' tidak ada di DATA-PESERTA' };
    } else res = resolvePeserta(rec);
    if (!res.o) {
      rec.status = 'DITOLAK_NOPES_TIDAK_VALID';
      rec.reason = 'nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; ' + res.why;
      return;
    }
    var o = res.o;
    rec.off = o; rec.how = res.how; rec.conf = res.conf; rec.ev = res.ev;
    if (res.how === 'NORMALISASI_FORMAT') rec.notes.push('format nopes dinormalisasi (' + T_s_(rec.nopes) + ' -> ' + o.nopes + ')');
    if (res.how === 'DIPULIHKAN') rec.notes.push('nopes dikoreksi ' + T_s_(rec.nopes) + ' -> ' + o.nopes + ' (keyakinan ' + res.conf + '; bukti: ' + res.ev.join(',') + ')');
    if (res.how === 'KOREKSI_MANUAL') rec.notes.push('nopes dikoreksi manual via sheet KOREKSI: ' + T_s_(rec.nopes) + ' -> ' + o.nopes);
    var ns = T_nameSim_(rec.nama, o.nama);
    if (ns < 0.6) {
      WARN.push([rec.row, T_s_(rec.nama), o.nopes, 'NAMA_BEDA', 'nama form: ' + T_s_(rec.nama) + ' | nama resmi: ' + o.nama + ' | sim ' + ns.toFixed(2)]);
      rec.notes.push('nama beda dengan DATA-PESERTA');
    }
    if (T_s_(rec.kelas) && T_kelas_(rec.kelas) !== T_kelas_(o.kls)) {
      WARN.push([rec.row, T_s_(rec.nama), o.nopes, 'KELAS_BEDA', 'kelas form: ' + T_s_(rec.kelas) + ' | kelas resmi: ' + o.kls]);
      rec.notes.push('kelas beda dengan DATA-PESERTA');
    }
    if (T_s_(rec.eb).toLowerCase() !== o.email.toLowerCase()) rec.notes.push('email form beda dengan DATA-PESERTA');
    if (!(rec.ts instanceof Date) || isNaN(rec.ts.getTime())) {
      WARN.push([rec.row, T_s_(rec.nama), o.nopes, 'TIMESTAMP_TIDAK_VALID', 'Timestamp: ' + T_s_(rec.ts)]);
      rec.notes.push('timestamp tidak valid');
    }
    var jr;
    if (kor.mapel) {
      var kj = jadBy[T_txt_(kor.mapel)];
      jr = kj ? { j: kj, note: 'mapel dikoreksi manual via KOREKSI: ' + T_s_(rec.mapel) + ' -> ' + kj.mapel } : { j: null, note: '' };
    } else jr = resolveMapel(rec.mapel);
    if (!jr.j) {
      rec.status = 'DITOLAK_MAPEL_TIDAK_DIKENAL';
      rec.reason = 'mata pelajaran tidak ada di JADWAL: ' + T_s_(kor.mapel || rec.mapel);
      return;
    }
    rec.jad = jr.j;
    if (jr.note) { rec.notes.push(jr.note); WARN.push([rec.row, T_s_(rec.nama), o.nopes, 'MAPEL_DIPETAKAN', jr.note]); }
  });

  function tkey(rec) { return (rec.ts instanceof Date ? rec.ts.getTime() : 0); }
  function cmp(a, b) { return tkey(a) - tkey(b) || a.row - b.row; }
  function answersOf(rec) {
    var out = [];
    for (var k = 1; k <= rec.jad.n; k++) out.push(ansCols[k] != null ? T_s_(rec.r[ansCols[k]]).toUpperCase() : '');
    return out;
  }
  var VALID = { A: 1, B: 1, C: 1, D: 1 };

  var groups = {};
  recs.forEach(function (rec) {
    if (rec.off && rec.jad && !rec.status) {
      var key = rec.off.d + '|' + T_txt_(rec.jad.mapel);
      (groups[key] = groups[key] || []).push(rec);
    }
  });

  var okRecs = [];
  Object.keys(groups).forEach(function (key) {
    var lst = groups[key].sort(cmp);
    if (rekapSet[key]) {
      lst.forEach(function (x) { x.status = 'SUDAH_ADA_DI_REKAP'; x.reason = 'nopes+mapel sudah ada di sheet REKAP, tidak diimpor lagi'; });
      return;
    }
    var first = lst[0];
    lst.slice(1).forEach(function (dup) {
      var same = answersOf(dup).join('|') === answersOf(first).join('|');
      dup.status = 'DUPLIKAT_DILEWATI';
      dup.reason = 'duplikat nopes+mapel dengan baris ' + first.row + ' (dipertahankan karena paling awal); jawaban ' + (same ? 'sama' : 'BEDA');
    });
    var ans = answersOf(first), miss = [], bad = [];
    ans.forEach(function (a, i) {
      if (a === '') miss.push(i + 1);
      else if (!VALID[a]) bad.push((i + 1) + '=' + a);
    });
    if (miss.length > C.MAX_KOSONG || bad.length) {
      var later = [];
      lst.slice(1).forEach(function (d) {
        var da = answersOf(d);
        if (da.every(function (a) { return VALID[a]; })) later.push(d.row);
      });
      var extra = later.length ? ' | catatan: duplikat lengkap ada di baris ' + later.join(',') + ' (tidak diimpor sesuai aturan ambil yang pertama; koreksi manual bila perlu)' : '';
      if (miss.length > C.MAX_KOSONG) {
        first.status = 'DITOLAK_JAWABAN_TIDAK_LENGKAP';
        first.reason = 'soal kosong no: ' + miss.join(',') + ' (jumlah soal ' + first.jad.n + ')' + extra;
      } else {
        first.status = 'DITOLAK_JAWABAN_TIDAK_VALID';
        first.reason = 'nilai jawaban tidak valid: ' + bad.join(',') + extra;
      }
      return;
    }
    if (miss.length) {
      first.kosong = miss;
      first.notes.push('soal kosong no ' + miss.join(',') + ' dipulihkan (maks ' + C.MAX_KOSONG + ' soal), dihitung salah');
      WARN.push([first.row, T_s_(first.nama), first.off.nopes, 'JAWABAN_KOSONG_DIIMPOR', 'soal kosong no: ' + miss.join(',')]);
    }
    var over = [];
    Object.keys(ansCols).forEach(function (k) { if (parseInt(k, 10) > first.jad.n && T_s_(first.r[ansCols[k]])) over.push(k); });
    if (over.length) first.notes.push('ada jawaban melebihi jumlah soal (no ' + over.join(',') + ') diabaikan');
    var hp = T_s_(first.hp), hpv = hp;
    var hm = C.HP_OPTIONS.filter(function (x) { return x.toLowerCase() === hp.toLowerCase(); });
    if (hm.length) hpv = hm[0];
    else {
      first.notes.push(hp ? 'HP tidak standar: ' + hp : 'HP kosong');
      WARN.push([first.row, T_s_(first.nama), first.off.nopes, hp ? 'HP_TIDAK_STANDAR' : 'HP_KOSONG', hp || '(kosong)']);
    }
    first.hpv = hpv; first.ans = ans;
    first.status = first.how === 'DIPULIHKAN' ? 'IMPOR_DIPULIHKAN' : 'IMPOR_OK';
    okRecs.push(first);
  });
  okRecs.sort(cmp);

  return { ss: ss, tz: tz, recs: recs, okRecs: okRecs, WARN: WARN, nBlank: nBlank, nSudah: nSudah, nPes: PES.length, ansCount: Object.keys(ansCols).length };
}

// ========== tulis hasil ==========
function T_statusText_(rec, doImport) {
  var notes = rec.notes.length ? ' | CATATAN: ' + rec.notes.join('; ') : '';
  if (rec.status === 'SUDAH_BERHASIL') return rec.prior;
  if (rec.status === 'IMPOR_OK' || rec.status === 'IMPOR_DIPULIHKAN') {
    return (doImport ? 'BERHASIL: diimpor ke REKAP' : 'SIAP IMPOR') + (rec.status === 'IMPOR_DIPULIHKAN' ? ' (nopes dipulihkan, CEK)' : '') + notes;
  }
  if (rec.status.indexOf('DITOLAK') === 0) return 'GAGAL (' + rec.status.replace('DITOLAK_', '') + '): ' + rec.reason + notes;
  return 'DILEWATI (' + rec.status + '): ' + rec.reason + notes;
}

function T_tulisStatus_(res, doImport) {
  var C = TOOLS_CFG;
  var sh = res.ss.getSheetByName(C.SHEET_PSAS);
  var last = sh.getLastRow();
  if (last < 2) return;
  var arr = [];
  for (var i = 0; i < last - 1; i++) arr.push(['']);
  var existing = sh.getRange(2, C.STATUS_COL, last - 1, 1).getValues();
  for (i = 0; i < existing.length; i++) arr[i][0] = existing[i][0];
  res.recs.forEach(function (rec) { arr[rec.row - 2][0] = T_statusText_(rec, doImport); });
  sh.getRange(1, C.STATUS_COL).setValue(C.STATUS_HEADER).setFontWeight('bold');
  sh.getRange(2, C.STATUS_COL, arr.length, 1).setValues(arr);
}

function T_tulisRekap_(res) {
  var C = TOOLS_CFG;
  var ss = res.ss;
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var sh = ss.getSheetByName(C.SHEET_REKAP);
    if (!sh) sh = ss.insertSheet(C.SHEET_REKAP);
    if (sh.getLastRow() === 0) sh.appendRow(C.REKAP_HEADERS);
    var rows = res.okRecs.map(function (rec) {
      var o = rec.off, ts = T_fmtTs_(rec.ts, res.tz);
      return [ts, o.email, '', o.nama, o.raw, o.kls, o.email, rec.jad.mapel, '', rec.ans.join('|'), rec.hpv, ts];
    });
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, 12).setValues(rows);
    SpreadsheetApp.flush();
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

function T_writeSheet_(ss, name, headers, data) {
  var sh = ss.getSheetByName(name);
  if (sh) sh.clear(); else sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1F4E78').setFontColor('#ffffff');
  if (data.length) {
    var norm = data.map(function (r) { return r.map(function (v) { return v == null ? '' : v; }); });
    sh.getRange(2, 1, norm.length, headers.length).setValues(norm);
  }
  sh.setFrozenRows(1);
}

function T_tulisLaporan_(res, doImport) {
  var C = TOOLS_CFG, ss = res.ss, tz = res.tz;
  var recs = res.recs, okRecs = res.okRecs;
  var cnt = {};
  recs.forEach(function (r) { cnt[r.status] = (cnt[r.status] || 0) + 1; });
  function c(k) { return cnt[k] || 0; }
  function nHow(h) { return okRecs.filter(function (r) { return r.how === h; }).length; }
  var summary = [
    ['Mode', doImport ? 'CEK + IMPOR ke REKAP' : 'SIMULASI (tidak menulis ke REKAP)'],
    ['Dibuat', Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss')],
    ['Baris data PSAS (tidak kosong)', recs.length],
    ['Baris kosong dilewati', res.nBlank],
    ['Sudah BERHASIL sebelumnya (dilewati)', res.nSudah],
    ['Peserta resmi di DATA-PESERTA', res.nPes],
    [doImport ? 'DIIMPOR KE REKAP (batch ini)' : 'SIAP DIIMPOR (batch ini)', okRecs.length],
    ['  - nopes exact', nHow('EXACT')],
    ['  - nopes beda format, dinormalisasi', nHow('NORMALISASI_FORMAT')],
    ['  - nopes dipulihkan (CEK sheet IMPOR_DIPULIHKAN)', nHow('DIPULIHKAN')],
    ['  - nopes dikoreksi manual (sheet KOREKSI)', nHow('KOREKSI_MANUAL')],
    ['  - jawaban kosong 1-3 soal', okRecs.filter(function (r) { return r.kosong; }).length],
    ['GAGAL: nopes tidak valid', c('DITOLAK_NOPES_TIDAK_VALID')],
    ['GAGAL: mapel tidak dikenal', c('DITOLAK_MAPEL_TIDAK_DIKENAL')],
    ['GAGAL: jawaban tidak lengkap (> ' + C.MAX_KOSONG + ' kosong)', c('DITOLAK_JAWABAN_TIDAK_LENGKAP')],
    ['GAGAL: jawaban tidak valid (bukan A-D)', c('DITOLAK_JAWABAN_TIDAK_VALID')],
    ['DILEWATI: duplikat dalam PSAS (ambil yang pertama)', c('DUPLIKAT_DILEWATI')],
    ['DILEWATI: sudah ada di REKAP', c('SUDAH_ADA_DI_REKAP')],
    ['Peringatan (lihat IMPOR_PERINGATAN)', res.WARN.length],
    ['Kolom jawaban terdeteksi di PSAS', res.ansCount]
  ];
  var perMapel = {}, perTgl = {};
  okRecs.forEach(function (r) {
    perMapel[r.jad.mapel] = (perMapel[r.jad.mapel] || 0) + 1;
    var k = r.jad.mapel + ' | ' + T_fmtTs_(r.ts, tz).slice(0, 10);
    perTgl[k] = (perTgl[k] || 0) + 1;
  });
  Object.keys(perMapel).sort().forEach(function (k) { summary.push(['Batch per mapel: ' + k, perMapel[k]]); });
  Object.keys(perTgl).sort().forEach(function (k) { summary.push(['Batch per mapel & tanggal: ' + k, perTgl[k]]); });
  summary.push(['Catatan', 'Score dikosongkan (sama seperti impor Python). Mulai dikosongkan. Selesai = Timestamp Form.']);
  summary.push(['Catatan', 'Nama, kelas, email di REKAP memakai data resmi DATA-PESERTA.']);

  var detail = [], skipped = [], rescued = [];
  recs.slice().sort(function (a, b) { return a.row - b.row; }).forEach(function (rec) {
    var o = rec.off;
    var line = [rec.row, T_fmtTs_(rec.ts, tz), T_s_(rec.nama), T_s_(rec.kelas), T_s_(rec.nopes), T_s_(rec.mapel), o ? o.nopes : '', o ? o.nama : '', rec.status, [rec.reason].concat(rec.notes).filter(function (x) { return x; }).join(' | ')];
    detail.push(line);
    if (rec.status.indexOf('DITOLAK') === 0 || rec.status === 'DUPLIKAT_DILEWATI' || rec.status === 'SUDAH_ADA_DI_REKAP') skipped.push(line);
    if (rec.how === 'DIPULIHKAN') rescued.push([rec.row, T_s_(rec.nama), T_s_(rec.kelas), T_s_(rec.nopes), o.nopes, o.nama, o.kls, rec.conf, rec.ev.join(','), rec.status]);
  });

  T_writeSheet_(ss, 'IMPOR_LAPORAN', ['Item', 'Nilai'], summary);
  var dh = ['Baris PSAS', 'Timestamp', 'Nama (form)', 'Kelas (form)', 'Nopes (form)', 'Mapel (form)', 'Nopes resmi', 'Nama resmi', 'Status', 'Catatan'];
  T_writeSheet_(ss, 'IMPOR_DETAIL', dh, detail);
  T_writeSheet_(ss, 'IMPOR_DITOLAK', dh, skipped);
  T_writeSheet_(ss, 'IMPOR_DIPULIHKAN', ['Baris PSAS', 'Nama (form)', 'Kelas (form)', 'Nopes (form)', 'Nopes resmi', 'Nama resmi', 'Kelas resmi', 'Keyakinan', 'Bukti', 'Status'], rescued);
  T_writeSheet_(ss, 'IMPOR_PERINGATAN', ['Baris PSAS', 'Nama (form)', 'Nopes resmi', 'Jenis', 'Detail'], res.WARN);
  return { cnt: cnt, skipped: skipped.length, rescued: rescued.length };
}

// ========== orkestrasi ==========
function T_jalankan_(doImport) {
  var ui = SpreadsheetApp.getUi();
  try {
    var res = T_hitung_();
    var ok = res.okRecs.length;
    var gagal = res.recs.filter(function (r) { return r.status.indexOf('DITOLAK') === 0; }).length;
    var lewati = res.recs.filter(function (r) { return r.status === 'DUPLIKAT_DILEWATI' || r.status === 'SUDAH_ADA_DI_REKAP'; }).length;
    var pulih = res.okRecs.filter(function (r) { return r.how === 'DIPULIHKAN'; }).length;
    if (doImport) {
      if (!ok) {
        doImport = false;
      } else {
        var msg = ok + ' baris akan DIIMPOR ke REKAP.\n' + gagal + ' baris gagal, ' + lewati + ' baris dilewati.\n' +
          (pulih ? pulih + ' baris nopes DIPULIHKAN otomatis (sebaiknya cek dulu lewat menu Cek, sheet IMPOR_DIPULIHKAN).\n' : '') +
          '\nLanjutkan impor?';
        var a = ui.alert('Konfirmasi impor ke REKAP', msg, ui.ButtonSet.YES_NO);
        if (a !== ui.Button.YES) doImport = false;
        else T_tulisRekap_(res);
      }
    }
    T_tulisStatus_(res, doImport);
    T_tulisLaporan_(res, doImport);
    ui.alert('Selesai',
      (doImport ? 'Diimpor ke REKAP: ' : 'Siap impor (simulasi): ') + ok + ' baris.\nGagal: ' + gagal + ' | Dilewati: ' + lewati + ' | Peringatan: ' + res.WARN.length +
      '\n\nStatus per baris ada di kolom ' + T_colLetter_(TOOLS_CFG.STATUS_COL) + ' sheet PSAS. Laporan: sheet IMPOR_LAPORAN, IMPOR_DETAIL, IMPOR_DITOLAK, IMPOR_DIPULIHKAN, IMPOR_PERINGATAN.', ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}
