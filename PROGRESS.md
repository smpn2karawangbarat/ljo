# PROGRESS - LJO (Lembar Jawaban Online)

Catatan progres, riwayat keputusan, dan handover untuk melanjutkan proyek dengan model AI / developer lain.

Terakhir diperbarui: Sesi 10 (LJO V.2.8 - PIN siswa, deployment @19).

> **PEMBACA BARU (AI/developer): baca dulu `#1.PENTING-BACA-DULU.md`.** Struktur folder terbaru: `gas/` (backend+UI GAS), `docs/` (frontend GitHub Pages, jangan di-rename), `tools-data/` (skrip Python + data siswa, tidak masuk Git).

---

## 1. Status Ringkas

| Area | Status |
|---|---|
| Web App live (`/exec`, ditanam di Google Sites) | BERJALAN (V.2.1) |
| Branding LJO dari sheet INFO | BERJALAN |
| Filter Tingkat -> Kelas -> Siswa + autocomplete | BERJALAN |
| Detail Siswa (10 kolom) | BERJALAN |
| Tabel Jadwal + status + tombol aksi | BERJALAN |
| Format tanggal Indonesia (`Senin, 7 Des 2026`) | BERJALAN |
| Format waktu WIB (`07.00 - 08.30 WIB`) | BERJALAN |
| Toleransi dinamis dari `INFO!A5:C5` | BERJALAN |
| Validasi window + modal Luar Jadwal | BERJALAN |
| Anti-dobel + modal Sudah Mengerjakan | BERJALAN |
| Ujian A/B/C/D berpaginasi + resume | BERJALAN |
| HP wajib + validasi soal kosong | BERJALAN |
| Submit ke REKAP | BERJALAN |
| Teks soal | TIDAK DIPERLUKAN (input dari kertas) |
| Score / penilaian | BELUM (fitur berikutnya) |

Deployment aktif: `@19` (ID `AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w`). ID lama `AKfycbzpLS6d...` sudah tidak dipakai.

---

## 2. Tujuan Aplikasi (PENTING - jangan salah paham)

LJO = **digitalisasi lembar jawaban ujian manual (kertas)**, BUKAN ujian online.

1. Siswa mengerjakan ujian **di kertas**.
2. HP dikumpulkan, dibagikan setelah ujian selesai.
3. Siswa membuka LJO di HP, memilih namanya, memindahkan jawaban dari kertas (A/B/C/D per nomor).
4. Kirim -> `REKAP` untuk diperiksa/direkap guru.
5. Penilaian (Score) menyusul di fitur berikutnya.

Implikasi: **tidak perlu menampilkan teks soal** dan **tidak perlu sheet soal**. Backlog "teks soal" di sesi sebelumnya sudah dibatalkan.

---

## 3. Kronologi Pekerjaan

### Sesi 1 - Inisialisasi & koneksi (era PSAS)
- Workspace `D:\App\PSAS` sudah berisi proyek clasp. `clasp` v3.4.1; login `smpnduakarawangbarat@gmail.com`.
- `clasp push` pertama GAGAL: "User has not enabled the Apps Script API". Solusi: aktifkan API di https://script.google.com/home/usersettings.

### Sesi 2 - PSAS v1 (pre-fill Google Form)
- Filter kelas, daftar siswa, 11 link mapel pre-fill ke Google Form. Deploy `@1`.
- MASALAH akses: `clasp deploy` tidak menerapkan `webapp.access`. Solusi: set manual (Execute as: Me, Who has access: Anyone).

### Sesi 3 - PSAS v2 (filter tingkat + autocomplete)
- `getTingkat()` dari KLS (`7.A` -> `7`); `searchSiswa` + autocomplete. Deploy `@2`.

### Sesi 4 - PSAS v3 (UI/UX mobile-first)
- Rewrite `Index.html`: sticky header, safe-area, target sentuh, input 16px, back-to-top. Deploy `@3`.

### Sesi 5 - LJO V.2 (rebuild: lepas dari Google Form)
- Branding LJO dari `INFO`; sheet baru `JADWAL`, `INFO`, `REKAP`.
- Detail Siswa 10 kolom + tabel jadwal; validasi window; anti-dobel; resume; ujian A/B/C/D berpaginasi; pilih HP; submit ke REKAP.
- Identitas & dedup = NO-PESERTA; tanpa device lock (multi-siswa per perangkat).
- Deploy `@4`. Catatan: `clasp push` sempat timeout 30 dtk; retry -> "already up to date" (berhasil).

### Sesi 6 - LJO V.2.1 (format WIB + toleransi dinamis)
Permintaan user: format tanggal Indonesia, waktu WIB, dan toleransi dibaca dari `INFO` baris 5 (`Toleransi:` | angka | satuan `Menit/Jam/Hari`).

Perubahan `Kode.js`:
- `toDate_()` menangani Date object, string `d-m-yy`/`d/m/yyyy`, dan serial number.
- `formatTanggalIndo_()` -> `Senin, 7 Des 2026` (hari & bulan Indonesia).
- `parseTimeRange_()` / `formatWaktuRange_()` -> `07.00 - 08.30 WIB`; mendukung `07.00-08.30`, tanda hubung unicode, dan satu jam.
- `getInfo()` membaca `A5/B5/C5`; satuan `Menit` (x1), `Jam` (x60), `Hari` (x1440); fallback 120 menit. Petunjuk bergeser ke baris 6+.
- `getToleranceMs_()` dipakai `mulaiUjian` & `getDetailLengkap` (toleransi dinamis).
- Respons error `window` menyertakan `hariTanggal` & `waktu` terformat.
- Ditambah `debugJadwal()` dan `debugInfo()` untuk diagnosa.

Perubahan `Index.html`:
- Hint di halaman detail memakai `toleranceDisplay` dari INFO.
- Modal "Mapel di Luar Jadwal" menampilkan jadwal terformat.
- Dua perbaikan sebelumnya: `startExam(nopes, mid, btn)` tanpa global `event`; helper `currentNopes_()`.
- Deploy `@5` dengan deskripsi "LJO V.2.1 - format tanggal/waktu WIB + toleransi dari INFO".

### Sesi 7 - LJO V.2.2 (layout jawaban + KUNCI + ketahanan beban)
Permintaan user: (a) ubah layout opsi A/B/C/D agar nomor soal = baris dan opsi = kolom dengan gaya tombol seperti pagination; (b) hapus kalimat instruksi per soal, simpan sekali di atas; (c) pindahkan pagination + Sebelumnya/Berikutnya ke atas bagian HP; (d) HP jadi Select Option; (e) sheet `KUNCI` terpisah dengan kolom NO, KODE MAPEL, TINGKAT, MATA PELAJARAN, KUNCI; (f) kolom `KODE MAPEL` ditambahkan di JADWAL (kolom H); (g) konversi data kunci ke CSV; (h) analisis kuota GAS untuk 1.285 siswa.

Perubahan `Kode.js`:
- `CONFIG.SHEET.KUNCI = 'KUNCI'`.
- `getJadwal()` membaca kolom `KODE MAPEL` dan mengembalikan `kodeMapel`.
- Fungsi baru `getKunciMap_()` (index by `KODE|TINGKAT`) dan `parseKunci_()` (pipe-delimited; baris multi-jawaban seperti `A+B+C` ditolak -> di-skip).
- **Caching**: `getSubmittedMapels_()` memakai `CacheService` (TTL 60 detik) + fungsi `clearSubmittedCache_(nopes)` yang dipanggil setelah submit sukses. Ini mencegah pembacaan REKAP berulang saat ribuan baris menumpuk.
- **`waitLock` submit dinaikkan 30s -> 60s** dan pesan sibuk lebih jelas ("Tunggu sebentar lalu klik Kirim lagi"). Alasan: 1.285 siswa, pengiriman serentak di akhir jam.
- Perbaikan: baris `var iKode` duplikat di `getJadwal` dihapus.

Perubahan `Index.html`:
- CSS baru `.answer-grid` / `.answer-row` / `.answer-opts .ans-btn` â€” tombol A/B/C/D bergaya sama dengan tombol pagination (`.pages button`), nomor soal sebagai baris kiri, opsi sebagai 4 kolom.
- `renderExamShell` dirombak: instruksi dipindah sekali di atas grid, grid jawaban dalam kartu, pagination + tombol Sebelumnya/Berikutnya di atas kartu HP, HP memakai `<select id="hpSelect">`.
- `bindExam`: handler `.ans-btn` (klik ulang = batal pilih) dan `change` pada `#hpSelect`.

Data:
- `KUNCI.csv` dibuat (33 baris = 11 mapel x 3 tingkat). Pemetaan: PAI, PPS, BIN, SBP (Prakarya), IPA, SUN, IPS, ING, PJK, MTK, INF. SENI MUSIK/TARI/RUPA dilewati sesuai instruksi. Bahasa Sunda tingkat 8 & 9 masih berisi multi-jawaban sehingga **baris itu di-skip** oleh `parseKunci_()` sampai dikoreksi.
- Deploy `@6` dengan deskripsi "LJO V.2.2 - layout jawaban + sheet KUNCI + cache + waitLock 60s".

---

### Sesi 8 - LJO V.2.3 (mode perbaikan + rapikan folder + dokumentasi)
Permintaan user: (a) baca `INFO` baris 6 (`Aplikasi Aktif:` | `Ya`/`Tidak`); `Tidak` -> card info tetap ada tanpa nama siswa/petunjuk, tampil pesan perbaikan; `Ya` -> normal; (b) commit, push GitHub, `clasp push`, deploy ke ID yang sama; (c) perbarui dokumentasi, rapikan folder.

Perubahan `gas/Kode.js`:
- `getInfo()` menambah `aplikasiAktif` (default true). Baris 6 dibaca bila A6 mengandung `aplikasi aktif`; nonaktif jika B6 = tidak/false/0/no/nonaktif/mati. Petunjuk tambahan mulai baris 7 bila label ada.
- `mulaiUjian` menolak mulai baru saat nonaktif (error `maintenance`), diletakkan SETELAH blok resume. `submitUjian` sengaja tidak diblokir (keputusan user: saat itu tidak ada siswa mengerjakan; rekomendasi menjaga jawaban).

Perubahan `gas/Index.html`:
- Card `maintCard` (pesan perbaikan), `filterCard`/`searchCard` disembunyikan saat nonaktif; petunjuk hanya saat aktif; data tingkat/kelas tidak dimuat saat nonaktif.
- Modal khusus error `maintenance` di `startExam` dan `renderExam`.

Git/Deploy:
- Commit `f214696` (termasuk `deploy.bat`, `package.json`), push ke `main`.
- `clasp push --force` (3 file), `clasp deploy` ID baru -> `@9`.
- Akses diset Anyone oleh user.

Rapikan folder:
- Skrip `_*.py`, 2 xlsx, `KUNCI.csv`, `LAPORAN_IMPOR_REKAP.md` dipindah ke `tools-data/` (lokal saja; di-ignore Git).
- `docs/` TIDAK di-rename ke `app/` karena GitHub Pages hanya menyajikan dari root atau `/docs`.
- `docs/index.html` sudah memakai ID deployment baru.
- Dokumen baru: `#1.PENTING-BACA-DULU.md`.

Frontend GitHub Pages (`docs/`) disamakan dengan GAS (commit `5e76dbc`):
- `docs/app.js`: card `maintCard`, `filterCard`/`searchCard` disembunyikan saat nonaktif, petunjuk hanya saat aktif, data tingkat/kelas tidak dimuat saat nonaktif, modal khusus error `maintenance` di `startExam` dan `renderExam`.
- `docs/style.css`: gaya `.maintenance-card`.
- Tidak butuh `clasp push`/deploy; cukup commit + push (Pages tayang 1-2 menit).
- ATURAN: ada DUA frontend (`gas/Index.html` dan `docs/`), keduanya memanggil URL `/exec` yang sama. Setiap perubahan fitur UI harus dibuat di KEDUANYA.

`Index.html` di root (sisa lama, memuat `docs/style.css` dan `docs/app.js`) DIHAPUS atas persetujuan user.

Catatan terbuka: uji manual mode perbaikan di kedua frontend belum dilakukan (ubah `INFO!B6` ke `Tidak`/`Ya`, hard refresh Incognito); riwayat @7 dan @8 tidak tercatat.

### Sesi 9 - REKAP PSAS (halaman rekap pivot per tingkat)
Permintaan user: tombol "REKAP PSAS" di kanan judul header; halaman rekap berdasarkan sheet `REKAP` dengan tabel pivot (baris = kelas, kolom = mapel). Pivot 1 = jumlah SUDAH mengerjakan (font biru), pivot 2 di bawahnya = jumlah BELUM mengerjakan (font merah). Dibagi per tingkat. Border tabel harus terlihat; sel kosong ditandai merah muda.

Perubahan `gas/Kode.js`:
- Action API baru `getRekapPublik` di `API_ACTIONS_`.
- Fungsi `getRekapPublik()`: membaca REKAP (kolom dicari lewat header), total siswa per kelas dari DATA-PESERTA, daftar mapel dari JADWAL (agar mapel yang belum dikerjakan tetap tampil) ditambah mapel dari REKAP. Mengembalikan `classes, mapels, done ('kelas|mapel' -> jumlah), classTotals, grades, perGrade, totalSiswa, totalSubmit`. `rows` hanya dipakai di server dan TIDAK dikirim ke klien.
- Helper `fmtRekapCell_()` (Date -> yyyy-MM-dd HH:mm:ss).
- PRIVASI: endpoint publik tanpa login, jadi respons hanya berisi agregat (jumlah per kelas/mapel). Nama, nopes, score, waktu, jawaban, dan HP tidak dikirim. Frontend memeriksa `data.perGrade` (bukan `data.rows`).

Perubahan frontend (dibuat di KEDUANYA sesuai aturan dua frontend):
- `gas/Index.html` dan `docs/index.html`: tombol `#btnRekap` (kelas `header-btn`) di kiri-atas blok judul, container `#view-rekap`, header dibungkus `.header-text`.
- `gas/Index.html` dan `docs/app.js`: route `#/rekap`, `setView` menambah 'rekap', `goRekap`, `renderRekap`, `buildPivotTable_`. GAS memakai `google.script.run.getRekapPublik()`, GitHub Pages memakai `api('getRekapPublik')`.
- CSS di `gas/Index.html` dan `docs/style.css`: `.header-btn`, `.rekap-*`, `table.rekap` (border 1px terlihat, header biru tua, baris TOTAL), `td.blue` (biru), `td.red` (merah), `td.empty` (merah muda).
- Perilaku sel: siswa kelas = 0 tampil `-` (merah muda); nilai 0 tampil `0` (merah muda), termasuk pada pivot Belum bila semua siswa sudah mengerjakan. Ada baris dan kolom TOTAL.
- Kolom mapel sama untuk semua tingkat (diambil dari JADWAL). Keputusan user: memang disamakan di semua tingkat.

Perbaikan: `docs/style.css` sempat berisi blok CSS REKAP tiga kali (penulisan berulang oleh AI sebelumnya); dua salinan dihapus, tersisa satu.

Perubahan terpisah (bukan bagian REKAP PSAS): `gas/tools.gs` ditulis ulang. Alat impor PSAS -> REKAP (awalan `T_`, menu 'Cek PSAS') diganti alat impor dari LINK PUBLIK SIM Sekolah (awalan `P_`, Supabase RPC `public_assessment_results`; sheet laporan `PUBLIK_LAPORAN`, `PUBLIK_BARU`, `PUBLIK_TANPA_PESERTA`). Fungsi lama sudah tidak ada. Catatan: file ini memuat URL dan key Supabase (publishable); pastikan aman jika repo dipublikasikan.

Keputusan user: `gas/tools.gs` di-commit apa adanya. Langkah deploy: `clasp push --force`, `deploy.bat` (ID sama), set akses Anyone, uji Incognito di `gas/` dan `docs/` (`#/rekap`), lalu commit + `git push origin main`.

### Sesi 9b - LJO V.2.5 (revisi REKAP PSAS: dua tab)
Permintaan user: (a) tombol REKAP PSAS di kanan header; (b) dua tab sticky: "Rekap Kirim" dan "Rekap Nilai"; (c) Rekap Kirim: angka 0 diganti strip `-` (pivot Sudah dan Belum, sel merah muda), kolom TOTAL di kanan dihapus; (d) Rekap Nilai: baris = semua siswa, kolom = mapel, nilai = score, belum kirim `-` merah muda, satu tabel per tingkat, kolom Rata-rata di kanan, baris bawah Rata-rata/Maksimum/Minimum/St. Deviasi; (e) hapus keterangan legenda dan keterangan font di judul tabel.

Perubahan:
- `gas/Kode.js`: `perGrade[t].siswa` = daftar `{nama, kelas, nilai[]}` (nilai searah `mapels`, `null` bila belum ada score). Nilai dicocokkan di server lewat nopes+mapel; nopes TIDAK dikirim. Catatan privasi: endpoint publik kini membawa nama siswa dan nilainya (kebutuhan fitur Rekap Nilai).
- `gas/Index.html`, `docs/app.js`, `docs/index.html`, `docs/style.css`: tab (`.rekap-tabs`, sticky `top: 60px`), `buildNilaiTable_`, `rekapTabsHtml_`, strip untuk nol, tanpa total, tombol di kanan.
- St. Deviasi memakai rumus populasi. Rata-rata siswa = rata-rata mapel yang sudah ada nilainya. Score kosong di REKAP tampil `-`.

Deploy: @11 (ID sama).

### Sesi 9c - LJO V.2.6 (ikon Home)
Masalah: setelah membuka REKAP PSAS, pengguna tidak bisa kembali ke halaman LJO tanpa mengedit URL. Perbaikan: tombol ikon rumah (`#btnHome`, kelas `home-btn`) di samping judul LJO pada header, di kedua frontend. Klik -> `#/` (jika sudah di home, `goHome()` dan scroll ke atas). Perubahan: `gas/Index.html`, `docs/index.html`, `docs/app.js`, `docs/style.css` (`.title-row`, `.home-btn`). Deploy: @12 (ID sama).

### Sesi 10 - LJO V.2.7 (sheet INFO tabel Key/Value/Satuan + flag + guard link langsung)
Permintaan user: sheet INFO dipakai sebagai tabel (header Key, Value, Satuan; kolom C hanya satuan Toleransi), Petunjuk satu sel Ctrl+Enter, flag frontend docs/gas, flag Cek Rekap Kirim/Nilai (On/Off), dan link langsung `#/siswa/...` tidak boleh terbuka saat Aplikasi Aktif = Tidak.

Perubahan:
- `gas/Kode.js`: `getInfo()` dan `getKelasInfo()` membaca INFO lewat LABEL kolom A (`readInfoMap_`), bukan nomor baris. Field baru: `frontendDocs`, `frontendGas`, `cekRekapKirim`, `cekRekapNilai`. Nama Applikasi Web dipecah `Judul - Sub judul`. Petunjuk dipecah per newline. Nilai nonaktif: tidak/false/0/no/nonaktif/mati/off; label tidak ada = aktif. Cache getInfo 60 detik.
- Guard server: `getDetailLengkap` kini mengembalikan error `maintenance` saat nonaktif (sebelumnya hanya `mulaiUjian`). `getRekapPublik` tidak mengirim data done/nilai bila flag Off.
- `docs/app.js` dan `gas/Index.html`: router mengalihkan `#/siswa` dan `#/ujian` ke Home saat nonaktif; pesan "Halaman Ini Dinonaktifkan" bila flag frontend Tidak; tab rekap mengikuti flag; tombol REKAP PSAS disembunyikan bila kedua cek Off.
- Akar masalah link langsung: `route()` frontend docs tidak memeriksa `aplikasiAktif` untuk rute `siswa`/`ujian`, dan server hanya memblokir `mulaiUjian`.
- Link langsung di GAS: tidak berfungsi karena halaman GAS berjalan di iframe sandbox (googleusercontent), sehingga `location.hash` URL luar tidak terbaca. Opsi nanti (DITUNDA): parameter query `?nopes=...` dibaca `doGet` lalu diteruskan ke halaman.

Deploy: @17 (ID sama).

### Sesi 10b - LJO V.2.8 (PIN siswa)
Permintaan user: PIN keamanan saat siswa klik Kerjakan/Lanjutkan, referensi tanggal lahir kolom P `LAHIR` format `DDMMYYYY`.
- `gas/Kode.js`: kolom `LAHIR` dibaca di `pesertaCtx_`; `pinFromLahir_` menormalkan ke DDMMYYYY; `cekPin_` dipanggil di `mulaiUjian(nopes, mapelIndex, pin)` (berlaku Kerjakan dan Lanjutkan). Kunci 5x salah / 5 menit lewat CacheService (`LJO_PINFAIL_<nopes>`). Saklar INFO `PIN Siswa:` On/Off (default On).
- `docs/app.js` dan `gas/Index.html`: dialog PIN (`pinDialog_`), PIN hanya di memori (`state.pin`), `goExam` tanpa PIN dialihkan ke profil.
- Perbaikan terkait: kunci cache diganti `LJO_INFO_V2` dan `LJO_KELAS_INFO_V2` agar cache lama (baris tetap) tidak terbaca kode baru.
- Catatan: `getDetailLengkap` (profil) belum meminta PIN; PIN hanya melindungi mulai/lanjut ujian.

Deploy: @19 (ID sama; digabung dengan penyempurnaan sesi 10c).

### Sesi 10c - LJO V.2 Implementasi PIN (penyempurnaan)
- `gas/Kode.js`: `pinFromLahir_` kini juga membaca teks tahun-di-depan dengan pemisah `-`, `/` atau `.` (contoh `2014-07-17`, `2014/07/17`, `2014.7.5` menjadi `17072014`, `17072014`, `05072014`).
- `docs/app.js` dan `gas/Index.html`: dialog PIN diberi checkbox "Tampilkan PIN" (kolom beralih `password`/`text`) supaya siswa tidak salah ketik dan menghabiskan jatah 5 percobaan.

Deploy: @19 (ID sama).

## 4. Keputusan Desain Penting

1. **LJO = input jawaban dari kertas.** Tidak ada teks soal, tidak ada sheet soal.
2. **Satu nomor = satu soal**, opsi A/B/C/D, disimpan `A|B|C|...`.
3. **Waktu server** untuk validasi dan pencatatan Mulai/Selesai.
4. **Identitas = NO-PESERTA** (URL, dedup REKAP, lookup).
5. **Tanpa device lock**: perangkat boleh bergantian; identitas dari nama/no peserta.
6. **Resume** di PropertiesService (`LJO_PROGRESS_<nopes>`).
7. **Toleransi dinamis** dari INFO, fallback 120 menit.
8. **URL `/exec` stabil**: selalu deploy dengan `--deploymentId` yang sama.
9. **Format tampilan**: tanggal Indonesia, waktu `WIB`.
10. **Score kosong** di REKAP (fitur berikutnya).

---

## 5. Gotcha / Jebakan

- `clasp deploy` MERESET akses deployment ke default. Set ulang **Anyone** setelah deploy, uji Incognito. **URL tetap.**
- `clasp push` butuh Apps Script API aktif.
- `clasp push` bisa timeout 30 dtk walau berhasil; retry menjawab "already up to date".
- Browser cache HTML lama; verifikasi via Incognito / hard refresh.
- Script standalone tanpa `SPREADSHEET_ID` -> error jelas di `ss_()`.
- Tool tulis file gagal pada karakter unicode/emoji tertentu (surrogate); dokumentasi ASCII-only.
- **JANGAN** archive/buat New deployment/hapus deployment -> URL `/exec` berubah dan embed Google Sites rusak.
- Jika `WAKTU` di JADWAL berupa Date object dengan jam tidak lazim (mis. `07.00 - 21.30`), jalankan `debugJadwal()` untuk melihat tipe & nilai mentah; perbaiki format sel.
- Format tanggal yang didukung: Date object, `7-12-26`, `7/12/2026`. Format lain -> tampil apa adanya dan window mungkin tidak valid.

---

## 6. Peta Kode (untuk melanjutkan)

### `Kode.js` (server)
- `CONFIG`, `REKAP_HEADERS`.
- Util: `pad2_`, `fmtDT_`, `norm_`, `naturalSort_`, `tingkatOf_`, `findCol_`.
- Date/Time: `toDate_`, `formatTanggalIndo_`, `parseTimeRange_`, `formatWaktuRange_`.
- Spreadsheet: `ss_`, `sheet_`, `readTable_`.
- `doGet(e)` (ALLOWALL).
- INFO: `getInfo`, `getToleranceMs_`.
- Peserta: `pesertaCtx_`, `siswaFromRow_`, `getTingkat`, `getKelas`, `getSiswa`, `searchSiswa`, `getSiswaByNopes_`.
- Jadwal: `getJadwal`.
- REKAP: `rekapSheet_`, `getSubmittedMapels_`.
- Progress: `progressKey_`, `getProgress_`, `setProgress_`, `clearProgressMapel_`, `normalizeAnswers_`.
- Ujian: `getDetailLengkap`, `mulaiUjian`, `saveProgress`, `submitUjian`.
- Debug/Test: `debugJadwal`, `debugInfo`, `testInfo`, `testJadwal`, `testDetail`.

### `Index.html` (client SPA)
- Router: `route`, `setView`, `goHome`, `goDetail`, `goExam`, `currentNopes_`.
- State: `INFO`, `state`.
- Modal: `modal(opts)`.
- Home: `renderInfoCard`, `loadTingkat`, `loadKelas`, `loadSiswa`, `doSearch`, `renderAc`, autocomplete.
- Detail: `renderDetail` (10 kolom, tabel jadwal, status badge, tombol).
- Mulai: `startExam(nopes, mid, btn)`.
- Exam: `renderExam`, `renderExamShell`, `bindExam`, `saveProgressDebounced`, `submitExam`.

---

## 7. Ide / Backlog

- [ ] **Score / penilaian otomatis.** Butuh kunci jawaban (kolom di JADWAL atau sheet `KUNCI`); isi kolom Score di REKAP (saat submit atau proses rekap).
- [ ] **Halaman rekap guru** (endpoint admin dengan kunci rahasia) untuk lihat/filter/ekspor.
- [ ] **Cache** peserta/jadwal (CacheService) bila data besar.
- [ ] **Validasi `debugJadwal()`** dipakai untuk audit format sel JADWAL sebelum ujian.
- [ ] **Pertimbangkan lock ringan** agar dua siswa tidak memakai NO-PESERTA sama (opsional, tidak diminta).
- [ ] Inisialisasi Git untuk versioning.
- [ ] `.claspignore` bila menambah file non-GAS.

---

## 7b. Kuota & Ketahanan Beban (1.285 siswa)

Akun: **Gmail consumer** (bukan Workspace), batas lebih ketat.

| Kuota | Batas | Kebutuhan | Status |
|---|---|---|---|
| Runtime per eksekusi | 6 menit | < 3 detik | Aman |
| Eksekusi simultan | 30 | lihat catatan | Titik rawan |
| URL Fetch/hari | 20.000 | 0 | Aman |
| Total runtime trigger/hari | 90 menit | 0 (web app) | Aman |

**Kesimpulan: kuota harian cukup.** Pembatasnya adalah eksekusi simultan (30) dan ukuran REKAP yang tumbuh.

Tiga titik rawan:
1. **Submit serentak** -> `LockService` mengantre. Mitigasi (sudah diterapkan di V.2.2): `waitLock` 60 detik + pesan coba-ulang.
2. **`getSubmittedMapels_` membaca seluruh REKAP** (3x per siswa per mapel). Hari ke-5 bisa >10.000 baris -> lambat. Mitigasi (sudah diterapkan): `CacheService` TTL 60 detik + invalidasi setelah submit.
3. **`DATA-PESERTA` dibaca ulang tiap request**. 1.285 baris masih ringan; disarankan cache 300 detik bila mulai lambat (belum diterapkan).

Rekomendasi operasional:
- Umumkan pengiriman bertahap per kelas, hindari serentak seangkatan.
- Pantau Executions di editor GAS saat hari-H.
- Bila perlu kapasitas lebih, pertimbangkan Google Workspace for Education (keputusan administratif).

---

## 8. Cara Melanjutkan (Checklist)

1. Baca `README.md` dan file ini.
2. Cek koneksi: `clasp --version`, `clasp show-authorized-user`.
3. `clasp pull` (hati-hati menimpa lokal) atau `read_file` untuk verifikasi server.
4. Edit `Kode.js` / `Index.html`.
5. `clasp push --force` (timeout? ulangi; "already up to date" = berhasil).
6. `clasp deploy --deploymentId AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w --description "<desc>"` (atau `deploy.bat`).
7. Set akses: **Execute as Me, Who has access Anyone**.
8. Uji di Incognito (hard refresh).
9. Update `PROGRESS.md` (entri sesi + versi deployment) dan `README.md` bila ada perubahan perilaku.

---

## 9. Riwayat Deployment

| Versi | Deskripsi | Catatan |
|---|---|---|
| @1 | PSAS v1 (pre-fill Google Form) | Akses set manual |
| @2 | PSAS v2 (filter tingkat + autocomplete) | Akses set manual |
| @3 | PSAS v3 (UI mobile-friendly) | Akses set manual |
| @4 | LJO V.2 (Lembar Jawaban Online) | Lepas dari Google Form |
| @5 | LJO V.2.1 (WIB + toleransi INFO) | Format tanggal/waktu; toleransi dinamis |
| @6 | LJO V.2.2 (layout jawaban + KUNCI + cache) | Lembar jawaban grid, select HP, sheet KUNCI, cache REKAP, waitLock 60s (ID lama) |
| @7-@8 | tidak tercatat | Kemungkinan terkait pembuatan deployment ID baru |
| @9 | LJO V.2.3 (mode perbaikan) | ID BARU `AKfycbyvy-su0k0g...`; INFO baris 6 + guard `mulaiUjian` |
| @12 | LJO V.2.6 (ikon Home) | ID sama; tombol Home di header; akses perlu dicek Anyone |
| @11 | LJO V.2.5 (REKAP PSAS 2 tab) | ID sama; Rekap Nilai per siswa; akses perlu dicek Anyone |
| @10 | LJO V.2.4 (REKAP PSAS) | ID sama; action `getRekapPublik` (agregat saja, tanpa data siswa); akses perlu di-set Anyone dan diuji Incognito |
| @17 | LJO V.2.7 (INFO Key/Value, guard frontend) | ID sama; flag `frontendDocs`/`frontendGas`, cek rekap kirim/nilai |
| @19 | LJO V.2.8 (PIN siswa + ikon mata) | ID sama; PIN `DDMMYYYY`, 5x salah kunci 5 menit; `clasp push --force` 4 file; akses perlu dicek ulang Anyone |
