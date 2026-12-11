/**
 * LJO - Lembar Jawaban Online
 * SMPN 2 Karawang Barat | PSAS Ganjil 2026
 *
 * Sheets: DATA-PESERTA, JADWAL, INFO, REKAP
 */
var CONFIG = {
  SPREADSHEET_ID: '',
  SHEET: {
    PESERTA: 'DATA-PESERTA',
    JADWAL: 'JADWAL',
    INFO: 'INFO',
    REKAP: 'REKAP',
    KUNCI: 'KUNCI'
  },
  TOLERANCE_MINUTES: 120,
  HP_OPTIONS: ['Sendiri', 'Teman', 'Pengawas', 'Sekolah', 'Lainnya'],
  OPTIONS: ['A', 'B', 'C', 'D'],
  SEARCH_LIMIT: 15,
  DEFAULTS: {
    title: 'LJO',
    subtitle: 'Lembar Jawaban Online',
    sekolah: 'SMPN 2 Karawang Barat',
    kegiatan: 'PSAS Ganjil 2026',
    petunjuk: [
      'Pilih tingkat dan kelas, lalu klik nama Anda.',
      'Klik tombol Kerjakan pada mata pelajaran sesuai jadwal.',
      'Jawab semua soal, pilih HP yang digunakan, lalu klik Kirim.',
      'Setiap mata pelajaran hanya dapat dikerjakan satu kali.'
    ]
  }
};

var REKAP_HEADERS = [
  'Timestamp', 'Email Address', 'Score', 'Nama Lengkap', 'Nomor Peserta',
  'Kelas', 'Email_Belajar', 'Mata Pelajaran', 'Mulai', 'Jawaban',
  'HP yg digunakan', 'Selesai'
];

// ========== Util ==========
function pad2_(n) { return n < 10 ? '0' + n : '' + n; }
function fmtDT_(d) {
  return d.getFullYear() + '-' + pad2_(d.getMonth() + 1) + '-' + pad2_(d.getDate()) + ' ' +
    pad2_(d.getHours()) + ':' + pad2_(d.getMinutes()) + ':' + pad2_(d.getSeconds());
}
function norm_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function naturalSort_(a, b) { return String(a).localeCompare(String(b), 'id', { numeric: true }); }
function tingkatOf_(kelas) {
  var s = String(kelas == null ? '' : kelas).trim().toUpperCase();
  var m = s.match(/^(\d+|[IVXLCDM]+)/);
  return m ? m[1] : '';
}
function findCol_(headers, candidates) {
  for (var i = 0; i < candidates.length; i++) {
    var idx = headers.indexOf(candidates[i]);
    if (idx >= 0) return idx;
  }
  return -1;
}

// ========== Date/Time helpers ==========
var HARI_INDO = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var BULAN_INDO = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function toDate_(val) {
  if (val == null || val === '') return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  if (typeof val === 'number') {
    if (val > 10000 && val < 100000) return new Date(Math.round((val - 25569) * 86400000));
    return new Date(val);
  }
  var s = String(val).trim();
  if (!s) return null;
  var m = s.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);
  if (m) {
    var dd = parseInt(m[1], 10), mo = parseInt(m[2], 10) - 1, yy = parseInt(m[3], 10);
    if (yy < 100) yy += 2000;
    var d = new Date(yy, mo, dd);
    return isNaN(d.getTime()) ? null : d;
  }
  var d2 = new Date(s);
  return isNaN(d2.getTime()) ? null : d2;
}

function formatTanggalIndo_(val) {
  var d = toDate_(val);
  if (!d) return norm_(val);
  return HARI_INDO[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN_INDO[d.getMonth()] + ' ' + d.getFullYear();
}

function parseTimeRange_(val) {
  if (val == null || val === '') return null;
  if (val instanceof Date) {
    return { single: true, startH: val.getHours(), startM: val.getMinutes(), endH: val.getHours(), endM: val.getMinutes() };
  }
  if (typeof val === 'number') {
    var totalMin = Math.round((val % 1) * 1440);
    var h = Math.floor(totalMin / 60), mi = totalMin % 60;
    return { single: true, startH: h, startM: mi, endH: h, endM: mi };
  }
  var s = String(val).trim();
  var m = s.match(/(\d{1,2})[.:](\d{2})\s*[-\u2010-\u2015]\s*(\d{1,2})[.:](\d{2})/);
  if (m) {
    return { single: false, startH: parseInt(m[1], 10), startM: parseInt(m[2], 10), endH: parseInt(m[3], 10), endM: parseInt(m[4], 10) };
  }
  var m2 = s.match(/^(\d{1,2})[.:](\d{2})$/);
  if (m2) {
    var hh = parseInt(m2[1], 10), mm = parseInt(m2[2], 10);
    return { single: true, startH: hh, startM: mm, endH: hh, endM: mm };
  }
  return null;
}

function formatWaktuRange_(val) {
  var p = parseTimeRange_(val);
  if (!p) return norm_(val);
  function f(h, m) { return (h < 10 ? '0' + h : h) + '.' + (m < 10 ? '0' + m : m); }
  if (p.single) return f(p.startH, p.startM) + ' WIB';
  return f(p.startH, p.startM) + ' - ' + f(p.endH, p.endM) + ' WIB';
}

// ========== Spreadsheet ==========
function ss_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    if (!CONFIG.SPREADSHEET_ID) throw new Error('Script standalone: isi CONFIG.SPREADSHEET_ID.');
    ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  }
  return ss;
}
function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" tidak ditemukan.');
  return sh;
}
function readTable_(name) {
  var sh = sheet_(name);
  var values = sh.getDataRange().getValues();
  if (!values.length) return { headers: [], rows: [] };
  var headers = values[0].map(function (h) { return norm_(h); });
  var rows = values.slice(1).filter(function (r) { return r.join('').trim() !== ''; });
  return { headers: headers, rows: rows };
}

// ========== doGet / doPost ==========
// doGet: halaman lama (cadangan) tetap disajikan; ?api=ping untuk cek API.
function doGet(e) {
  if (e && e.parameter && e.parameter.api === 'ping') {
    return jsonOut_({ ok: true, name: 'LJO API', time: Date.now() });
  }
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('LJO - Lembar Jawaban Online')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

var API_ACTIONS_ = {
  getInfo: function (a) { return getInfo(); },
  getKelasInfo: function (a) { return getKelasInfo(); },
  getTingkat: function (a) { return getTingkat(); },
  getKelas: function (a) { return getKelas(a[0]); },
  getSiswa: function (a) { return getSiswa(a[0], a[1]); },
  searchSiswa: function (a) { return searchSiswa(a[0], a[1], a[2]); },
  getDetailLengkap: function (a) { return getDetailLengkap(a[0]); },
  mulaiUjian: function (a) { return mulaiUjian(a[0], a[1], a[2]); },
  saveProgress: function (a) { return saveProgress(a[0], a[1], a[2], a[3]); },
  submitUjian: function (a) { return submitUjian(a[0], a[1], a[2], a[3]); },
  getRekapPublik: function (a) { return getRekapPublik(); }
};

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Body JSON dikirim sebagai text/plain (tanpa preflight CORS): {"action":"...","args":[...]}
function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var fn = API_ACTIONS_.hasOwnProperty(body.action) ? API_ACTIONS_[body.action] : null;
    if (!fn) return jsonOut_({ ok: false, message: 'Aksi tidak dikenal: ' + body.action });
    var args = Array.isArray(body.args) ? body.args : [];
    return jsonOut_({ ok: true, data: fn(args) });
  } catch (err) {
    return jsonOut_({ ok: false, message: (err && err.message) || String(err) });
  }
}

// ========== INFO ==========
// Sheet INFO berbentuk tabel: baris 1 = header (Key | Value | Satuan), lalu satu baris per pengaturan.
// Nilai dicari lewat LABEL di kolom A (bukan nomor baris), jadi urutan baris boleh berubah.
function infoKey_(s) {
  return norm_(s).toLowerCase().replace(/:+$/, '').trim();
}
function readInfoMap_(sh) {
  var last = Math.max(sh.getLastRow(), 1);
  var vals = sh.getRange(1, 1, last, 3).getValues();
  var map = {};
  for (var i = 0; i < vals.length; i++) {
    var k = infoKey_(vals[i][0]);
    if (!k || map.hasOwnProperty(k)) continue;
    map[k] = { value: vals[i][1], unit: vals[i][2] };
  }
  return map;
}
function infoFind_(map, re) {
  for (var k in map) {
    if (map.hasOwnProperty(k) && re.test(k)) return map[k];
  }
  return null;
}
function isOffValue_(v) {
  var s = norm_(v).toLowerCase();
  return s === 'tidak' || s === 'false' || s === '0' || s === 'no' || s === 'nonaktif' || s === 'mati' || s === 'off';
}
// Label tidak ada -> dianggap aktif (kompatibel dengan sheet lama).
function infoToggle_(entry) { return entry ? !isOffValue_(entry.value) : true; }
function stripQuotes_(s) {
  var t = String(s).trim();
  while (t.length && t.charAt(0) === '"') t = t.slice(1);
  while (t.length && t.charAt(t.length - 1) === '"') t = t.slice(0, -1);
  return t.trim();
}
function cleanPetunjukLine_(s) {
  var t = String(s).trim();
  while (t.length && "-*' ".indexOf(t.charAt(0)) >= 0) t = t.slice(1);
  return t.trim();
}

function getKelasInfo() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('LJO_KELAS_INFO_V2');
  if (cached) {
    return JSON.parse(cached);
  }
  try {
    var sh = ss_().getSheetByName(CONFIG.SHEET.INFO);
    if (!sh) return { kelasList: [] };
    var e = infoFind_(readInfoMap_(sh), /^daftar kelas/);
    var val = e ? e.value : '';
    if (!val) return { kelasList: [] };
    var list = String(val).split('|').map(function(s) { return s.trim(); }).filter(function(s) { return s !== ''; });
    var result = { kelasList: list };
    cache.put('LJO_KELAS_INFO_V2', JSON.stringify(result), 1800); // 30 menit
    return result;
  } catch (e) {
    return { kelasList: [], error: e.message };
  }
}

function getInfo() {
  var cache = CacheService.getScriptCache();
  var cached = cache.get('LJO_INFO_V2');
  if (cached) {
    return JSON.parse(cached);
  }
  var d = CONFIG.DEFAULTS;
  var out = {
    title: d.title, subtitle: d.subtitle, sekolah: d.sekolah, kegiatan: d.kegiatan,
    petunjuk: d.petunjuk.slice(),
    toleranceMinutes: CONFIG.TOLERANCE_MINUTES,
    toleranceLabel: 'Menit',
    toleranceDisplay: CONFIG.TOLERANCE_MINUTES + ' Menit',
    aplikasiAktif: true,
    frontendDocs: true,
    frontendGas: true,
    cekRekapKirim: true,
    cekRekapNilai: true,
    pinSiswa: true
  };
  try {
    var sh = ss_().getSheetByName(CONFIG.SHEET.INFO);
    if (!sh) {
      cache.put('LJO_INFO_V2', JSON.stringify(out), 60);
      return out;
    }
    var m = readInfoMap_(sh);
    var e = infoFind_(m, /^nama app/);
    if (e) {
      var nm = stripQuotes_(norm_(e.value));
      if (nm) {
        var sp = nm.indexOf(' - ');
        if (sp > 0) {
          out.title = nm.slice(0, sp).trim() || d.title;
          out.subtitle = nm.slice(sp + 3).trim() || d.subtitle;
        } else {
          out.title = nm;
        }
      }
    }
    e = infoFind_(m, /^nama sekolah/);
    if (e && norm_(e.value)) out.sekolah = norm_(e.value);
    e = infoFind_(m, /^kegiatan/);
    if (e && norm_(e.value)) out.kegiatan = norm_(e.value);
    e = infoFind_(m, /^toleransi/);
    if (e) {
      var b5 = Number(e.value);
      var c5 = norm_(e.unit);
      if (b5 && b5 > 0) {
        var unit = c5.toLowerCase();
        var mult = 1;
        if (unit.indexOf('jam') === 0) mult = 60;
        else if (unit.indexOf('hari') === 0) mult = 1440;
        out.toleranceMinutes = Math.round(b5 * mult);
        out.toleranceLabel = c5 || 'Menit';
        out.toleranceDisplay = b5 + ' ' + (c5 || 'Menit');
      }
    }
    out.aplikasiAktif = infoToggle_(infoFind_(m, /^aplikasi aktif/));
    out.frontendDocs = infoToggle_(infoFind_(m, /(fronted|frontend).*docs/));
    out.frontendGas = infoToggle_(infoFind_(m, /(fronted|frontend).*gas/));
    out.cekRekapKirim = infoToggle_(infoFind_(m, /^cek rekap kirim/));
    out.cekRekapNilai = infoToggle_(infoFind_(m, /^cek rekap nilai/));
    out.pinSiswa = infoToggle_(infoFind_(m, /^pin/));
    // Petunjuk: satu sel, tiap baris dipisah Ctrl+Enter (newline).
    e = infoFind_(m, /^petunjuk/);
    if (e) {
      var lines = stripQuotes_(e.value).split(String.fromCharCode(10)).map(cleanPetunjukLine_).filter(function (x) { return x !== ''; });
      if (lines.length) out.petunjuk = lines;
    }
  } catch (err) { /* fallback */ }
  cache.put('LJO_INFO_V2', JSON.stringify(out), 60); // 1 menit agar perubahan sheet cepat terbaca
  return out;
}

function getToleranceMs_() {
  try {
    var info = getInfo();
    var m = info.toleranceMinutes || CONFIG.TOLERANCE_MINUTES;
    return m * 60000;
  } catch (e) {
    return CONFIG.TOLERANCE_MINUTES * 60000;
  }
}

// ========== DATA-PESERTA ==========
function pesertaCtx_() {
  var t = readTable_(CONFIG.SHEET.PESERTA);
  var H = t.headers;
  var idx = {
    nipd: findCol_(H, ['NIPD']),
    nama: findCol_(H, ['NAMA', 'Nama']),
    kls: findCol_(H, ['KLS', 'KELAS', 'Kelas']),
    email: findCol_(H, ['EMAIL_BELAJAR', 'EMAIL BELAJAR', 'EMAIL']),
    nisn: findCol_(H, ['NISN']),
    lp: findCol_(H, ['L/P', 'LP']),
    ttl: findCol_(H, ['TTL']),
    ruang: findCol_(H, ['RUANG']),
    nopes: findCol_(H, ['NO-PESERTA', 'NO PESERTA', 'NO_PESERTA', 'NO.PESERTA']),
    agama: findCol_(H, ['AGAMA']),
    lahir: findCol_(H, ['LAHIR', 'Lahir', 'TGL LAHIR', 'TGL_LAHIR'])
  };
  var miss = [];
  if (idx.nama < 0) miss.push('NAMA');
  if (idx.kls < 0) miss.push('KLS');
  if (idx.nopes < 0) miss.push('NO-PESERTA');
  if (idx.email < 0) miss.push('EMAIL_BELAJAR');
  if (miss.length) throw new Error('Kolom DATA-PESERTA tidak ditemukan: ' + miss.join(', '));
  return { t: t, idx: idx };
}

function siswaFromRow_(r, idx) {
  return {
    nipd: idx.nipd >= 0 ? norm_(r[idx.nipd]) : '',
    nama: norm_(r[idx.nama]),
    kelas: norm_(r[idx.kls]),
    email: norm_(r[idx.email]),
    nisn: idx.nisn >= 0 ? norm_(r[idx.nisn]) : '',
    lp: idx.lp >= 0 ? norm_(r[idx.lp]) : '',
    ttl: idx.ttl >= 0 ? norm_(r[idx.ttl]) : '',
    ruang: idx.ruang >= 0 ? norm_(r[idx.ruang]) : '',
    noPeserta: norm_(r[idx.nopes]),
    agama: idx.agama >= 0 ? norm_(r[idx.agama]) : ''
  };
}

function getTingkat() {
  var ctx = pesertaCtx_();
  var seen = {};
  ctx.t.rows.forEach(function (r) {
    var t = tingkatOf_(r[ctx.idx.kls]);
    if (t) seen[t] = true;
  });
  return Object.keys(seen).sort(naturalSort_);
}

function getKelas(tingkat) {
  var ctx = pesertaCtx_();
  var f = String(tingkat == null ? '' : tingkat).trim().toUpperCase();
  var seen = {};
  ctx.t.rows.forEach(function (r) {
    var k = norm_(r[ctx.idx.kls]);
    if (!k) return;
    if (f && tingkatOf_(k) !== f) return;
    seen[k] = true;
  });
  return Object.keys(seen).sort(naturalSort_);
}

function getSiswa(kelas, tingkat) {
  var ctx = pesertaCtx_();
  var fk = norm_(kelas), ft = String(tingkat || '').trim().toUpperCase();
  var out = [];
  ctx.t.rows.forEach(function (r) {
    var k = norm_(r[ctx.idx.kls]);
    if (fk && k !== fk) return;
    if (ft && tingkatOf_(k) !== ft) return;
    out.push(siswaFromRow_(r, ctx.idx));
  });
  out.sort(function (a, b) { return a.nama.localeCompare(b.nama, 'id'); });
  return out;
}

function searchSiswa(q, tingkat, kelas) {
  var query = String(q == null ? '' : q).trim().toLowerCase();
  if (!query) return [];
  var ctx = pesertaCtx_();
  var fk = norm_(kelas), ft = String(tingkat || '').trim().toUpperCase();
  var out = [];
  for (var i = 0; i < ctx.t.rows.length && out.length < CONFIG.SEARCH_LIMIT; i++) {
    var r = ctx.t.rows[i];
    var k = norm_(r[ctx.idx.kls]);
    if (fk && k !== fk) continue;
    if (ft && tingkatOf_(k) !== ft) continue;
    var nama = norm_(r[ctx.idx.nama]);
    if (nama.toLowerCase().indexOf(query) < 0) continue;
    out.push(siswaFromRow_(r, ctx.idx));
  }
  return out;
}

function getSiswaByNopes_(nopes) {
  var ctx = pesertaCtx_();
  var target = norm_(nopes);
  for (var i = 0; i < ctx.t.rows.length; i++) {
    if (norm_(ctx.t.rows[i][ctx.idx.nopes]) === target) return siswaFromRow_(ctx.t.rows[i], ctx.idx);
  }
  return null;
}

// ========== JADWAL ==========
function getJadwal() {
  var t = readTable_(CONFIG.SHEET.JADWAL);
  var H = t.headers;
  var iNo = findCol_(H, ['NO']);
  var iHT = findCol_(H, ['HARI, TANGGAL', 'HARI TANGGAL', 'HARI,TANGGAL']);
  var iWaktu = findCol_(H, ['WAKTU']);
  var iJamKe = findCol_(H, ['JAM KE', 'JAMKE']);
  var iMapel = findCol_(H, ['MATA PELAJARAN', 'MAPEL']);
  var iJml = findCol_(H, ['JUMLAH SOAL']);
  var iPer = findCol_(H, ['PERHALAMAN', 'PER HALAMAN']);
  var iKode = findCol_(H, ['KODE MAPEL', 'KODE']);
  var miss = [];
  if (iHT < 0) miss.push('HARI, TANGGAL');
  if (iWaktu < 0) miss.push('WAKTU');
  if (iMapel < 0) miss.push('MATA PELAJARAN');
  if (iJml < 0) miss.push('JUMLAH SOAL');
  if (iPer < 0) miss.push('PERHALAMAN');
  if (miss.length) throw new Error('Kolom JADWAL tidak ditemukan: ' + miss.join(', '));
  var out = [];
  t.rows.forEach(function (r, i) {
    var mapel = norm_(r[iMapel]);
    if (!mapel) return;
    var jml = parseInt(r[iJml], 10) || 0;
    var per = parseInt(r[iPer], 10) || 10;
    var rawHT = r[iHT], rawW = r[iWaktu];
    var dBase = toDate_(rawHT);
    var tr = parseTimeRange_(rawW);
    var windowStart = null, windowEnd = null;
    if (dBase && tr) {
      windowStart = new Date(dBase.getFullYear(), dBase.getMonth(), dBase.getDate(), tr.startH, tr.startM, 0).getTime();
      windowEnd = new Date(dBase.getFullYear(), dBase.getMonth(), dBase.getDate(), tr.endH, tr.endM, 0).getTime();
    }
    out.push({
      index: i,
      no: iNo >= 0 ? norm_(r[iNo]) : String(i + 1),
      hariTanggal: formatTanggalIndo_(rawHT),
      waktu: formatWaktuRange_(rawW),
      jamKe: iJamKe >= 0 ? norm_(r[iJamKe]) : '',
      kodeMapel: iKode >= 0 ? norm_(r[iKode]).toUpperCase() : '',
      mapel: mapel, jumlahSoal: jml, perHalaman: per,
      windowStart: windowStart,
      windowEnd: windowEnd
    });
  });
  return out;
}

// ========== KUNCI ==========
/**
 * Baca sheet KUNCI. Header: NO, KODE MAPEL, TINGKAT, MATA PELAJARAN, KUNCI.
 * KUNCI disimpan sebagai string pipe-delimited, contoh: "C|B|B|A|...".
 * Baris dengan kunci tidak valid (multi-jawaban seperti A+B+C) di-skip.
 */
function getKunciMap_() {
  var out = {};
  try {
    var t = readTable_(CONFIG.SHEET.KUNCI);
    var H = t.headers;
    var iKode = findCol_(H, ['KODE MAPEL', 'KODE']);
    var iTingkat = findCol_(H, ['TINGKAT']);
    var iKunci = findCol_(H, ['KUNCI', 'KUNCI JAWABAN']);
    var iMapel = findCol_(H, ['MATA PELAJARAN', 'MAPEL']);
    if (iKode < 0 || iTingkat < 0 || iKunci < 0) return out;
    t.rows.forEach(function (r) {
      var kode = norm_(r[iKode]).toUpperCase();
      var tk = norm_(r[iTingkat]);
      var raw = r[iKunci];
      if (!kode || !tk) return;
      var arr = parseKunci_(raw);
      if (!arr) return; // multi-jawaban / tidak valid -> skip
      var key = kode + '|' + tk;
      out[key] = { kode: kode, tingkat: tk, mapel: iMapel >= 0 ? norm_(r[iMapel]) : '', kunci: arr };
    });
  } catch (e) { /* sheet KUNCI opsional */ }
  return out;
}

/** Parse string kunci pipe-delimited menjadi array. Null jika ada item multi-jawaban. */
function parseKunci_(raw) {
  if (raw == null || raw === '') return null;
  var s = String(raw).trim();
  if (!s) return null;
  var parts = s.split(/\s*[|]\s*/);
  var out = [];
  for (var i = 0; i < parts.length; i++) {
    var v = parts[i].toUpperCase().replace(/[^ABCD]/g, '');
    if (v.length !== 1) return null; // kosong atau multi (A+B dst) -> skip
    out.push(v);
  }
  return out.length ? out : null;
}

// ========== REKAP ==========
function rekapSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName(CONFIG.SHEET.REKAP);
  if (sh && sh.getLastRow() > 0) return sh;
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    sh = ss.getSheetByName(CONFIG.SHEET.REKAP);
    if (!sh) sh = ss.insertSheet(CONFIG.SHEET.REKAP);
    if (sh.getLastRow() === 0) sh.appendRow(REKAP_HEADERS);
    return sh;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
function getSubmittedMapels_(nopes) {
  var out = {};
  var cache = null;
  var cacheKey = 'LJO_SUBMITTED_' + nopes;
  try {
    cache = CacheService.getScriptCache();
    var hit = cache.get(cacheKey);
    if (hit) return JSON.parse(hit);
  } catch (e) { cache = null; }
  try {
    var sh = rekapSheet_();
    var v = sh.getDataRange().getValues();
    for (var i = 1; i < v.length; i++) {
      if (norm_(v[i][4]) === nopes) out[norm_(v[i][7])] = true;
    }
  } catch (e) {}
  try {
    if (cache) cache.put(cacheKey, JSON.stringify(out), 60);
  } catch (e) {}
  return out;
}

function getRekapData_(nopes) {
  var out = {};
  var cache = null;
  var cacheKey = 'LJO_REKAP_' + nopes;
  try {
    cache = CacheService.getScriptCache();
    var hit = cache.get(cacheKey);
    if (hit) return JSON.parse(hit);
  } catch (e) { cache = null; }
  try {
    var sh = rekapSheet_();
    var v = sh.getDataRange().getValues();
    // Headers: 'Timestamp', 'Email Address', 'Score', 'Nama Lengkap', 'Nomor Peserta', 'Kelas', 'Email_Belajar', 'Mata Pelajaran', 'Mulai', 'Jawaban', 'HP yg digunakan', 'Selesai'
    var idxMapel = 7;
    var idxScore = 2;
    var idxNopes = 4;
    for (var i = 1; i < v.length; i++) {
      if (norm_(v[i][idxNopes]) === nopes) {
        var mp = norm_(v[i][idxMapel]);
        var sc = v[i][idxScore];
        out[mp] = { submitted: true, score: (sc === '' || sc == null || isNaN(Number(sc))) ? null : Number(sc) };
      }
    }
  } catch (e) {}
  try {
    if (cache) cache.put(cacheKey, JSON.stringify(out), 60);
  } catch (e) {}
  return out;
}

function clearSubmittedCache_(nopes) {
  try { 
    var cache = CacheService.getScriptCache();
    cache.remove('LJO_SUBMITTED_' + nopes);
    cache.remove('LJO_REKAP_' + nopes);
  } catch (e) {}
}

// ========== REKAP PUBLIK (halaman REKAP PSAS) ==========
/**
 * Mengembalikan data rekap dari sheet REKAP untuk halaman REKAP PSAS.
 * - rows: dipakai hanya di server untuk menghitung pivot; TIDAK dikirim ke klien (endpoint publik tanpa login, tidak boleh membocorkan nama/nopes/score/jawaban/HP).
 * - classes: daftar kelas unik (dari DATA-PESERTA)
 * - mapels: daftar mapel unik (dari REKAP)
 * - done: peta "kelas|mapel" -> jumlah submit (untuk pivot)
 * - classTotals: peta kelas -> jumlah siswa (dari DATA-PESERTA)
 * - grades: daftar tingkat unik (7, 8, 9)
 * - perGrade: per-tingkat { tingkat, classes, mapels, totalSiswa }
 * - totalSiswa, totalSubmit
 */
function getRekapPublik() {
  var ss = ss_(), C = CONFIG.SHEET;
  var rows = [];
  var rekapSh = ss.getSheetByName(C.REKAP);
  if (rekapSh && rekapSh.getLastRow() > 1) {
    var v = rekapSh.getDataRange().getValues();
    var hdr = v[0].map(norm_);
    var idx = {};
    hdr.forEach(function (h, i) {
      idx[String(h).toUpperCase().replace(/[^A-Z0-9_]/g, '')] = i;
    });
    var iTs = idx['TIMESTAMP'];
    var iSc = idx['SCORE'];
    var iNm = idx['NAMALENGKAP'];
    var iNp = idx['NOMORPESERTA'];
    var iKl = idx['KELAS'];
    var iMp = idx['MATAPELAJARAN'];
    var iMu = idx['MULAI'];
    var iSs = idx['SELESAI'];
    for (var i = 1; i < v.length; i++) {
      var r = v[i];
      if (!r.join('').trim()) continue;
      rows.push({
        timestamp: fmtRekapCell_(r[iTs]),
        score: fmtRekapCell_(r[iSc]),
        nama: fmtRekapCell_(r[iNm]),
        nopes: fmtRekapCell_(r[iNp]),
        kelas: fmtRekapCell_(r[iKl]),
        mapel: fmtRekapCell_(r[iMp]),
        mulai: fmtRekapCell_(r[iMu]),
        selesai: fmtRekapCell_(r[iSs])
      });
    }
  }

  // DATA-PESERTA: total siswa per kelas + grup per tingkat
  var ctx = pesertaCtx_();
  var classTotals = {};
  var gradeClasses = {};
  ctx.t.rows.forEach(function (r) {
    var k = norm_(r[ctx.idx.kls]);
    if (!k) return;
    classTotals[k] = (classTotals[k] || 0) + 1;
    var t = tingkatOf_(k);
    if (!gradeClasses[t]) gradeClasses[t] = {};
    gradeClasses[t][k] = true;
  });
  var classes = Object.keys(classTotals).sort(naturalSort_);
  var grades = Object.keys(gradeClasses).sort(naturalSort_);

  // Mapel: urutan JADWAL (agar mapel yang belum dikerjakan tetap tampil); tambahan dari REKAP bila tidak ada di JADWAL
  var mapels = [];
  var mapelSeen = {};
  try {
    getJadwal().forEach(function (j) { if (j.mapel && !mapelSeen[j.mapel]) { mapelSeen[j.mapel] = true; mapels.push(j.mapel); } });
  } catch (e) { /* JADWAL opsional untuk halaman ini */ }
  rows.forEach(function (r) { if (r.mapel && !mapelSeen[r.mapel]) { mapelSeen[r.mapel] = true; mapels.push(r.mapel); } });

  // Pivot done: "kelas|mapel" -> jumlah
  var done = {};
  rows.forEach(function (r) {
    if (!r.kelas || !r.mapel) return;
    var key = r.kelas + '|' + r.mapel;
    done[key] = (done[key] || 0) + 1;
  });

  // Nilai: "nopes|mapel" -> score numerik (baris REKAP terakhir yang punya score menang). Nopes hanya dipakai di server.
  var scoreMap = {};
  rows.forEach(function (r) {
    var np = String(r.nopes == null ? '' : r.nopes).replace(/\D/g, '');
    if (!np || !r.mapel) return;
    var sc = r.score;
    if (typeof sc === 'string') sc = sc.replace(',', '.');
    if (sc === '' || sc == null || isNaN(Number(sc))) return;
    scoreMap[np + '|' + String(r.mapel).toLowerCase()] = Number(sc);
  });
  var studentsByGrade = {};
  ctx.t.rows.forEach(function (r) {
    var k = norm_(r[ctx.idx.kls]);
    var nm = norm_(r[ctx.idx.nama]);
    if (!k || !nm) return;
    var np = String(r[ctx.idx.nopes] == null ? '' : r[ctx.idx.nopes]).replace(/\D/g, '');
    var nilai = mapels.map(function (m) {
      var s = scoreMap[np + '|' + String(m).toLowerCase()];
      return s == null ? null : s;
    });
    var t = tingkatOf_(k);
    if (!studentsByGrade[t]) studentsByGrade[t] = [];
    studentsByGrade[t].push({ nama: nm, kelas: k, nilai: nilai });
  });

  // Per-grade: kelas + mapel + siswa (nilai searah dengan urutan mapels)
  var perGrade = {};
  grades.forEach(function (t) {
    var gClasses = Object.keys(gradeClasses[t]).sort(naturalSort_);
    var gMapels = mapels.slice();
    var gTotalSiswa = 0;
    gClasses.forEach(function (k) { gTotalSiswa += (classTotals[k] || 0); });
    var gSiswa = (studentsByGrade[t] || []).sort(function (a, b) {
      return naturalSort_(a.kelas, b.kelas) || String(a.nama).localeCompare(String(b.nama), 'id');
    });
    perGrade[t] = {
      tingkat: t,
      classes: gClasses,
      mapels: gMapels,
      totalSiswa: gTotalSiswa,
      siswa: gSiswa
    };
  });

  // Flag INFO: Cek Rekap Kirim / Cek Rekap Nilai. Saat Off, data tidak dikirim ke browser.
  var inf = getInfo();
  var kirimOn = inf.cekRekapKirim !== false;
  var nilaiOn = inf.cekRekapNilai !== false;
  if (!kirimOn) done = {};
  if (!nilaiOn) {
    grades.forEach(function (t) { perGrade[t].siswa = []; });
  }

  return {
    classes: classes,
    mapels: mapels,
    done: done,
    classTotals: classTotals,
    grades: grades,
    perGrade: perGrade,
    totalSiswa: ctx.t.rows.length,
    totalSubmit: kirimOn ? rows.length : 0,
    cekRekapKirim: kirimOn,
    cekRekapNilai: nilaiOn
  };
}

/** Format cell REKAP: Date -> "yyyy-MM-dd HH:mm:ss"; number -> number; lain -> string trim. */
function fmtRekapCell_(v) {
  if (v == null) return '';
  if (v instanceof Date) return fmtDT_(v);
  if (typeof v === 'number') return v;
  return String(v).trim();
}

// ========== Progress (resume) ==========
function progressKey_(nopes) { return 'LJO_PROGRESS_' + nopes; }
function getProgress_(nopes) {
  try {
    var v = PropertiesService.getScriptProperties().getProperty(progressKey_(nopes));
    return v ? JSON.parse(v) : {};
  } catch (e) { return {}; }
}
function setProgress_(nopes, prog) {
  try { PropertiesService.getScriptProperties().setProperty(progressKey_(nopes), JSON.stringify(prog)); } catch (e) {}
}
function clearProgressMapel_(nopes, mapel) {
  var p = getProgress_(nopes);
  if (p[mapel]) delete p[mapel];
  if (Object.keys(p).length) setProgress_(nopes, p);
  else try { PropertiesService.getScriptProperties().deleteProperty(progressKey_(nopes)); } catch (e) {}
}

function normalizeAnswers_(arr, n) {
  var out = [];
  for (var i = 0; i < n; i++) {
    var v = arr && arr[i] ? String(arr[i]).toUpperCase() : '';
    out.push(CONFIG.OPTIONS.indexOf(v) >= 0 ? v : '');
  }
  return out;
}

// ========== Detail ==========
function getDetailLengkap(nopes) {
  var siswa = getSiswaByNopes_(nopes);
  if (!siswa) throw new Error('Siswa dengan No Peserta ' + nopes + ' tidak ditemukan.');
  var info = getInfo();
  // Guard mode perbaikan: profil/jadwal siswa tidak dibuka saat aplikasi nonaktif (termasuk lewat link langsung).
  if (info.aplikasiAktif === false) {
    return { error: 'maintenance', message: 'Aplikasi LJO ini sedang dalam perbaikan/ silahkan buka lagi nanti atau buka link arternatif lain' };
  }
  var tolMin = info.toleranceMinutes || CONFIG.TOLERANCE_MINUTES;
  var jadwal = getJadwal();
  var rekapData = getRekapData_(nopes);
  var prog = getProgress_(nopes);
  var now = Date.now();
  var tol = tolMin * 60000;
  var mapel = jadwal.map(function (j) {
    var rekap = rekapData[j.mapel] || {};
    var sub = rekap.submitted === true;
    var p = prog[j.mapel];
    var inProg = !!(p && p.mulai);
    var within = !!(j.windowStart && j.windowEnd) && now >= j.windowStart && now <= (j.windowEnd + tol);
    var canStart = !sub && (within || inProg);
    var reason = '';
    if (sub) reason = 'submitted';
    else if (!canStart) reason = 'window';
    return {
      index: j.index, no: j.no, hariTanggal: j.hariTanggal, waktu: j.waktu, jamKe: j.jamKe,
      mapel: j.mapel, jumlahSoal: j.jumlahSoal, perHalaman: j.perHalaman,
      windowStart: j.windowStart, windowEnd: j.windowEnd,
      withinWindow: within, submitted: sub, inProgress: inProg, canStart: canStart, reason: reason,
      score: sub ? rekap.score : null
    };
  });
  return {
    siswa: siswa, mapel: mapel, serverTime: now,
    toleranceMinutes: tolMin,
    toleranceLabel: info.toleranceLabel,
    toleranceDisplay: info.toleranceDisplay
  };
}

// ========== PIN siswa ==========
// PIN = tanggal lahir kolom LAHIR (DATA-PESERTA) format DDMMYYYY. Diperiksa di server; LAHIR tidak pernah dikirim ke browser.
function pinFromLahir_(v) {
  if (v == null || v === '') return '';
  if (typeof v === 'number' && v >= 1000000) {
    var ds = String(Math.round(v));
    while (ds.length < 8) ds = '0' + ds;
    return ds.length === 8 ? ds : '';
  }
  if (typeof v === 'string') {
    var t = v.trim();
    var iso = t.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);
    if (iso) return pad2_(parseInt(iso[3], 10)) + pad2_(parseInt(iso[2], 10)) + iso[1];
    var digits = t.replace(/\D/g, '');
    if (/^\d{8}$/.test(t)) return t;
    if (digits.length === 8 && !/[-\/.]/.test(t)) return digits;
  }
  var d = toDate_(v);
  if (!d) return '';
  return pad2_(d.getDate()) + pad2_(d.getMonth() + 1) + d.getFullYear();
}

var PIN_MAX_SALAH_ = 5;
var PIN_KUNCI_DETIK_ = 300;

// Mengembalikan null bila PIN benar (atau fitur PIN Off); selain itu objek error.
function cekPin_(nopes, pin) {
  if (getInfo().pinSiswa === false) return null;
  var cache = CacheService.getScriptCache();
  var lockKey = 'LJO_PINFAIL_' + norm_(nopes);
  var fails = Number(cache.get(lockKey) || 0);
  if (fails >= PIN_MAX_SALAH_) {
    return { error: 'pinlock', message: 'PIN salah terlalu sering. Coba lagi dalam 5 menit.' };
  }
  var ctx = pesertaCtx_();
  if (ctx.idx.lahir < 0) {
    return { error: 'pinmissing', message: 'Kolom LAHIR belum ada di DATA-PESERTA. Hubungi pengawas.' };
  }
  var target = norm_(nopes), expected = '', found = false;
  for (var i = 0; i < ctx.t.rows.length; i++) {
    if (norm_(ctx.t.rows[i][ctx.idx.nopes]) === target) {
      expected = pinFromLahir_(ctx.t.rows[i][ctx.idx.lahir]);
      found = true;
      break;
    }
  }
  if (!found) return { error: 'notfound', message: 'Siswa tidak ditemukan.' };
  if (!expected) {
    return { error: 'pinmissing', message: 'Tanggal lahir Anda belum terisi di data. Hubungi pengawas.' };
  }
  var given = String(pin == null ? '' : pin).replace(/\D/g, '');
  if (given !== expected) {
    cache.put(lockKey, String(fails + 1), PIN_KUNCI_DETIK_);
    return { error: 'pin', message: 'PIN salah. PIN adalah tanggal lahir Anda format DDMMYYYY.' };
  }
  cache.remove(lockKey);
  return null;
}

// ========== Ujian ==========
function mulaiUjian(nopes, mapelIndex, pin) {
  var siswa = getSiswaByNopes_(nopes);
  if (!siswa) return { error: 'notfound', message: 'Siswa tidak ditemukan.' };
  var jadwal = getJadwal();
  var j = null;
  for (var i = 0; i < jadwal.length; i++) if (jadwal[i].index === mapelIndex) { j = jadwal[i]; break; }
  if (!j) return { error: 'notfound', message: 'Jadwal tidak ditemukan.' };

  // PIN siswa (tanggal lahir DDMMYYYY): berlaku untuk Kerjakan dan Lanjutkan.
  var pinErr = cekPin_(nopes, pin);
  if (pinErr) return pinErr;

  var submitted = getSubmittedMapels_(nopes);
  if (submitted[j.mapel]) {
    return { error: 'submitted', message: 'Anda sudah mengerjakan Mapel ini.', mapel: j.mapel };
  }

  var prog = getProgress_(nopes);
  var entry = prog[j.mapel];
  var now = Date.now();
  var tol = getToleranceMs_();

  if (entry && entry.mulai) {
    var ans = normalizeAnswers_(entry.answers, j.jumlahSoal);
    return {
      siswa: siswa, jadwal: j, mulai: entry.mulai,
      answers: ans, hp: entry.hp || '', resumed: true, serverTime: now
    };
  }

  // Guard mode perbaikan: tolak mulai baru saat aplikasi nonaktif (resume tetap diizinkan di atas).
  if (getInfo().aplikasiAktif === false) {
    return { error: 'maintenance', message: 'Aplikasi LJO ini sedang dalam perbaikan/ silahkan buka lagi nanti atau buka link arternatif lain' };
  }

  if (!j.windowStart || !j.windowEnd) {
    return { error: 'window', message: 'Jadwal mapel belum memiliki waktu yang valid.' };
  }
  var limit = j.windowEnd + tol;
  if (now < j.windowStart || now > limit) {
    return {
      error: 'window',
      message: 'Mapel di Luar Jadwal.',
      mapel: j.mapel,
      hariTanggal: j.hariTanggal,
      waktu: j.waktu,
      windowStart: j.windowStart,
      windowEnd: j.windowEnd,
      limit: limit,
      now: now
    };
  }

  prog[j.mapel] = { mulai: now, answers: normalizeAnswers_([], j.jumlahSoal), hp: '' };
  setProgress_(nopes, prog);
  return {
    siswa: siswa, jadwal: j, mulai: now,
    answers: prog[j.mapel].answers, hp: '', resumed: false, serverTime: now
  };
}

function saveProgress(nopes, mapelIndex, answers, hp) {
  var jadwal = getJadwal();
  var j = null;
  for (var i = 0; i < jadwal.length; i++) if (jadwal[i].index === mapelIndex) { j = jadwal[i]; break; }
  if (!j) return { ok: false };
  var prog = getProgress_(nopes);
  var entry = prog[j.mapel];
  if (!entry || !entry.mulai) return { ok: false };
  entry.answers = normalizeAnswers_(answers, j.jumlahSoal);
  entry.hp = CONFIG.HP_OPTIONS.indexOf(hp) >= 0 ? hp : '';
  prog[j.mapel] = entry;
  setProgress_(nopes, prog);
  return { ok: true };
}

function submitUjian(nopes, mapelIndex, answers, hp) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(60000);
  } catch (e) {
    return { error: 'busy', message: 'Server sibuk. Tunggu sebentar lalu klik Kirim lagi.' };
  }
  try {
    var siswa = getSiswaByNopes_(nopes);
    if (!siswa) return { error: 'notfound', message: 'Siswa tidak ditemukan.' };
    var jadwal = getJadwal();
    var j = null;
    for (var i = 0; i < jadwal.length; i++) if (jadwal[i].index === mapelIndex) { j = jadwal[i]; break; }
    if (!j) return { error: 'notfound', message: 'Jadwal tidak ditemukan.' };

    var ans = normalizeAnswers_(answers, j.jumlahSoal);
    var unanswered = [];
    ans.forEach(function (a, i) { if (!a) unanswered.push(i + 1); });
    if (unanswered.length) {
      return { error: 'incomplete', message: 'Masih ada soal belum dijawab.', unanswered: unanswered };
    }
    if (CONFIG.HP_OPTIONS.indexOf(hp) < 0) {
      return { error: 'hp', message: 'Pilih HP yang digunakan.' };
    }

    var submitted = getSubmittedMapels_(nopes);
    if (submitted[j.mapel]) {
      return { error: 'submitted', message: 'Anda sudah mengerjakan Mapel ini.' };
    }

    var prog = getProgress_(nopes);
    var entry = prog[j.mapel] || {};
    var mulai = entry.mulai ? new Date(entry.mulai) : new Date();
    var selesai = new Date();

    // --- LOGIKA PENILAIAN OTOMATIS ---
    var score = null;
    try {
      var kunciMap = getKunciMap_();
      var tingkat = tingkatOf_(siswa.kelas);
      var key = j.kodeMapel + '|' + tingkat;
      var kunciData = kunciMap[key];
      
      if (kunciData && kunciData.kunci) {
        var correctCount = 0;
        var totalSoal = Math.min(ans.length, kunciData.kunci.length);
        for (var i = 0; i < totalSoal; i++) {
          if (ans[i] === kunciData.kunci[i]) {
            correctCount++;
          }
        }
        score = Math.round((correctCount / kunciData.kunci.length) * 100);
      } else {
        Logger.log("Kunci tidak ditemukan untuk: " + key + ". Pastikan kolom KODE MAPEL di sheet JADWAL sesuai dan TINGKAT di sheet KUNCI cocok dengan kelas siswa.");
      }
    } catch (e) {
      Logger.log("Error calculating score: " + e.toString());
    }
    // ---------------------------------

    rekapSheet_().appendRow([
      fmtDT_(selesai),
      siswa.email,
      score,
      siswa.nama,
      siswa.noPeserta,
      siswa.kelas,
      siswa.email,
      j.mapel,
      fmtDT_(mulai),
      ans.join('|'),
      hp,
      fmtDT_(selesai)
    ]);

    clearProgressMapel_(nopes, j.mapel);
    clearSubmittedCache_(nopes);
    return { ok: true, selesai: fmtDT_(selesai), score: score };
  } catch (e) {
    return { error: 'server', message: e.message || String(e) };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

// ========== Test / Debug ==========
function testInfo() { Logger.log(getInfo()); }
function testJadwal() { Logger.log(getJadwal()); }
function testDetail() {
  var t = getTingkat(); var k = getKelas(t[0]); var s = getSiswa(k[0], t[0]);
  Logger.log(getDetailLengkap(s[0].noPeserta));
}
function debugJadwal() {
  var t = readTable_(CONFIG.SHEET.JADWAL);
  var H = t.headers;
  var iHT = findCol_(H, ['HARI, TANGGAL', 'HARI TANGGAL', 'HARI,TANGGAL']);
  var iWaktu = findCol_(H, ['WAKTU']);
  var iMapel = findCol_(H, ['MATA PELAJARAN', 'MAPEL']);
  var lines = ['Headers: ' + JSON.stringify(H)];
  t.rows.forEach(function (r, i) {
    function describe(v) {
      if (v instanceof Date) return 'Date(' + v.toISOString() + ')';
      return typeof v + '(' + String(v) + ')';
    }
    lines.push('Baris ' + (i + 2) +
      ' | Mapel=' + norm_(r[iMapel]) +
      ' | HT=' + describe(r[iHT]) +
      ' | WAKTU=' + describe(r[iWaktu]));
  });
  Logger.log(lines.join('\n'));
}
function debugInfo() {
  Logger.log(JSON.stringify(getInfo(), null, 2));
}
