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
  REPORT_TANPA_PESERTA: 'PUBLIK_TANPA_PESERTA'
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tools LJO')
    .addItem('1. Bandingkan Link Publik (simulasi)', 'toolsBandingPublik')
    .addItem('2. Impor Link Publik ke REKAP', 'toolsImporPublik')
    .addSeparator()
    .addItem('Hapus sheet laporan publik', 'toolsHapusLaporanPublik')
    .addToUi();
}

function toolsBandingPublik() { P_jalankan_(false); }
function toolsImporPublik() { P_jalankan_(true); }

function toolsHapusLaporanPublik() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var names = [PUB_CFG.REPORT_LAPORAN, PUB_CFG.REPORT_BARU, PUB_CFG.REPORT_TANPA_PESERTA];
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
  var hdrTanpa = ['Nomor Peserta (publik)', 'Nama (publik)', 'Kelas (publik)', 'Mata Pelajaran', 'Score', 'Alasan'];

  P_writeSheet_(ss, C.REPORT_LAPORAN, ['Item', 'Nilai'], sum);
  P_writeSheet_(ss, C.REPORT_BARU, hdrBaru, rowsBaru);
  P_writeSheet_(ss, C.REPORT_TANPA_PESERTA, hdrTanpa, res.tanpaPeserta);
  P_reorderLaporan_(ss);
}

// Tempatkan PUBLIK_LAPORAN, PUBLIK_BARU, PUBLIK_TANPA_PESERTA berurutan (BARU & TANPA di bawah LAPORAN)
function P_reorderLaporan_(ss) {
  var C = PUB_CFG;
  var trio = [C.REPORT_LAPORAN, C.REPORT_BARU, C.REPORT_TANPA_PESERTA];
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
      '\n\nLaporan: ' + [PUB_CFG.REPORT_LAPORAN, PUB_CFG.REPORT_BARU, PUB_CFG.REPORT_TANPA_PESERTA].join(', '),
      ui.ButtonSet.OK);
  } catch (err) {
    ui.alert('Gagal', (err && err.message) || String(err), ui.ButtonSet.OK);
  }
}
