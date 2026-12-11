(function () {
  'use strict';

  var INFO = null;
  var state = {
    tingkat: '', kelas: '',
    detail: null,
    exam: null,
    answers: [],
    hp: '',
    page: 0,
    searchResults: [],
    searchPage: 1,
    searchLimit: 5,
    isSearching: false,
    allKelasList: [],
    pin: ''
  };

  function $(id) { return document.getElementById(id); }
  function show(id) { $(id).classList.remove('hidden'); }
  function hide(id) { $(id).classList.add('hidden'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg) { alert(msg); }

  // ---------- MODAL ----------
  function modal(opts) {
    var root = $('modalRoot');
    var iconHtml = '';
    if (opts.icon) iconHtml = '<div class="icon ' + (opts.iconType || '') + '">' + opts.icon + '</div>';
    var actionsHtml = '<div class="m-actions">';
    if (opts.cancelText) actionsHtml += '<button class="btn btn-secondary" data-act="cancel">' + esc(opts.cancelText) + '</button>';
    actionsHtml += '<button class="btn btn-primary" data-act="ok">' + esc(opts.okText || 'OK') + '</button></div>';
    var html = '<div class="modal-back" role="dialog" aria-modal="true"><div class="modal">' +
      iconHtml + '<h3>' + esc(opts.title || '') + '</h3>' + (opts.bodyHtml || '') + actionsHtml + '</div></div>';
    root.innerHTML = html;
    var back = root.querySelector('.modal-back');
    function close() { root.innerHTML = ''; }
    back.addEventListener('click', function (e) { if (e.target === back) { if (opts.onCancel) opts.onCancel(); close(); } });
    back.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-act');
        if (act === 'ok') { close(); if (opts.onOk) opts.onOk(); }
        else { close(); if (opts.onCancel) opts.onCancel(); }
      });
    });
    return { close: close };
  }

  // ---------- ROUTER ----------
  function route() {
    var hash = location.hash.replace(/^#/, '') || '/';
    var parts = hash.split('/').filter(function (x) { return x !== ''; });
    if (INFO && INFO.frontendDocs === false) return renderFrontendOff_();
    if (parts.length === 0) return goHome();
    if (parts[0] === 'rekap') return goRekap();
    // Link langsung (#/siswa/..., #/ujian/...) ikut mode perbaikan: kembali ke Home yang menampilkan card perbaikan.
    if (INFO && INFO.aplikasiAktif === false && (parts[0] === 'siswa' || parts[0] === 'ujian')) {
      if (location.hash !== '#/') { location.replace('#/'); return; }
      return goHome();
    }
    if (parts[0] === 'siswa' && parts[1]) return goDetail(decodeURIComponent(parts[1]));
    if (parts[0] === 'ujian' && parts[1] && parts[2]) return goExam(decodeURIComponent(parts[1]), parseInt(parts[2], 10));
    return goHome();
  }

  // Frontend docs dimatikan lewat sheet INFO: tampilkan pesan, bukan aplikasi.
  function renderFrontendOff_() {
    setView('home');
    var box = $('view-home');
    box.dataset.built = '';
    box.innerHTML = '<div class="maintenance-card"><div class="m-title">Halaman Ini Dinonaktifkan</div>' +
      '<div class="m-msg">Halaman ini sedang tidak digunakan. Silakan buka link alternatif lain.</div></div>';
  }
  window.addEventListener('hashchange', route);

  function currentNopes_() {
    var m = location.hash.match(/^#\/(ujian|siswa)\/([^\/]+)/);
    return m ? decodeURIComponent(m[2]) : '';
  }

  function setView(which) {
    ['home', 'detail', 'exam', 'rekap'].forEach(function (v) {
      var el = $('view-' + v);
      if (v === which) el.classList.remove('hidden'); else el.classList.add('hidden');
    });
  }

  // ---------- HOME ----------
  function goHome() {
    setView('home');
    var box = $('view-home');
    if (!box.dataset.built) {
      box.innerHTML =
        '<div class="card" id="infoCard"></div>' +
        '<div class="maintenance-card hidden" id="maintCard">' +
        '  <div class="m-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>' +
        '  <div class="m-title">Aplikasi Sedang Dalam Perbaikan</div>' +
        '  <div class="m-msg">Aplikasi LJO ini sedang dalam perbaikan/ silahkan buka lagi nanti atau buka link arternatif lain</div>' +
        '</div>' +
        '<div class="card" id="filterCard">' +
        '  <div class="row">' +
        '    <div><label for="tingkat">Filter Tingkat</label><select id="tingkat"><option value="">-- memuat --</option></select></div>' +
        '    <div><label for="kelas">Filter Kelas</label><select id="kelas"><option value="">-- memuat --</option></select></div>' +
        '  </div>' +
        '  <div class="hint" id="hint1">Memuat data filter...</div>' +
        '</div>' +
        '<div class="card" id="searchCard">' +
        '  <label for="q">Cari Nama Siswa</label>' +
        '  <div class="row" style="margin-bottom: 8px;">' +
        '    <input type="text" id="q" placeholder="Ketik minimal 2 huruf..." autocomplete="off" autocapitalize="words" spellcheck="false">' +
        '    <button class="btn btn-primary" id="btnCari" type="button">Cari</button>' +
        '  </div>' +
        '  <div class="hint">Kosongkan filter untuk mencari di semua kelas.</div>' +
        '</div>' +
        '<div class="card hidden" id="step2"><h2>Hasil Pencarian</h2><ul class="list" id="listSiswa"></ul><div class="error hidden" id="errSiswa"></div><div class="pages" id="searchPages"></div></div>';
      bindHome();
      box.dataset.built = '1';
      if (INFO && INFO.aplikasiAktif === false) {
        // Mode perbaikan: tidak perlu memuat data peserta
      } else {
        loadFilterData();
      }
    }
    renderInfoCard();
  }

  function renderInfoCard() {
    var el = $('infoCard');
    if (!el || !INFO) return;
    var aktif = INFO.aplikasiAktif !== false;
    // Card INFO/branding tetap tampil. Petunjuk hanya saat aktif.
    var petunjukHtml = '';
    if (aktif) {
      var lis = (INFO.petunjuk || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
      petunjukHtml = '<div class="petunjuk"><ol>' + lis + '</ol></div>';
    }
    el.innerHTML = '<h2>' + esc(INFO.title) + ' - ' + esc(INFO.subtitle) + '</h2>' +
      '<div class="hint" style="margin-top:0">' + esc(INFO.sekolah) + ' &middot; ' + esc(INFO.kegiatan) + '</div>' +
      petunjukHtml;
    // Mode perbaikan: sembunyikan filter/pencarian/daftar siswa, tampilkan card perbaikan.
    var filterCard = $('filterCard');
    var searchCard = $('searchCard');
    var step2 = $('step2');
    var maint = $('maintCard');
    if (aktif) {
      if (filterCard) filterCard.classList.remove('hidden');
      if (searchCard) searchCard.classList.remove('hidden');
      if (maint) maint.classList.add('hidden');
    } else {
      if (filterCard) filterCard.classList.add('hidden');
      if (searchCard) searchCard.classList.add('hidden');
      if (step2) step2.classList.add('hidden');
      if (maint) maint.classList.remove('hidden');
    }
  }

  function loadFilterData() {
    var cached = localStorage.getItem('ljo_kelas_info');
    var now = Date.now();
    if (cached) {
      try {
        var data = JSON.parse(cached);
        if (now - data.timestamp < 24 * 60 * 60 * 1000) {
          populateFilters(data.kelasList);
          return;
        }
      } catch (e) {}
    }
    api('getKelasInfo').then(function (res) {
      if (res.kelasList && res.kelasList.length > 0) {
        localStorage.setItem('ljo_kelas_info', JSON.stringify({ timestamp: now, kelasList: res.kelasList }));
        populateFilters(res.kelasList);
      } else {
        fallbackLoadFilters();
      }
    }).catch(function () { fallbackLoadFilters(); });
  }

  function populateFilters(kelasList) {
    var tingkatSel = $('tingkat');
    var kelasSel = $('kelas');
    if (!tingkatSel || !kelasSel) return;
    
    state.allKelasList = kelasList;
    
    var tingkatSet = {};
    kelasList.forEach(function (k) {
      var t = k.match(/^(\d+)/);
      if (t) tingkatSet[t[1]] = true;
    });
    var tingkatArr = Object.keys(tingkatSet).sort(function (a, b) { return a - b; });
    
    tingkatSel.innerHTML = '<option value="">-- Semua Tingkat --</option>';
    tingkatArr.forEach(function (t) {
      var o = document.createElement('option'); o.value = t; o.textContent = 'Tingkat ' + t; tingkatSel.appendChild(o);
    });
    
    populateKelasDropdown('');
    
    var h = $('hint1');
    if (h) h.textContent = 'Pilih tingkat/kelas (opsional), ketik nama, lalu klik Cari.';
  }

  function populateKelasDropdown(selectedTingkat) {
    var kelasSel = $('kelas');
    if (!kelasSel) return;
    
    kelasSel.innerHTML = '<option value="">-- Semua Kelas --</option>';
    
    var filteredList = state.allKelasList;
    if (selectedTingkat) {
      filteredList = state.allKelasList.filter(function(k) {
        return k.indexOf(selectedTingkat + '.') === 0;
      });
    }
    
    filteredList.forEach(function (k) {
      var o = document.createElement('option'); o.value = k; o.textContent = k; kelasSel.appendChild(o);
    });
  }

  function fallbackLoadFilters() {
    api('getTingkat').then(function (arr) {
      var sel = $('tingkat'); if (!sel) return;
      sel.innerHTML = '<option value="">-- Semua Tingkat --</option>';
      arr.forEach(function (t) { var o = document.createElement('option'); o.value = t; o.textContent = 'Tingkat ' + t; sel.appendChild(o); });
      var h = $('hint1'); if (h) h.textContent = 'Pilih tingkat/kelas (opsional), ketik nama, lalu klik Cari.';
    }).catch(function (err) {
      var h = $('hint1'); if (h) h.innerHTML = '<span class="error">Gagal memuat filter.</span>';
    });
    var kelasSel = $('kelas');
    if (kelasSel) kelasSel.innerHTML = '<option value="">-- Semua Kelas --</option>';
  }

  function bindHome() {
    $('btnCari').addEventListener('click', function () { doSearch(); });
    $('q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
    });
    $('tingkat').addEventListener('change', function () { 
      state.tingkat = this.value; 
      state.kelas = '';
      $('kelas').value = '';
      populateKelasDropdown(state.tingkat);
    });
    $('kelas').addEventListener('change', function () { 
      state.kelas = this.value; 
    });
  }

  function doSearch(retryCount) {
    retryCount = retryCount || 0;
    var q = $('q').value.trim();
    if (q.length < 2) { alert('Ketik minimal 2 huruf untuk mencari.'); return; }
    state.isSearching = true;
    $('btnCari').disabled = true;
    $('btnCari').textContent = 'Mencari...';
    show('step2');
    var ul = $('listSiswa');
    ul.innerHTML = '<li class="loading">Memuat data...</li>';
    $('errSiswa').classList.add('hidden');
    $('searchPages').innerHTML = '';

    api('searchSiswa', [q, state.tingkat || '', state.kelas || '']).then(function (list) {
      state.isSearching = false;
      $('btnCari').disabled = false;
      $('btnCari').textContent = 'Cari';
      state.searchResults = list || [];
      state.searchPage = 1;
      renderSearchResults();
    }).catch(function (err) {
      if (retryCount < 2) {
        setTimeout(function () { doSearch(retryCount + 1); }, 1500);
      } else {
        state.isSearching = false;
        $('btnCari').disabled = false;
        $('btnCari').textContent = 'Cari';
        ul.innerHTML = '';
        $('errSiswa').textContent = 'Gagal memuat data: ' + err.message + '. Silakan coba lagi.';
        $('errSiswa').classList.remove('hidden');
      }
    });
  }

  function renderSearchResults() {
    var ul = $('listSiswa');
    var pagesDiv = $('searchPages');
    ul.innerHTML = '';
    pagesDiv.innerHTML = '';
    if (!state.searchResults.length) {
      ul.innerHTML = '<li class="loading">Tidak ada siswa ditemukan.</li>';
      return;
    }
    var total = state.searchResults.length;
    var limit = state.searchLimit;
    var totalPages = Math.ceil(total / limit);
    var start = (state.searchPage - 1) * limit;
    var end = Math.min(start + limit, total);
    for (var i = start; i < end; i++) {
      var s = state.searchResults[i];
      var li = document.createElement('li');
      li.innerHTML = '<span class="nama">' + esc(s.nama) + '</span><span class="nopes">' + esc(s.noPeserta) + '</span>';
      li.addEventListener('click', function (nopes) { return function () { openSiswa(nopes); }; }(s.noPeserta));
      ul.appendChild(li);
    }
    if (totalPages > 1) {
      for (var p = 1; p <= totalPages; p++) {
        var btn = document.createElement('button');
        btn.textContent = p;
        if (p === state.searchPage) btn.className = 'cur';
        btn.addEventListener('click', function (page) {
          return function () {
            state.searchPage = page;
            renderSearchResults();
            ul.scrollIntoView({ behavior: 'smooth' });
          };
        }(p));
        pagesDiv.appendChild(btn);
      }
    }
  }

  function openSiswa(nopes) { location.hash = '#/siswa/' + encodeURIComponent(nopes); }

  // ---------- DETAIL ----------
  function goDetail(nopes) {
    setView('detail');
    var box = $('view-detail');
    box.innerHTML = '<div class="loading">Memuat data siswa...</div>';
    api('getDetailLengkap', [nopes]).then(function (res) {
      if (res && res.error === 'maintenance') { location.replace('#/'); return; }
      renderDetail(res);
    }).catch(function (err) {
      box.innerHTML = '<div class="card"><button class="back" onclick="location.hash=\'#/\'">&larr; Kembali</button><div class="error">Gagal memuat: ' + esc(err.message) + '</div></div>';
    });
  }

  function renderDetail(res) {
    state.detail = res;
    var s = res.siswa;
    var rows = [
      ['NIPD', s.nipd], ['NAMA', s.nama], ['KLS', s.kelas], ['EMAIL BELAJAR', s.email],
      ['NISN', s.nisn], ['L/P', s.lp], ['TTL', s.ttl], ['RUANG', s.ruang],
      ['NO-PESERTA', s.noPeserta], ['AGAMA', s.agama]
    ].filter(function (r) { return r[1]; });
    var detailHtml = '<div class="detail">';
    rows.forEach(function (r) { detailHtml += '<div class="k">' + esc(r[0]) + '</div><div class="v">' + esc(r[1]) + '</div>'; });
    detailHtml += '</div>';

    var jadwalRows = res.mapel.map(function (m) {
      var badge, btn;
      if (m.submitted) {
        var scoreText = (typeof m.score === 'number' && m.score !== null) ? 'Selesai &middot; Nilai: <b>' + m.score + '</b>' : 'Selesai';
        badge = '<span class="badge badge-muted">' + scoreText + '</span>';
        btn = '<button class="btn btn-disabled" disabled>Kerjakan</button>';
      } else if (m.inProgress) {
        badge = '<span class="badge badge-warn">Sedang dikerjakan</span>';
        btn = '<button class="btn btn-primary" data-mid="' + m.index + '">Lanjutkan</button>';
      } else if (m.canStart) {
        badge = '<span class="badge badge-ok">Bisa dikerjakan</span>';
        btn = '<button class="btn btn-primary" data-mid="' + m.index + '">Kerjakan</button>';
      } else if (m.withinWindow) {
        badge = '<span class="badge badge-info">Aktif</span>';
        btn = '<button class="btn btn-primary" data-mid="' + m.index + '">Kerjakan</button>';
      } else {
        badge = '<span class="badge badge-warn">Luar jadwal</span>';
        btn = '<button class="btn btn-primary" data-mid="' + m.index + '">Kerjakan</button>';
      }
      return '<tr>' +
        '<td>' + esc(m.no) + '</td>' +
        '<td>' + esc(m.hariTanggal) + '<span class="sub">' + esc(m.waktu) + (m.jamKe ? ' &middot; Jam ke-' + esc(m.jamKe) : '') + '</span></td>' +
        '<td><span class="mp">' + esc(m.mapel) + '</span><span class="sub">' + esc(m.jumlahSoal) + ' soal</span></td>' +
        '<td>' + badge + '</td>' +
        '<td>' + btn + '</td>' +
        '</tr>';
    }).join('');

    $('view-detail').innerHTML =
      '<div class="card">' +
      '  <button class="back" id="btnBackHome">&larr; Kembali ke daftar</button>' +
      '  <h2 style="margin-top:6px">Data Peserta</h2>' + detailHtml +
      '</div>' +
      '<div class="card">' +
      '  <h2>Jadwal Mata Pelajaran</h2>' +
      '  <div class="jadwal-wrap"><table class="jadwal"><thead><tr><th>No</th><th>Hari, Tanggal</th><th>Mata Pelajaran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + jadwalRows + '</tbody></table></div>' +
      '  <div class="hint">Tombol Kerjakan aktif sesuai jadwal (toleransi ' + esc(res.toleranceDisplay || (res.toleranceMinutes + ' Menit')) + ' dari waktu selesai). Bisa dilanjutkan bila terputus.</div>' +
      '</div>';

    $('btnBackHome').addEventListener('click', function () { location.hash = '#/'; });
    $('view-detail').querySelectorAll('button[data-mid]').forEach(function (b) {
      b.addEventListener('click', function () { startExam(s.noPeserta, parseInt(b.getAttribute('data-mid'), 10), b); });
    });
  }

  // ---------- PIN ----------
  function pinOn_() { return !(INFO && INFO.pinSiswa === false); }
  function pinDialog_(onSubmit, onCancel, msg) {
    var root = $('modalRoot');
    root.innerHTML = '<div class="modal-back" role="dialog" aria-modal="true"><div class="modal">' +
      '<h3>Masukkan PIN</h3>' +
      '<p>PIN adalah tanggal lahir Anda, format <b>DDMMYYYY</b> (contoh: 05032011).</p>' +
      (msg ? '<p style="color:#b91c1c">' + esc(msg) + '</p>' : '') +
      '<input type="password" id="pinInput" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="DDMMYYYY" style="width:100%;margin:8px 0;text-align:center;letter-spacing:4px">' +
      '<label style="display:block;font-size:13px;margin-bottom:8px"><input type="checkbox" id="pinShow"> Tampilkan PIN</label><div class="m-actions"><button class="btn btn-secondary" id="pinCancel">Batal</button><button class="btn btn-primary" id="pinOk">Lanjut</button></div></div></div>';
    var inp = $('pinInput');
    function close() { root.innerHTML = ''; }
    function go() {
      var v = inp.value.replace(/\D/g, '');
      if (v.length !== 8) { inp.style.borderColor = '#b91c1c'; return; }
      close(); onSubmit(v);
    }
    $('pinOk').addEventListener('click', go);
    $('pinCancel').addEventListener('click', function () { close(); if (onCancel) onCancel(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    $('pinShow').addEventListener('change', function () { inp.type = this.checked ? 'text' : 'password'; inp.focus(); });
    inp.focus();
  }
  function startExam(nopes, mid, btn, msg) {
    if (!pinOn_()) return startExamPin_(nopes, mid, btn, '');
    if (btn) btn.disabled = true;
    pinDialog_(function (pin) { startExamPin_(nopes, mid, btn, pin); }, function () { if (btn) btn.disabled = false; }, msg);
  }

  function startExamPin_(nopes, mid, btn, pin) {
    if (btn) btn.disabled = true;
    api('mulaiUjian', [nopes, mid, pin]).then(function (res) {
      if (res && res.error) {
        if (res.error === 'submitted') {
          modal({ title: 'Tidak Dapat Dikerjakan', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn' });
        } else if (res.error === 'window') {
          var b = '<p>' + esc(res.message || 'Mapel di Luar Jadwal') + '</p>';
          if (res.hariTanggal) b += '<p class="hint">Jadwal: ' + esc(res.hariTanggal) + (res.waktu ? ', ' + esc(res.waktu) : '') + '</p>';
          else if (res.windowStart) b += '<p class="hint">Jadwal: ' + esc(new Date(res.windowStart).toLocaleString('id-ID')) + ' s/d ' + esc(new Date(res.windowEnd).toLocaleString('id-ID')) + '</p>';
          modal({ title: 'Mapel di Luar Jadwal', bodyHtml: b, icon: '!', iconType: 'warn' });
        } else if (res.error === 'pin') {
          if (btn) btn.disabled = false;
          startExam(nopes, mid, btn, res.message);
          return;
        } else if (res.error === 'pinlock' || res.error === 'pinmissing') {
          modal({ title: 'PIN', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn' });
        } else if (res.error === 'maintenance') {
          modal({ title: 'Aplikasi Sedang Dalam Perbaikan', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn' });
        } else {
          modal({ title: 'Gagal', bodyHtml: '<p>' + esc(res.message || 'Terjadi kesalahan.') + '</p>', icon: 'x', iconType: 'err' });
        }
        if (btn) btn.disabled = false;
        return;
      }
      state.pin = pin;
      location.hash = '#/ujian/' + encodeURIComponent(nopes) + '/' + mid;
    }).catch(function (err) {
      modal({ title: 'Gagal', bodyHtml: '<p>' + esc(err.message) + '</p>', icon: 'x', iconType: 'err' });
      if (btn) btn.disabled = false;
    });
  }

  // ---------- EXAM ----------
  function goExam(nopes, mid) {
    if (pinOn_() && !state.pin) { location.replace('#/siswa/' + encodeURIComponent(nopes)); return; }
    setView('exam');
    $('view-exam').innerHTML = '<div class="loading">Menyiapkan ujian...</div>';
    api('mulaiUjian', [nopes, mid, state.pin || '']).then(renderExam).catch(function (err) {
      $('view-exam').innerHTML = '<div class="card"><button class="back" id="exBack">&larr; Kembali</button><div class="error">' + esc(err.message) + '</div></div>';
      var b = $('exBack'); if (b) b.addEventListener('click', function () { location.hash = '#/siswa/' + encodeURIComponent(nopes); });
    });
  }

  function renderExam(res) {
    if (res.error) {
      if (res.error === 'submitted') modal({ title: 'Tidak Dapat Dikerjakan', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn', onOk: function () { location.hash = '#/siswa/' + encodeURIComponent(currentNopes_()); } });
      else if (res.error === 'window') modal({ title: 'Mapel di Luar Jadwal', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn', onOk: function () { history.back(); } });
      else if (res.error === 'maintenance') modal({ title: 'Aplikasi Sedang Dalam Perbaikan', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn', onOk: function () { location.hash = '#/'; } });
      else modal({ title: 'Gagal', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: 'x', iconType: 'err', onOk: function () { history.back(); } });
      return;
    }
    state.exam = res;
    state.answers = (res.answers || []).slice();
    state.hp = res.hp || '';
    state.page = 0;
    renderExamShell();
  }

  function renderExamShell() {
    var ex = state.exam, j = ex.jadwal, s = ex.siswa;
    var n = j.jumlahSoal, per = j.perHalaman || 10;
    var pages = Math.max(1, Math.ceil(n / per));
    if (state.page >= pages) state.page = pages - 1;

    var start = state.page * per, end = Math.min(n, start + per);
    var rowsHtml = '';
    for (var i = start; i < end; i++) {
      var num = i + 1, cur = state.answers[i] || '';
      var opts = ['A', 'B', 'C', 'D'].map(function (o) {
        var sel = cur === o ? ' cur' : '';
        return '<button type="button" class="ans-btn' + sel + '" data-q="' + i + '" data-o="' + o + '">' + o + '</button>';
      }).join('');
      rowsHtml += '<div class="answer-row"><div class="qnum">' + num + '.</div><div class="answer-opts">' + opts + '</div></div>';
    }

    var pagesHtml = '';
    for (var p = 0; p < pages; p++) {
      var answered = true;
      for (var k = p * per; k < Math.min(n, (p + 1) * per); k++) { if (!state.answers[k]) { answered = false; break; } }
      pagesHtml += '<button data-p="' + p + '" class="' + (p === state.page ? 'cur ' : '') + (answered ? 'answered' : '') + '">' + (p + 1) + '</button>';
    }

    var hpOptions = ['', 'Sendiri', 'Teman', 'Pengawas', 'Sekolah', 'Lainnya'].map(function (h) {
      var label = h === '' ? '-- Pilih Perangkat (HP) --' : h;
      return '<option value="' + esc(h) + '"' + (state.hp === h ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');

    $('view-exam').innerHTML =
      '<div class="exam-head">' +
      '  <div class="who"><div><b>' + esc(s.nama) + '</b></div><div>Kelas: <b>' + esc(s.kelas) + '</b></div></div>' +
      '  <div style="text-align:right"><div class="exam-mapel">' + esc(j.mapel) + '</div><div class="exam-meta">' + esc(j.jumlahSoal) + ' soal &middot; ' + pages + ' halaman</div></div>' +
      '</div>' +
      (ex.resumed ? '<div class="notice">Melanjutkan ujian yang tersimpan. Mulai: ' + esc(new Date(ex.mulai).toLocaleString('id-ID')) + '</div>' : '') +
      '<div class="card"><div class="hint" style="margin-top:0">Pilih salah satu jawaban (A, B, C, atau D) untuk tiap nomor.</div>' +
      '  <div class="answer-grid">' + rowsHtml + '</div>' +
      '  <div class="pages">' + pagesHtml + '</div>' +
      '  <div class="pager">' +
      '    <button class="btn btn-secondary" id="prevPg">&larr; Sebelumnya</button>' +
      '    <div class="info">Soal ' + (start + 1) + '-' + end + ' dari ' + n + '</div>' +
      '    <button class="btn btn-secondary" id="nextPg">Berikutnya &rarr;</button>' +
      '  </div>' +
      '</div>' +
      '<div class="card"><h2>Perangkat (HP) yang Digunakan</h2><select id="hpSelect">' + hpOptions + '</select><div class="hint">Wajib dipilih sebelum mengirim.</div></div>' +
      '<div class="sticky-actions"><div class="actions"><button class="btn btn-secondary" id="exCancel">Batal</button><button class="btn btn-primary" id="exSubmit">Kirim Jawaban</button></div></div>';

    bindExam(pages, per);
  }

  function bindExam(pages, per) {
    $('view-exam').querySelectorAll('.ans-btn').forEach(function (el) {
      el.addEventListener('click', function () {
        var qi = parseInt(el.getAttribute('data-q'), 10);
        var o = el.getAttribute('data-o');
        state.answers[qi] = (state.answers[qi] === o) ? '' : o;
        renderExamShell();
        saveProgressDebounced();
      });
    });
    $('view-exam').querySelectorAll('.pages button').forEach(function (b) {
      b.addEventListener('click', function () { state.page = parseInt(b.getAttribute('data-p'), 10); renderExamShell(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    });
    $('prevPg').addEventListener('click', function () { if (state.page > 0) { state.page--; renderExamShell(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    $('nextPg').addEventListener('click', function () { if (state.page < pages - 1) { state.page++; renderExamShell(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    var hpSel = $('hpSelect');
    if (hpSel) {
      hpSel.addEventListener('change', function () {
        state.hp = hpSel.value;
        saveProgressDebounced();
      });
    }
    $('exCancel').addEventListener('click', function () {
      modal({ title: 'Batal Mengerjakan?', bodyHtml: '<p>Jawaban yang sudah dipilih akan tersimpan dan dapat dilanjutkan nanti.</p>', okText: 'Ya, keluar', cancelText: 'Tetap di sini', onOk: function () { location.hash = '#/siswa/' + encodeURIComponent(state.exam.siswa.noPeserta); } });
    });
    $('exSubmit').addEventListener('click', submitExam);
  }

  var saveTimer = null;
  function saveProgressDebounced() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!state.exam) return;
      api('saveProgress', [state.exam.siswa.noPeserta, state.exam.jadwal.index, state.answers, state.hp]);
    }, 800);
  }

  function submitExam() {
    var ex = state.exam;
    var unanswered = [];
    for (var i = 0; i < ex.jadwal.jumlahSoal; i++) if (!state.answers[i]) unanswered.push(i + 1);
    if (unanswered.length) {
      modal({ title: 'Masih Ada Soal Kosong', bodyHtml: '<p>Nomor yang belum dijawab: <b>' + unanswered.join(', ') + '</b></p><p>Lengkapi semua soal sebelum mengirim.</p>', icon: '!', iconType: 'warn', okText: 'OK' });
      return;
    }
    if (!state.hp) {
      modal({ title: 'Pilih Perangkat', bodyHtml: '<p>Silakan pilih HP yang digunakan sebelum mengirim.</p>', icon: '!', iconType: 'warn', okText: 'OK' });
      return;
    }
    modal({
      title: 'Kirim Jawaban?',
      bodyHtml: '<p>Jawaban tidak dapat diubah setelah dikirim.</p>',
      okText: 'Kirim', cancelText: 'Batal',
      onOk: function () {
        $('exSubmit').disabled = true;
        api('submitUjian', [ex.siswa.noPeserta, ex.jadwal.index, state.answers, state.hp]).then(function (res) {
          if (res && res.error) {
            if (res.error === 'incomplete') modal({ title: 'Masih Ada Soal Kosong', bodyHtml: '<p>Nomor belum dijawab: <b>' + (res.unanswered || []).join(', ') + '</b></p>', icon: '!', iconType: 'warn', okText: 'OK' });
            else if (res.error === 'submitted') modal({ title: 'Tidak Dapat Dikirim', bodyHtml: '<p>' + esc(res.message) + '</p>', icon: '!', iconType: 'warn', okText: 'OK', onOk: function () { location.hash = '#/siswa/' + encodeURIComponent(ex.siswa.noPeserta); } });
            else modal({ title: 'Gagal', bodyHtml: '<p>' + esc(res.message || 'Terjadi kesalahan.') + '</p>', icon: 'x', iconType: 'err' });
            $('exSubmit').disabled = false;
            return;
          }
          var scoreHtml = '';
          if (typeof res.score === 'number' && res.score !== null) {
            scoreHtml = '<p style="font-size:18px;font-weight:700;color:#0a7f45;margin:12px 0">Nilai Anda: ' + res.score + '</p>';
          } else {
            scoreHtml = '<p style="font-size:13px;color:#b45309;margin:12px 0">Kunci jawaban belum tersedia. Nilai akan ditampilkan setelah kunci diinput oleh pengawas.</p>';
          }
          modal({ title: 'Terkirim', bodyHtml: '<p>Jawaban Anda telah dikirim pada ' + esc(res.selesai) + '.</p>' + scoreHtml + '<p>Anda dapat menutup halaman ini.</p>', icon: 'v', iconType: 'ok', okText: 'Selesai', onOk: function () { location.hash = '#/siswa/' + encodeURIComponent(ex.siswa.noPeserta); } });
        }).catch(function (err) {
          modal({ title: 'Gagal', bodyHtml: '<p>' + esc(err.message) + '</p>', icon: 'x', iconType: 'err' });
          $('exSubmit').disabled = false;
        });
      }
    });
  }

  // ---------- REKAP PSAS ----------
  var btnRekap = $('btnRekap');
  if (btnRekap) btnRekap.addEventListener('click', function () { location.hash = '#/rekap'; });
  function pressHome_() {
    if (location.hash === '' || location.hash === '#/' || location.hash === '#') { goHome(); window.scrollTo(0, 0); }
    else location.hash = '#/';
  }
  var headerHome = $('headerHome');
  if (headerHome) {
    headerHome.addEventListener('click', pressHome_);
    headerHome.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pressHome_(); } });
  }
  function goRekap() {
    setView('rekap');
    var box = $('view-rekap');
    box.innerHTML = '<div class="loading">Memuat rekap...</div>';
    api('getRekapPublik').then(renderRekap).catch(function (err) {
      box.innerHTML = '<div class="card"><button class="back" onclick="location.hash=\'#/\'">&larr; Kembali</button><div class="error">Gagal memuat rekap: ' + esc(err.message) + '</div></div>';
    });
  }
  function renderRekap(data) {
    var box = $('view-rekap');
    if (!data || !data.perGrade) { box.innerHTML = '<div class="card">Belum ada data rekap.</div>'; return; }
    if (data.cekRekapKirim === false && data.cekRekapNilai === false) {
      box.innerHTML = '<div class="card"><button class="back" onclick="location.hash=\'#/\'">&larr; Kembali</button><div class="hint">Rekap PSAS sedang dinonaktifkan.</div></div>';
      return;
    }
    if (data.cekRekapKirim === false && REKAP_TAB !== 'nilai') REKAP_TAB = 'nilai';
    if (data.cekRekapNilai === false && REKAP_TAB === 'nilai') REKAP_TAB = 'kirim';
    REKAP_LAST = data;
    var html = rekapTabsHtml_() + '<div class="rekap-head"><h2>REKAP PSAS</h2><div class="rekap-stats">' +
      '<div class="rekap-stat">Total Siswa<b>' + esc(String(data.totalSiswa)) + '</b></div>' +
      '<div class="rekap-stat">Total Submit<b>' + esc(String(data.totalSubmit)) + '</b></div>' +
      '<div class="rekap-stat">Tingkat<b>' + esc((data.grades || []).join(', ')) + '</b></div></div></div>';
    (data.grades || []).forEach(function (g) {
      var pg = data.perGrade[g];
      if (!pg) return;
      html += '<div class="rekap-grade-title">Tingkat ' + esc(g) + ' &mdash; ' + esc(String(pg.classes.length)) + ' kelas &middot; ' + esc(String(pg.totalSiswa)) + ' siswa</div>';
      if (REKAP_TAB === 'nilai') {
        html += buildNilaiTable_(pg);
      } else {
        html += buildPivotTable_(pg, data, 'done', 'Jumlah Sudah Mengerjakan', 'blue');
        html += buildPivotTable_(pg, data, 'pending', 'Jumlah Belum Mengerjakan', 'red');
      }
    });
    box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('[data-rtab]'), function (b) {
      b.addEventListener('click', function () {
        REKAP_TAB = b.getAttribute('data-rtab');
        renderRekap(REKAP_LAST);
        window.scrollTo(0, 0);
      });
    });
  }
  var REKAP_TAB = 'kirim';
  var REKAP_LAST = null;
  function rekapTabsHtml_() {
    var d = REKAP_LAST || {};
    return '<div class="rekap-tabs">' +
      (d.cekRekapKirim === false ? '' : '<button type="button" data-rtab="kirim" class="' + (REKAP_TAB !== 'nilai' ? 'on' : '') + '">Rekap Kirim</button>') +
      (d.cekRekapNilai === false ? '' : '<button type="button" data-rtab="nilai" class="' + (REKAP_TAB === 'nilai' ? 'on' : '') + '">Rekap Nilai</button>') + '</div>';
  }
  function fmtNilai_(n) { return String(Math.round(n * 100) / 100).replace('.', ','); }
  function buildNilaiTable_(pg) {
    var mapels = pg.mapels || [], siswa = pg.siswa || [];
    if (!mapels.length || !siswa.length) return '<div class="card"><div class="rekap-pivot-title">Tingkat ' + esc(pg.tingkat) + ' <span class="desc">(tidak ada data)</span></div></div>';
    var cols = mapels.map(function () { return []; });
    var avgs = [];
    var html = '<div class="card"><div class="rekap-pivot-title">Nilai Tingkat ' + esc(pg.tingkat) + '</div><div class="rekap-wrap"><table class="rekap"><thead><tr><th>Nama</th><th>Kelas</th>';
    mapels.forEach(function (m) { html += '<th>' + esc(m) + '</th>'; });
    html += '<th>Rata-rata</th></tr></thead><tbody>';
    siswa.forEach(function (s) {
      var sum = 0, n = 0;
      html += '<tr><td class="cls">' + esc(s.nama) + '</td><td>' + esc(s.kelas) + '</td>';
      mapels.forEach(function (m, i) {
        var v = s.nilai[i];
        if (v == null) { html += '<td class="empty">-</td>'; return; }
        html += '<td>' + fmtNilai_(v) + '</td>';
        sum += v; n++; cols[i].push(v);
      });
      if (n) { var a = sum / n; avgs.push(a); html += '<td><b>' + fmtNilai_(a) + '</b></td>'; }
      else html += '<td class="empty">-</td>';
      html += '</tr>';
    });
    cols.push(avgs);
    function stat(fn) { return cols.map(function (c) { return c.length ? '<td>' + fmtNilai_(fn(c)) + '</td>' : '<td class="empty">-</td>'; }).join(''); }
    var avg = function (c) { return c.reduce(function (a, b) { return a + b; }, 0) / c.length; };
    var sd = function (c) { var m = avg(c); return Math.sqrt(c.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / c.length); };
    html += '</tbody><tfoot>' +
      '<tr><td colspan="2">Rata-rata</td>' + stat(avg) + '</tr>' +
      '<tr><td colspan="2">Maksimum</td>' + stat(function (c) { return Math.max.apply(null, c); }) + '</tr>' +
      '<tr><td colspan="2">Minimum</td>' + stat(function (c) { return Math.min.apply(null, c); }) + '</tr>' +
      '<tr><td colspan="2">St. Deviasi</td>' + stat(sd) + '</tr>' +
      '</tfoot></table></div></div>';
    return html;
  }
  function buildPivotTable_(pg, data, type, title, colorClass) {
    var mapels = pg.mapels || [];
    if (!mapels.length) return '<div class="card"><div class="rekap-pivot-title">' + esc(title) + ' <span class="desc">(tidak ada mapel)</span></div></div>';
    var html = '<div class="card"><div class="rekap-pivot-title">' + esc(title) + '</div>';
    html += '<div class="rekap-wrap"><table class="rekap"><thead><tr><th>Kelas</th>';
    mapels.forEach(function (m) { html += '<th>' + esc(m) + '</th>'; });
    html += '</tr></thead><tbody>';
    var totals = {};
    mapels.forEach(function (m) { totals[m] = 0; });
    pg.classes.forEach(function (k) {
      var rowTotal = 0;
      html += '<tr><td class="cls">' + esc(k) + '</td>';
      mapels.forEach(function (m) {
        var done = data.done[k + '|' + m] || 0;
        var siswa = data.classTotals[k] || 0;
        var val = type === 'done' ? done : Math.max(0, siswa - done);
        rowTotal += val;
        totals[m] += val;
        // cell merah jika ada angkanya, putih (plain) jika "-"
        var cellClass = colorClass;
        var cellText = String(val);
        if (siswa === 0 || val === 0) {
          cellClass = 'plain';
          cellText = '-';
        }
        html += '<td class="' + cellClass + '">' + cellText + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody><tfoot><tr><td>TOTAL</td>';
    var grand = 0;
    mapels.forEach(function (m) { html += '<td>' + totals[m] + '</td>'; grand += totals[m]; });
    html += '</tr></tfoot></table></div></div>';
    return html;
  }

  // ---------- Back to top ----------
  var toTop = $('toTop');
  window.addEventListener('scroll', function () {
    if (window.pageYOffset > 400) toTop.classList.add('show'); else toTop.classList.remove('show');
  }, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  // ---------- INIT ----------
  api('getInfo').then(function (info) {
    INFO = info || {};
    if (info.title) $('hTitle').textContent = info.title;
    if (info.subtitle) $('hSub').textContent = info.subtitle;
    if (info.sekolah) $('hSekolah').textContent = info.sekolah;
    document.title = (info.title || 'LJO') + ' - ' + (info.subtitle || '');
    if (info.cekRekapKirim === false && info.cekRekapNilai === false && $('btnRekap')) $('btnRekap').classList.add('hidden');
    route();
  }).catch(function () {
    route();
  });
})();
