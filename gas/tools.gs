/**
 * tools.gs - Alat bantu admin LJO (menu di Google Sheet).
 *
 * Fokus: membandingkan hasil pada halaman PUBLIK (SIM Sekolah) dengan sheet REKAP,
 * lalu mengimpor baris yang belum ada. Timestamp/Mulai/Jawaban/HP/Selesai dikosongkan;
 * Score, Nama, Nomor Peserta, Kelas, Mata Pelajaran, Email_Belajar diisi (email dari DATA-PESERTA).
 *
 * Menu: Tools LJO (muncul saat spreadsheet dibuka; butuh script TERIKAT ke spreadsheet).
 * Cukup `clasp push`; tidak perlu deploy web app.
 *
 * Sumber data publik:
 *   https://smpn2karawangbarat.github.io/app/#/publik/hasil?event=<EVENT_ID>
 *   -> RPC Supabase public_assessment_results({p_event_id})
 */
var PUB_CFG = {
  SUPABASE_URL: 'https://ivqytkymppcvhbnvexsj.supabase.co',
  SUPABASE_KEY: 'sb_publishable_jBmofihbMIrDK31cq6Eyiw_QXrElGlj',
  RPC: 'public_assessment_results',
  SHEET_PESERTA: 'DATA-PESERTA',
  SHEET_REKAP: 'REKAP',
  SHEET_JADWAL: 'JADWAL',
  REKAP_HEADERS: ['Timestamp', 'Email Address', 'Score', 'Nama Lengkap', 'Nomor Peserta', 'Kelas',
    'Email_Belajar', 'Mata Pelajaran', 'Mulai', 'Jawaban', 'HP yg digunakan', 'Selesai'],
  ISI_EMAIL_ADDRESS: true,   // Email Address disamakan dengan Email_Belajar (dari DATA-PESERTA)
  CACHE_SEC: 300,
  REPORT_LAPORAN: 'PUBLIK_LAPORAN',
  REPORT_BARU: 'PUBLIK_BARU',
  REPORT_SIAP_IMPOR: 'REKAP_SIAP_IMPOR',
  REPORT_BEDA_SKOR: 'Beda_Skor',
  REPORT_SIAP_BEDA: 'REKAP_SIAP_IMPOR_Beda_Skor',
  SKOR_ABAIKAN: 1,   // selisih <= ini dianggap pembulatan/kecil -> diabaikan
  SKOR_JAUH: 10      // selisih > ini = terlalu jauh -> dilaporkan di Beda_Skor, TIDAK ditimpa
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tools LJO')
    .addItem('1. Bandingkan Link Publik (simulasi)', 'toolsBandingPublik')
    .addItem('2. Impor Link Publik ke REKAP', 'toolsImporPublik')
    .addSeparator()
    .addItem('3. Download REKAP_SIAP_IMPOR (belum ada di sistem)', 'toolsDownloadSiapImpor')
    .addItem('4. Update Skor dari Sistem', 'toolsUpdateSkor')
    .addItem('5. Rapikan_Rekap (urut Mapel-Nama-Kelas)', 'toolsRapikanRekap')
    .addItem('6. Rekap_SIAP_IMPOR_Beda_Skor (ambil skor terbesar)', 'toolsSiapImporBedaSkor')
    .addSeparator()
    .addItem('Hapus sheet laporan publik', 'toolsHapusLaporanPublik')
    .addToUi();
}

function toolsBandingPublik() { P_jalankan_(false); }
function toolsImporPublik() { P_jalankan_(true); }

function toolsHapusLaporanPublik() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var names = [PUB_CFG.REPORT_LAPORAN, PUB_CFG.REPORT_BARU];
  var ada = names.filter(function (n) { return ss.getSheetByName(n); });
  if (!ada.length) { ui.alert('Tidak ada sheet laporan publik.'); return; }
  var r = ui.alert('Hapus sheet laporan', 'Hapus sheet: ' + ada.join(', ') + '?\nSheet REKAP tidak diubah.', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  ada.forEach(function (n) { ss.deleteSheet(ss.getSheetByName(n)); });
  ui.alert('Sheet laporan publik dihapus.');
}

// ================= util =================
function P_s_(v) { return v == null ? '' : String(v).trim(); }
function P_digits_(v) { return P_s_(v).replace(/\D/g, ''); }
function P_txt_(v) { return P_s_(v).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function P_canonMapel_(v) {
  var t = P_txt_(v);
  if (!t) return P_s_(v);
  // Keluarga Seni (Seni, Budaya dan Prakarya / Seni Rupa / SBdP / SBK / SBP) -> "Seni / Prakarya"
  if (/(^|\s)seni(\s|$)/.test(t) && /(prakarya|budaya|rupa|sbdp|sbk|sbp)/.test(t)) return 'Seni / Prakarya';
  if (t === 'seni' || t === 'prakarya') return 'Seni / Prakarya';
  var alias = {
    'pai dan budi pekerti': 'Pendidikan Agama Islam dan Budi Pekerti',
    'pai': 'Pendidikan Agama Islam dan Budi Pekerti',
    'pendidikan agama islam': 'Pendidikan Agama Islam dan Budi Pekerti',
    'pkn': 'Pendidikan Pancasila',
    'ppkn': 'Pendidikan Pancasila'
  };
  if (alias[t]) return alias[t];
  return P_s_(v);
}
function P_keyMapel_(v) { return P_txt_(P_canonMapel_(v)); }
function P_mk_(hdr) {
  var o = {};
  for (var i = 0; i < hdr.length; i++) {
    if (!hdr[i]) continue;
    o[String(hdr[i]).toUpperCase().replace(/[^A-Z0-9\/]/g, '')] = i;
  }
  return o;
}
function P_need_(idx, keys, sheet) {
  var miss = keys.filter(function (k) { return idx[k] == null; });
  if (miss.length) throw new Error('Kolom sheet ' + sheet + ' tidak ditemukan: ' + miss.join(', '));
}
function P_table_(ss, name) {
  var sh = ss.getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" tidak ditemukan.');
  var v = sh.getDataRange().getValues();
  if (!v.length) throw new Error('Sheet "' + name + '" kosong.');
  var hdr = v[0].map(P_s_);
  return { hdr: hdr, idx: P_mk_(hdr), rows: v.slice(1) };
}

function P_ambilEventId_(url) {
  var t = P_s_(url);
  var m = t.match(/[?&]event=([0-9a-fA-F-]{36})/);
  if (m) return m[1];
  if (/^[0-9a-fA-F-]{36}$/.test(t)) return t; // user menempel UUID saja
  return '';
}

function P_fetch_(eventId) {
  var cache = CacheService.getScriptCache();
  var ck = 'pub_' + eventId;
  var hit = cache.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var url = PUB_CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + PUB_CFG.RPC;
  var resp = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: PUB_CFG.SUPABASE_KEY, Authorization: 'Bearer ' + PUB_CFG.SUPABASE_KEY },
    payload: JSON.stringify({ p_event_id: eventId }),
    muteHttpExceptions: true
  });
  var code = resp.getResponseCode(), body = resp.getContentText();
  if (code !== 200) throw new Error('API publik gagal (HTTP ' + code + '): ' + body.slice(0, 300));
  var data = JSON.parse(body);
  if (!data || !data.rows) throw new Error('Respons API tidak berisi rows.');
  try { cache.put(ck, body, PUB_CFG.CACHE_SEC); } catch (e) {}
  return data;
}

// ================= inti: hitung =================
function P_hitung_(eventId) {
  var C = PUB_CFG, ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = P_fetch_(eventId);
  var subjects = {};
  (data.subjects || []).forEach(function (s) { if (s && s.code) subjects[s.code] = P_s_(s.name); });

  // DATA-PESERTA (resmi)
  var pt = P_table_(ss, C.SHEET_PESERTA), pi = pt.idx;
  P_need_(pi, ['NOPESERTA', 'NAMA', 'KLS'], C.SHEET_PESERTA);
  var byD = {};
  pt.rows.forEach(function (r) {
    var d = P_digits_(r[pi.NOPESERTA]);
    if (!d || !P_s_(r[pi.NAMA]) || byD[d]) return;
    byD[d] = {
      nopes: P_s_(r[pi.NOPESERTA]), nama: P_s_(r[pi.NAMA]), kls: P_s_(r[pi.KLS]),
      email: pi.EMAILBELAJAR != null ? P_s_(r[pi.EMAILBELAJAR]) : ''
    };
  });

  // JADWAL: peta KODE MAPEL -> nama resmi + validasi nama mapel
  var mapelValid = {}, kodeToMapel = {};
  var js = ss.getSheetByName(C.SHEET_JADWAL);
  if (js && js.getLastRow() > 1) {
    var jt = P_table_(ss, C.SHEET_JADWAL);
    if (jt.idx.MATAPELAJARAN != null) {
      jt.rows.forEach(function (r) {
        var m = P_s_(r[jt.idx.MATAPELAJARAN]);
        if (!m) return;
        mapelValid[P_txt_(m)] = true;
        var kd = jt.idx.KODEMAPEL != null ? P_s_(r[jt.idx.KODEMAPEL]).toUpperCase() : '';
        if (kd) kodeToMapel[kd] = m;
      });
    }
  }

  // REKAP yang sudah ada -> cegah dobel (kunci mapel dikanonkan)
  var rekapSet = {};
  var rk = ss.getSheetByName(C.SHEET_REKAP);
  var rekapRows = 0;
  if (rk && rk.getLastRow() > 1) {
    var rv = rk.getRange(2, 1, rk.getLastRow() - 1, 12).getValues();
    rekapRows = rv.length;
    rv.forEach(function (r) { rekapSet[P_digits_(r[4]) + '|' + P_keyMapel_(r[7])] = true; });
  }

  var baru = [], duplikat = [], tanpaPeserta = [], mapelAsing = {}, seen = {};
  var totalNilai = 0;
  (data.rows || []).forEach(function (stu) {
    var nopes = P_s_(stu.participant_no), d = P_digits_(nopes);
    var scores = stu.scores || {};
    Object.keys(scores).forEach(function (code) {
      var val = scores[code];
      if (val == null || val === '') return;
      totalNilai++;
      var mapel = kodeToMapel[String(code).toUpperCase()] || P_canonMapel_(subjects[code] || code);
      var pes = byD[d];
      if (!pes) {
        tanpaPeserta.push([nopes, P_s_(stu.name), P_s_(stu['class']), mapel, val, 'nomor peserta tidak ada di DATA-PESERTA']);
        return;
      }
      if (Object.keys(mapelValid).length && !mapelValid[P_txt_(mapel)]) mapelAsing[mapel] = true;
      var key = d + '|' + P_keyMapel_(mapel);
      if (rekapSet[key] || seen[key]) {
        duplikat.push([pes.nopes, pes.nama, pes.kls, mapel, val, rekapSet[key] ? 'sudah ada di REKAP' : 'duplikat di sumber publik']);
        return;
      }
      seen[key] = true;
      baru.push({ nopes: pes.nopes, d: d, nama: pes.nama, kls: pes.kls, email: pes.email, mapel: mapel, score: val, code: code });
    });
  });

  return {
    ss: ss, event: data.event || {}, subjects: subjects, rows: baru, duplikat: duplikat,
    tanpaPeserta: tanpaPeserta, mapelAsing: Object.keys(mapelAsing), totalNilai: totalNilai,
    rekapRows: rekapRows, siswaPublik: (data.rows || []).length
  };
}

// ================= tulis =================
function P_tulisLaporan_(res, eventId, doImport, inserted) {
  var ss = res.ss, C = PUB_CFG;
  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Jakarta';
  var now = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm:ss');
  var ev = res.event || {};
  var sum = [
    ['Mode', doImport ? 'IMPOR ke REKAP' : 'SIMULASI (tidak menulis ke REKAP)'],
    ['Dibuat', now],
    ['Link event', 'https://smpn2karawangbarat.github.io/app/#/publik/hasil?event=' + eventId],
    ['Event', P_s_(ev.title)],
    ['Tipe / Tahun', P_s_(ev.type) + ' / ' + P_s_(ev.academic_year_code)],
    ['Sekolah', P_s_(ev.school_name)],
    ['Siswa di sumber publik', res.siswaPublik],
    ['Nilai di sumber publik', res.totalNilai],
    ['Baris REKAP sebelumnya', res.rekapRows],
    ['Nilai SUDAH ADA di REKAP (duplikat, dilewati)', res.duplikat.length],
    ['Nilai TANPA data peserta (dilewati)', res.tanpaPeserta.length],
    ['Nilai BARU (siap impor)', res.rows.length],
    [doImport ? 'DIIMPOR batch ini' : 'AKAN DIIMPOR bila menu Impor dijalankan', inserted]
  ];
  var perMapel = {};
  res.rows.forEach(function (r) { perMapel[r.mapel] = (perMapel[r.mapel] || 0) + 1; });
  Object.keys(perMapel).sort().forEach(function (m) { sum.push(['Baru per mapel: ' + m, perMapel[m]]); });
  if (res.mapelAsing.length) sum.push(['PERINGATAN: mapel tidak ada di JADWAL', res.mapelAsing.join(', ')]);
  sum.push(['Catatan', 'Kolom Timestamp/Mulai/Jawaban/HP/Selesai dikosongkan. Score, Nama, Nomor Peserta, Kelas, Mata Pelajaran, Email_Belajar diisi. Email_Belajar dari DATA-PESERTA.']);

  var hdrBaru = ['Nomor Peserta', 'Nama', 'Kelas', 'Mata Pelajaran', 'Score', 'Kode Mapel', 'Email_Belajar'];
  var rowsBaru = res.rows.map(function (r) { return [r.nopes, r.nama, r.kls, r.mapel, r.score, r.code, r.email]; });
  

  P_writeSheet_(ss, C.REPORT_LAPORAN, ['Item', 'Nilai'], sum);
  P_writeSheet_(ss, C.REPORT_BARU, hdrBaru, rowsBaru);
  
  P_reorderLaporan_(ss);
}

// Tempatkan PUBLIK_LAPORAN dan PUBLIK_BARU berurutan (BARU di bawah LAPORAN)
function P_reorderLaporan_(ss) {
  var C = PUB_CFG;
  var trio = [C.REPORT_LAPORAN, C.REPORT_BARU];
  var all = ss.getSheets().map(function (sh) { return sh.getName(); });
  var present = trio.filter(function (n) { return all.indexOf(n) >= 0; });
  if (present.length < 2) return;
  var lapPos = all.indexOf(C.REPORT_LAPORAN);
  if (lapPos < 0) return;
  var rest = all.filter(function (n) { return present.indexOf(n) < 0; });
  var before = all.slice(0, lapPos).filter(function (n) { return present.indexOf(n) < 0; }).length;
  var order = rest.slice(0, before).concat(present).concat(rest.slice(before));
  order.forEach(function (n, i) {
    var sh = ss.getSheetByName(n);
    if (sh && sh.getIndex() !== i + 1) {
      ss.setActiveSheet(sh);
      ss.moveActiveSheet(i + 1);
    }
  });
}

function P_writeSheet_(ss, name, headers, data) {
  var sh = ss.getSheetByName(name);
  if (sh) sh.clear(); else sh = ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#1F4E78').setFontColor('#ffffff');
  if (data && data.length) {
    var norm = data.map(function (r) {
      return r.map(function (v) { return v == null ? '' : v; });
    });
    sh.getRange(2, 1, norm.length, headers.length).setValues(norm);
  }
  sh.setFrozenRows(1);
}

function P_tulisRekap_(ss, rows) {
  if (!rows.length) return 0;
  var lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    var C = PUB_CFG;
    var sh = ss.getSheetByName(C.SHEET_REKAP);
    if (!sh) sh = ss.insertSheet(C.SHEET_REKAP);
    if (sh.getLastRow() === 0) {
      sh.appendRow(C.REKAP_HEADERS);
      sh.getRange(1, 1, 1, C.REKAP_HEADERS.length).setFontWeight('bold');
    }
    var data = rows.map(function (r) {
      return [
        '',                                  // Timestamp
        C.ISI_EMAIL_ADDRESS ? r.email : '',  // Email Address
        r.score,                             // Score
        r.nama,                              // Nama Lengkap
        r.nopes,                             // Nomor Peserta
        r.kls,                               // Kelas
        r.email,                             // Email_Belajar
        r.mapel,                             // Mata Pelajaran
        '',                                  // Mulai
        '',                                  // Jawaban
        '',                                  // HP yg digunakan
        ''                                   // Selesai
      ];
    });
    sh.getRange(sh.getLastRow() + 1, 1, data.length, 12).setValues(data);
    SpreadsheetApp.flush();
    return data.length;
  } finally { try { lock.releaseLock(); } catch (e) {} }
}

// ================= alat tambahan: siap impor, update skor, rapikan =================
function P_tanyaEvent_(ui) {
  var resp = ui.prompt('Link Publik', 'Tempel URL halaman publik (atau UUID event):', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return '';
  var eventId = P_ambilEventId_(resp.getResponseText());
  if (!eventId) ui.alert('Link tidak valid', 'URL harus memuat ?event=<UUID>.', ui.ButtonSet.OK);
  return eventId;
}

function P_esc_(v) { return P_s_(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function P_kosong_(row) {
  return row.every(function (c) { return P_s_(c) === ''; });
}

function P_skorNum_(v) {
  if (typeof v === 'number') return isNaN(v) ? null : v;
  var t = P_s_(v).replace(',', '.');
  if (t === '') return null;
  var n = parseFloat(t);
  return isNaN(n) ? null : n;
}

// KODE MAPEL -> nama mapel resmi (sheet JADWAL)
function P_kodeToMapel_(ss) {
  var C = PUB_CFG, map = {}, js = ss.getSheetByName(C.SHEET_JADWAL);
  if (js && js.getLastRow() > 1) {
    var jt = P_table_(ss, C.SHEET_JADWAL);
    if (jt.idx.MATAPELAJARAN != null && jt.idx.KODEMAPEL != null) {
      jt.rows.forEach(function (r) {
        var m = P_s_(r[jt.idx.MATAPELAJARAN]), kd = P_s_(r[jt.idx.KODEMAPEL]).toUpperCase();
        if (m && kd) map[kd] = m;
      });
    }
  }
  return map;
}

// Urutan mapel menurut sheet JADWAL (cadangan bila tidak memakai urutan Rekap Publik)
function P_urutanJadwal_(ss) {
  var C = PUB_CFG, out = [], js = ss.getSheetByName(C.SHEET_JADWAL);
  if (!js || js.getLastRow() < 2) return out;
  var jt = P_table_(ss, C.SHEET_JADWAL);
  if (jt.idx.MATAPELAJARAN == null) return out;
  jt.rows.forEach(function (r) {
    var m = P_s_(r[jt.idx.MATAPELAJARAN]);
    if (m) out.push(m);
  });
  return out;
}

function P_mapelPublik_(code, subjects, kodeToMapel) {
  return kodeToMapel[String(code).toUpperCase()] || P_canonMapel_(subjects[code] || code);
}

// Data publik -> peta 'digit nopes|kunci mapel' -> {score, mapel}, plus urutan mapel di Rekap Publik
function P_petaPublik_(eventId) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var data = P_fetch_(eventId), kodeToMapel = P_kodeToMapel_(ss), subjects = {}, urutan = [], peta = {};
  (data.subjects || []).forEach(function (s) {
    if (!s || !s.code) return;
    subjects[s.code] = P_s_(s.name);
    urutan.push(P_mapelPublik_(s.code, subjects, kodeToMapel));
  });
  (data.rows || []).forEach(function (stu) {
    var d = P_digits_(stu.participant_no), scores = stu.scores || {};
    Object.keys(scores).forEach(function (code) {
      var val = scores[code];
      if (val == null || val === '') return;
      var skor = Number(val);
      if (isNaN(skor)) return;
      var mapel = P_mapelPublik_(code, subjects, kodeToMapel);
      var key = d + '|' + P_keyMapel_(mapel);
      if (!peta[key]) peta[key] = { score: skor, mapel: mapel };
    });
  });
  return { peta: peta, urutan: urutan };
}

// Baca seluruh REKAP (semua kolom) + posisi kolom dari header
function P_bacaRekap_(ss) {
  var C = PUB_CFG, sh = ss.getSheetByName(C.SHEET_REKAP);
  if (!sh || sh.getLastRow() < 2) throw new Error('Sheet ' + C.SHEET_REKAP + ' kosong atau tidak ditemukan.');
  var nc = Math.max(sh.getLastColumn(), C.REKAP_HEADERS.length);
  var hdr = sh.getRange(1, 1, 1, nc).getValues()[0].map(P_s_);
  var idx = P_mk_(hdr);
  P_need_(idx, ['SCORE', 'NAMALENGKAP', 'NOMORPESERTA', 'KELAS', 'MATAPELAJARAN'], C.SHEET_REKAP);
  var n = sh.getLastRow() - 1;
  return { sh: sh, nc: nc, idx: idx, n: n, rows: sh.getRange(2, 1, n, nc).getValues() };
}

// ---- 3. Download REKAP_SIAP_IMPOR: baris REKAP yang BELUM ada di sistem publik ----
function toolsDownloadSiapImpor() {
  var ui = SpreadsheetApp.getUi();
  try {
    var eventId = P_tanyaEvent_(ui);
    if (!eventId) return;
    var C = PUB_CFG, ss = SpreadsheetApp.getActiveSpreadsheet();
    var pub = P_petaPublik_(eventId), rk = P_bacaRekap_(ss), ix = rk.idx;
    var out = [], total = 0, perMapel = {};
    rk.rows.forEach(function (r) {
      if (P_kosong_(r)) return;
      total++;
      if (pub.peta[P_digits_(r[ix.NOMORPESERTA]) + '|' + P_keyMapel_(r[ix.MATAPELAJARAN])]) return;
      out.push(r.slice(0, C.REKAP_HEADERS.length));
      var m = P_s_(r[ix.MATAPELAJARAN]);
      perMapel[m] = (perMapel[m] || 0) + 1;
    });
    P_writeSheet_(ss, C.REPORT_SIAP_IMPOR, C.REKAP_HEADERS, out);
    if (!out.length) {
      ui.alert('REKAP_SIAP_IMPOR', 'Semua ' + total + ' baris REKAP sudah ada di sistem. Tidak ada yang perlu diimpor.', ui.ButtonSet.OK);
      return;
    }
    var sh = ss.getSheetByName(C.REPORT_SIAP_IMPOR);
    var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=csv&gid=' + sh.getSheetId();
    var rinci = Object.keys(perMapel).sort().map(function (m) { return P_esc_(m) + ': ' + perMapel[m]; }).join('<br>');
    var html = HtmlService.createHtmlOutput(
      '<div style="font-family:Arial,sans-serif;font-size:13px">' +
      '<p><b>' + out.length + '</b> dari ' + total + ' baris REKAP belum ada di sistem (sheet <b>' + C.REPORT_SIAP_IMPOR + '</b>).</p>' +
      '<p>' + rinci + '</p>' +
      '<p><a href="' + url + '" target="_blank">Download CSV ' + C.REPORT_SIAP_IMPOR + '</a></p></div>'
    ).setWidth(420).setHeight(260);
    ui.showModalDialog(html, 'Download ' + C.REPORT_SIAP_IMPOR);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}

// ---- 4. Update Skor dari sistem ----
// <= SKOR_ABAIKAN: abaikan (pembulatan). Antara SKOR_ABAIKAN dan SKOR_JAUH, atau Score kosong: isi dari sistem.
// > SKOR_JAUH: tidak ditimpa, dilaporkan di sheet Beda_Skor.
function toolsUpdateSkor() {
  var ui = SpreadsheetApp.getUi();
  try {
    var eventId = P_tanyaEvent_(ui);
    if (!eventId) return;
    var C = PUB_CFG, ss = SpreadsheetApp.getActiveSpreadsheet();
    var pub = P_petaPublik_(eventId), rk = P_bacaRekap_(ss), ix = rk.idx;
    var rumus = rk.sh.getRange(2, ix.SCORE + 1, rk.n, 1).getFormulas();
    var upd = [], jauh = [], abaikan = 0, tanpaSistem = 0, lewatRumus = 0, total = 0;
    rk.rows.forEach(function (r, i) {
      if (P_kosong_(r)) return;
      total++;
      var p = pub.peta[P_digits_(r[ix.NOMORPESERTA]) + '|' + P_keyMapel_(r[ix.MATAPELAJARAN])];
      if (!p) { tanpaSistem++; return; }
      var lama = P_skorNum_(r[ix.SCORE]);
      if (lama !== null) {
        var sel = Math.abs(lama - p.score);
        if (sel <= C.SKOR_ABAIKAN) { abaikan++; return; }
        if (sel > C.SKOR_JAUH) {
          jauh.push([P_s_(r[ix.NOMORPESERTA]), P_s_(r[ix.NAMALENGKAP]), P_s_(r[ix.KELAS]), P_s_(r[ix.MATAPELAJARAN]), lama, p.score, Math.round(sel * 100) / 100, i + 2]);
          return;
        }
      }
      if (rumus[i][0] !== '') { lewatRumus++; return; }
      upd.push({ i: i, baru: p.score });
    });
    jauh.sort(function (a, b) { return b[6] - a[6]; });
    if (jauh.length || ss.getSheetByName(C.REPORT_BEDA_SKOR)) {
      P_writeSheet_(ss, C.REPORT_BEDA_SKOR, ['Nomor Peserta', 'Nama', 'Kelas', 'Mata Pelajaran', 'Score REKAP', 'Score Sistem', 'Selisih', 'Baris REKAP'], jauh);
    }
    var ringkas = 'Baris REKAP dicek: ' + total + '\nTidak ada di sistem: ' + tanpaSistem + '\nSelisih kecil/pembulatan (diabaikan): ' + abaikan +
      '\nAkan diperbarui/diisi: ' + upd.length + '\nTerlalu jauh (> ' + C.SKOR_JAUH + ', tidak ditimpa): ' + jauh.length +
      (lewatRumus ? '\nDilewati karena Score berupa rumus: ' + lewatRumus : '') +
      (jauh.length ? '\n\nLaporan: sheet ' + C.REPORT_BEDA_SKOR : '');
    if (!upd.length) { ui.alert('Update Skor', ringkas + '\n\nTidak ada yang diperbarui.', ui.ButtonSet.OK); return; }
    if (ui.alert('Konfirmasi update skor', ringkas + '\n\nLanjutkan memperbarui ' + upd.length + ' Score di REKAP?', ui.ButtonSet.YES_NO) !== ui.Button.YES) {
      ui.alert('Dibatalkan', 'REKAP tidak diubah.' + (jauh.length ? '\nLaporan ' + C.REPORT_BEDA_SKOR + ' tetap dibuat.' : ''), ui.ButtonSet.OK);
      return;
    }
    var lock = LockService.getScriptLock();
    lock.waitLock(60000);
    try {
      var col = rk.rows.map(function (r, i) { return [rumus[i][0] !== '' ? rumus[i][0] : r[ix.SCORE]]; });
      upd.forEach(function (u) { col[u.i][0] = u.baru; });
      rk.sh.getRange(2, ix.SCORE + 1, rk.n, 1).setValues(col);
      SpreadsheetApp.flush();
    } finally { try { lock.releaseLock(); } catch (e) {} }
    ui.alert('Selesai', 'Score diperbarui: ' + upd.length + ' baris.' + (jauh.length ? '\nBeda terlalu jauh: ' + jauh.length + ' (lihat sheet ' + C.REPORT_BEDA_SKOR + ').' : ''), ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}

// ---- 5. Rapikan_Rekap: sortir Mapel (urutan Rekap Publik) - Nama - Kelas ----
function toolsRapikanRekap() {
  var ui = SpreadsheetApp.getUi();
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var resp = ui.prompt('Rapikan_Rekap', 'Tempel URL halaman publik agar urutan mapel mengikuti Rekap Publik.\nKosongkan lalu OK untuk memakai urutan sheet JADWAL.', ui.ButtonSet.OK_CANCEL);
    if (resp.getSelectedButton() !== ui.Button.OK) return;
    var teks = P_s_(resp.getResponseText()), urutan, sumber;
    if (teks) {
      var eventId = P_ambilEventId_(teks);
      if (!eventId) { ui.alert('Link tidak valid', 'URL harus memuat ?event=<UUID>.', ui.ButtonSet.OK); return; }
      urutan = P_petaPublik_(eventId).urutan;
      sumber = 'Rekap Publik';
    } else {
      urutan = P_urutanJadwal_(ss);
      sumber = 'JADWAL';
    }
    var rank = {};
    urutan.forEach(function (m, i) { var k = P_keyMapel_(m); if (rank[k] == null) rank[k] = i; });
    var rk = P_bacaRekap_(ss), ix = rk.idx;
    var rumus = rk.sh.getRange(2, 1, rk.n, rk.nc).getFormulas();
    var adaRumus = rumus.some(function (r) { return r.some(function (f) { return f !== ''; }); });
    if (adaRumus) {
      ui.alert('Dibatalkan', 'REKAP berisi rumus. Pengurutan lewat script akan mengubah rumus menjadi nilai. REKAP tidak diubah.', ui.ButtonSet.OK);
      return;
    }
    var data = [], kosong = 0, tidakDikenal = 0;
    rk.rows.forEach(function (r, i) {
      if (P_kosong_(r)) { kosong++; return; }
      var mk = P_keyMapel_(r[ix.MATAPELAJARAN]);
      var rn = rank[mk] != null ? rank[mk] : 9999;
      if (rn === 9999) tidakDikenal++;
      data.push({ r: r, i: i, rk: rn, mk: mk, nama: P_txt_(r[ix.NAMALENGKAP]), kls: P_txt_(r[ix.KELAS]) });
    });
    data.sort(function (a, b) {
      if (a.rk !== b.rk) return a.rk - b.rk;
      if (a.mk !== b.mk) return a.mk < b.mk ? -1 : 1;
      if (a.nama !== b.nama) return a.nama < b.nama ? -1 : 1;
      if (a.kls !== b.kls) return a.kls < b.kls ? -1 : 1;
      return a.i - b.i;
    });
    var msg = 'Urutkan ' + data.length + ' baris REKAP berdasarkan Mapel (urutan ' + sumber + ') - Nama - Kelas?' +
      (tidakDikenal ? '\n' + tidakDikenal + ' baris bermapel di luar urutan ditaruh paling bawah.' : '') +
      '\nIsi baris tidak diubah, hanya posisinya.';
    if (ui.alert('Konfirmasi Rapikan_Rekap', msg, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
    var out = data.map(function (d) { return d.r; });
    for (var k = 0; k < kosong; k++) {
      var b = [];
      for (var c = 0; c < rk.nc; c++) b.push('');
      out.push(b);
    }
    var lock = LockService.getScriptLock();
    lock.waitLock(60000);
    try {
      rk.sh.getRange(2, 1, out.length, rk.nc).setValues(out);
      SpreadsheetApp.flush();
    } finally { try { lock.releaseLock(); } catch (e) {} }
    ui.alert('Selesai', 'REKAP dirapikan: ' + data.length + ' baris (urutan mapel: ' + sumber + ').', ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}

// ---- 6. Rekap_SIAP_IMPOR_Beda_Skor: selisih > SKOR_JAUH, Score = yang lebih besar (REKAP vs Publik) ----
function toolsSiapImporBedaSkor() {
  var ui = SpreadsheetApp.getUi();
  try {
    var eventId = P_tanyaEvent_(ui);
    if (!eventId) return;
    var C = PUB_CFG, ss = SpreadsheetApp.getActiveSpreadsheet();
    var pub = P_petaPublik_(eventId), rk = P_bacaRekap_(ss), ix = rk.idx;
    var rumus = rk.sh.getRange(2, ix.SCORE + 1, rk.n, 1).getFormulas();
    var out = [], upd = [], rekapLebihBesar = 0, publikLebihBesar = 0, lewatRumus = 0;
    rk.rows.forEach(function (r, i) {
      if (P_kosong_(r)) return;
      var p = pub.peta[P_digits_(r[ix.NOMORPESERTA]) + '|' + P_keyMapel_(r[ix.MATAPELAJARAN])];
      if (!p) return;
      var lama = P_skorNum_(r[ix.SCORE]);
      if (lama === null) return;
      if (Math.abs(lama - p.score) <= C.SKOR_JAUH) return;
      var maks = Math.max(lama, p.score);
      var row = r.slice(0, C.REKAP_HEADERS.length);
      row[ix.SCORE] = maks;
      row.push(lama, p.score, i + 2);
      out.push(row);
      if (p.score > lama) {
        publikLebihBesar++;
        if (rumus[i][0] !== '') lewatRumus++; else upd.push({ i: i, baru: p.score });
      } else rekapLebihBesar++;
    });
    P_writeSheet_(ss, C.REPORT_SIAP_BEDA, C.REKAP_HEADERS.concat(['Score REKAP lama', 'Score Publik', 'Baris REKAP']), out);
    var ringkas = 'Selisih > ' + C.SKOR_JAUH + ': ' + out.length + ' baris (sheet ' + C.REPORT_SIAP_BEDA + ', Score = yang terbesar).' +
      '\nScore REKAP sudah lebih besar (tidak diubah): ' + rekapLebihBesar +
      '\nScore Publik lebih besar (REKAP akan dinaikkan): ' + upd.length +
      (lewatRumus ? '\nDilewati karena Score berupa rumus: ' + lewatRumus : '');
    if (!upd.length) { ui.alert('Rekap_SIAP_IMPOR_Beda_Skor', ringkas + '\n\nREKAP tidak perlu diubah.', ui.ButtonSet.OK); return; }
    if (ui.alert('Konfirmasi', ringkas + '\n\nNaikkan ' + upd.length + ' Score di REKAP ke skor Publik?', ui.ButtonSet.YES_NO) !== ui.Button.YES) {
      ui.alert('Dibatalkan', 'REKAP tidak diubah. Sheet ' + C.REPORT_SIAP_BEDA + ' tetap dibuat.', ui.ButtonSet.OK);
      return;
    }
    var lock = LockService.getScriptLock();
    lock.waitLock(60000);
    try {
      var col = rk.rows.map(function (r, i) { return [rumus[i][0] !== '' ? rumus[i][0] : r[ix.SCORE]]; });
      upd.forEach(function (u) { col[u.i][0] = u.baru; });
      rk.sh.getRange(2, ix.SCORE + 1, rk.n, 1).setValues(col);
      SpreadsheetApp.flush();
    } finally { try { lock.releaseLock(); } catch (e) {} }
    ui.alert('Selesai', 'Score REKAP dinaikkan: ' + upd.length + ' baris. Sheet ' + C.REPORT_SIAP_BEDA + ' berisi ' + out.length + ' baris.', ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}

// ================= orkestrasi =================
function P_jalankan_(doImport) {
  var ui = SpreadsheetApp.getUi();
  try {
    var resp = ui.prompt('Link Publik', 'Tempel URL halaman publik (atau UUID event):', ui.ButtonSet.OK_CANCEL);
    if (resp.getSelectedButton() !== ui.Button.OK) return;
    var eventId = P_ambilEventId_(resp.getResponseText());
    if (!eventId) { ui.alert('Link tidak valid', 'URL harus memuat ?event=<UUID>.', ui.ButtonSet.OK); return; }

    var res = P_hitung_(eventId);
    var inserted = 0;
    if (doImport && res.rows.length) {
      var msg = res.rows.length + ' nilai BARU akan ditambahkan ke sheet REKAP.\n' +
        res.duplikat.length + ' duplikat dilewati, ' + res.tanpaPeserta.length + ' tanpa data peserta dilewati.\n\nLanjutkan?';
      if (ui.alert('Konfirmasi impor publik', msg, ui.ButtonSet.YES_NO) === ui.Button.YES) {
        inserted = P_tulisRekap_(res.ss, res.rows);
      } else {
        doImport = false;
      }
    } else if (doImport) {
      doImport = false;
    }

    P_tulisLaporan_(res, eventId, doImport, inserted);
    ui.alert('Selesai',
      (doImport ? 'Diimpor ke REKAP: ' : 'Siap impor (simulasi): ') + res.rows.length + ' nilai baru.\n' +
      'Duplikat dilewati: ' + res.duplikat.length + ' | Tanpa data peserta: ' + res.tanpaPeserta.length +
      (res.mapelAsing.length ? '\nPERINGATAN mapel tidak ada di JADWAL: ' + res.mapelAsing.join(', ') : '') +
      '\n\nLaporan: ' + [PUB_CFG.REPORT_LAPORAN, PUB_CFG.REPORT_BARU].join(', '),
      ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}
