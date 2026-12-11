# LJO - Lembar Jawaban Online

Web App **Google Apps Script** untuk **memindahkan jawaban ujian manual (kertas) ke lembar jawaban digital**. Siswa mengerjakan di kertas, lalu membuka LJO di HP dan memasukkan jawaban (A/B/C/D) untuk direkap oleh guru.

Sekolah: **SMPN 2 Karawang Barat** | Kegiatan: **PSAS Ganjil 2026**

---

> **PEMBACA BARU (AI/developer): baca dulu `#1.PENTING-BACA-DULU.md`.**
> Struktur terbaru: kode GAS ada di `gas/`, frontend GitHub Pages di `docs/` (jangan di-rename), skrip Python dan data siswa di `tools-data/` (tidak masuk Git).

## 1. Tujuan Aplikasi

LJO **bukan** ujian online. Alurnya:

1. Siswa mengerjakan ujian **di kertas**.
2. HP dikumpulkan, dibagikan setelah ujian selesai.
3. Siswa membuka link LJO (juga ditanam di Google Sites), memilih namanya.
4. Siswa **memindahkan jawaban dari kertas** ke aplikasi: nomor 1..N, pilihan A/B/C/D.
5. Kirim -> tersimpan di sheet `REKAP` untuk diperiksa/direkap guru.
6. **Penilaian (Score)** dihitung otomatis saat submit dari sheet `KUNCI` dan ditampilkan ke siswa.

Karena jawaban berasal dari kertas, **teks soal tidak ditampilkan** dan **tidak perlu** disimpan di sheet.

---

## 2. Alur di Aplikasi

- Pilih **Tingkat** -> **Kelas** -> klik nama (atau cari nama via autocomplete).
- **Halaman Detail Siswa**: NIPD, NAMA, KLS, EMAIL_BELAJAR, NISN, L/P, TTL, RUANG, NO-PESERTA, AGAMA + **tabel Jadwal**.
- Klik **Kerjakan** pada mapel:
  - Di luar window -> modal **"Mapel di Luar Jadwal"**.
  - Sudah pernah submit -> modal **"Anda sudah mengerjakan Mapel ini"**.
  - Masih ada progres -> **Lanjutkan** (resume).
- **Halaman Ujian**: NAMA & KLS, mapel + jumlah soal, soal berpaginasi (nomor + A/B/C/D), pilihan **HP yg digunakan**, tombol Kirim.
- **Validasi**: soal kosong ditolak (nomor ditampilkan), HP wajib dipilih.
- Setelah sukses: perangkat bebas dipakai siswa lain (tidak ada device lock).

### 2.1 Halaman REKAP PSAS (baru)

Tombol **REKAP PSAS** ada di header (kanan blok judul LJO) di kedua frontend. Klik -> route `#/rekap`. Halaman punya dua tab sticky: **Rekap Kirim** dan **Rekap Nilai**. Ikon **Home** (rumah) di samping judul LJO pada header mengembalikan ke halaman utama dari halaman mana pun.

- Sumber data: sheet `REKAP` (jumlah submit per kelas dan mapel), `DATA-PESERTA` (jumlah siswa per kelas), `JADWAL` (daftar mapel, agar mapel yang belum dikerjakan tetap tampil).
- Dibagi per **Tingkat** (7, 8, 9). Tab **Rekap Kirim**: tiap tingkat punya dua tabel pivot (baris = kelas, kolom = mapel, ada baris TOTAL di bawah, tanpa kolom total di kanan). Nilai 0 ditampilkan strip `-` (merah muda):
  1. **Jumlah Sudah Mengerjakan**: font **biru**.
  2. **Jumlah Belum Mengerjakan** (jumlah siswa kelas dikurangi yang sudah submit): font **merah**.
- Sel kosong ditandai **merah muda** dengan strip `-` (kelas tidak punya siswa, atau satu kelas belum kirim sama sekali).
- Tab **Rekap Nilai**: satu tabel per tingkat. Baris = semua siswa (nama, kelas), kolom = mapel, isi = Score dari REKAP; belum ada nilai tampil `-` merah muda. Kolom paling kanan Rata-rata (per siswa), baris bawah Rata-rata, Maksimum, Minimum, St. Deviasi (populasi) per mapel.
- Border tabel terlihat (garis 1px), header tabel biru tua, tabel bisa digeser horizontal di HP.
- Header ringkas: Total Siswa, Total Submit, daftar Tingkat.
- Backend: action API `getRekapPublik` (fungsi `getRekapPublik()` di `gas/Kode.js`). GAS memakai `google.script.run`, GitHub Pages memakai `api('getRekapPublik')`.
- Privasi: endpoint ini publik (tanpa login). Respons memuat agregat dan, untuk Rekap Nilai, nama siswa + kelas + nilai per mapel. Nomor peserta, waktu, jawaban, dan HP tidak dikirim ke klien.
- Kolom mapel sama untuk semua tingkat (diambil dari JADWAL); ini disengaja.

---

## 3. Tech Stack

| Komponen | Detail |
|---|---|
| Runtime | Google Apps Script (V8) |
| Deploy tool | `clasp` v3.4.1 |
| Frontend | HTML Service (`Index.html`), vanilla JS SPA (hash routing) + CSS |
| Sumber data | Google Sheets: `DATA-PESERTA`, `JADWAL`, `INFO`, `REKAP` |
| Progres | `PropertiesService`, key `LJO_PROGRESS_<nopes>` |
| Locking | `LockService` saat tulis `REKAP` |
| Timezone | `Asia/Jakarta` (semua waktu ditampilkan **WIB**) |

---

## 4. Struktur Proyek

```
ljo/
|-- #1.PENTING-BACA-DULU.md  # Ringkasan cepat untuk AI/developer baru (BACA DULU)
|-- README.md                # Dokumentasi ini
|-- PROGRESS.md              # Catatan progres & handover
|-- .clasp.json              # Konfigurasi clasp (scriptId) - lokal, tidak masuk Git
|-- deploy.bat               # clasp push + clasp deploy ke deployment ID aktif
|-- package.json             # Manifest npm
|-- gas/                     # Frontend 1 + backend Google Apps Script
|   |-- appsscript.json      # Manifest Apps Script (webapp, timezone, runtime)
|   |-- Kode.js              # Server-side (semua logika LJO, termasuk getRekapPublik)
|   |-- tools.gs             # Alat admin menu Tools LJO: impor nilai dari link publik SIM Sekolah ke REKAP
|   `-- Index.html           # UI Web App (SPA: home / detail / exam / rekap)
|-- docs/                    # Frontend 2: GitHub Pages (JANGAN di-rename)
|   |-- index.html           # Memuat app.js, API_URL = URL /exec
|   |-- app.js               # Logika UI (sama fiturnya dengan gas/Index.html)
|   `-- style.css
`-- tools-data/              # Skrip Python + data siswa (xlsx/csv). TIDAK masuk Git
```

**Dua frontend, satu backend.** `gas/Index.html` (disajikan GAS, ditanam di Google Sites) dan `docs/` (GitHub Pages) sama-sama memanggil URL `/exec` yang sama. Setiap perubahan fitur UI harus dibuat di KEDUANYA. Perubahan `gas/` butuh `clasp push` + deploy; perubahan `docs/` cukup commit + push.

---

## 5. Identitas Deployment (URL STABIL)

| Item | Nilai |
|---|---|
| Script ID | `1mRZ7R1Lpo3c-H0BbRU1goIhiXuJouxUFxxynkaWg4UUY8WBs86rkegTq` |
| Deployment ID | `AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w` (ID lama `AKfycbzpLS6d...` sudah tidak dipakai) |
| URL Web App | `https://script.google.com/macros/s/AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w/exec` |
| Versi aktif | `@19` (LJO V.2.8 - PIN siswa) |
| Akun Google | `smpnduakarawangbarat@gmail.com` |

### Kebijakan URL Stabil (penting - sudah ditanam di Google Sites)
- Selalu `clasp deploy --deploymentId <ID di atas>` -> memperbarui deployment **yang sama**, URL tidak berubah.
- JANGAN: archive deployment, buat **New deployment** dari UI, atau hapus deployment.
- Jika perlu versi baru lewat UI: **Edit deployment yang sama -> New version -> Deploy**.
- `clasp push` tidak mengubah URL.
- Setelah setiap deploy, setelan **akses** perlu di-set ulang ke `Anyone` (perilaku clasp), tetapi **URL tetap**.
- `doGet()` memakai `XFrameOptionsMode.ALLOWALL` sehingga aman di-embed di Google Sites.

---

## 6. Konfigurasi (`CONFIG` di `Kode.js`)

```js
var CONFIG = {
  SPREADSHEET_ID: '',
  SHEET: { PESERTA: 'DATA-PESERTA', JADWAL: 'JADWAL', INFO: 'INFO', REKAP: 'REKAP' },
  TOLERANCE_MINUTES: 120,               // fallback bila Toleransi di INFO kosong
  HP_OPTIONS: ['Sendiri','Teman','Pengawas','Sekolah','Lainnya'],
  OPTIONS: ['A','B','C','D'],
  SEARCH_LIMIT: 15,
  DEFAULTS: { /* title, subtitle, sekolah, kegiatan, petunjuk */ }
};
```

---

## 7. Skema Sheet

### 7.1 `DATA-PESERTA`
```
No | NIPD | NAMA | KLS | EMAIL_BELAJAR | PASS | VALUE | NISN | L/P | TTL | RUANG |
NO-PESERTA | TK | Pararel | TL | LAHIR | AGAMA | Photo | AKHIR | MEJA | Urut
```
| Kolom | Dipakai untuk | Varian |
|---|---|---|
| `NAMA` | Nama | `NAMA`, `Nama` |
| `KLS` | Filter tingkat/kelas | `KLS`, `KELAS`, `Kelas` |
| `EMAIL_BELAJAR` | Email ke REKAP | `EMAIL_BELAJAR`, `EMAIL BELAJAR`, `EMAIL` |
| `NO-PESERTA` | Identitas (URL + REKAP) | `NO-PESERTA`, `NO PESERTA`, `NO_PESERTA`, `NO.PESERTA` |
| `NIPD`,`NISN`,`L/P`,`TTL`,`RUANG`,`AGAMA` | Info Detail | nama sama |
| `LAHIR` | PIN siswa (tanggal lahir, format `DDMMYYYY`) | `LAHIR`, `Lahir`, `TGL LAHIR` |

Format `KLS`: `7.A`..`7.J`, `8.A`..`8.J`, `9.A`..`9.J`. Tingkat diturunkan otomatis.

### 7.2 `JADWAL`
Kolom: `NO`, `HARI, TANGGAL`, `WAKTU`, `JAM KE`, `MATA PELAJARAN`, `JUMLAH SOAL`, `PERHALAMAN`, `KODE MAPEL`.

- `KODE MAPEL` (kolom H) dipakai untuk mencocokkan kunci di sheet `KUNCI` (pasangan `KODE MAPEL` + `TINGKAT`).

- `HARI, TANGGAL` boleh **Date object** (dari Sheets) atau teks `Senin, 7-12-26` / `7/12/2026`. Ditampilkan sebagai **`Senin, 7 Des 2026`**.
- `WAKTU` boleh teks `07.00 - 08.30`, `07.00-08.30`, atau satu jam `07.00`. Ditampilkan sebagai **`07.00 - 08.30 WIB`**.
- `JUMLAH SOAL` & `PERHALAMAN` menentukan paginasi (40 soal / 10 -> 4 halaman).

### 7.3 `KUNCI`
Sheet terpisah untuk kunci jawaban (untuk fitur penilaian berikutnya).

Kolom: `NO`, `KODE MAPEL`, `TINGKAT`, `MATA PELAJARAN`, `KUNCI`.

- `KUNCI` = string pipe-delimited, contoh `C|B|B|A|...` (satu huruf per soal).
- Baris dengan multi-jawaban (mis. `A+B+C`) **di-skip** oleh `parseKunci_()` sampai dikoreksi.
- Relasi ke JADWAL lewat pasangan **`KODE MAPEL` + `TINGKAT`**.
- File referensi CSV tersedia di `KUNCI.csv` (33 baris = 11 mapel x 3 tingkat).

Pemetaan kode mapel: PAI, PPS, BIN, SBP (Prakarya/Seni), IPA, SUN (B. Sunda), IPS, ING, PJK, MTK, INF. SENI MUSIK/TARI/RUPA tidak dipakai (digabung ke SBP).

### 7.4 `INFO`
Tabel Key/Value/Satuan. Baris 1 = header (`Key | Value | Satuan`). Nilai dicari lewat LABEL di kolom A (tidak peka huruf besar/kecil, titik dua di akhir diabaikan), jadi urutan baris boleh berubah. Kolom C hanya dipakai untuk satuan Toleransi.
| Key (kolom A) | Value (kolom B) | Satuan (C) | Contoh |
|---|---|---|---|
| Nama Applikasi Web: | `Judul - Sub judul` (tanda kutip luar diabaikan) | | `LJO - Lembar Jawaban Online` |
| Nama Sekolah: | teks | | `SMPN 2 Karawang Barat` |
| Kegiatan: | teks | | `PSAS Ganjil 2026` |
| Toleransi: | angka | `Menit`/`Jam`/`Hari` | `6` / `Hari` |
| Aplikasi Aktif: | `Ya` / `Tidak` | | `Tidak` |
| Daftar Kelas: | `7.A\|7.B\|...` (dipisah tanda garis tegak) | | |
| Petunjuk: | SATU sel, tiap kalimat dipisah Ctrl+Enter | | |
| Fronted \ljo\docs: | `Aktif` / `Tidak` | | `Aktif` |
| Fronted \ljo\gas: | `Aktif` / `Tidak` | | `Aktif` |
| Cek Rekap Kirim: | `On` / `Off` | | `On` |
| Cek Rekap Nilai: | `On` / `Off` | | `Off` |
| PIN Siswa: | `On` / `Off` (baris tidak ada = On) | | `On` |

Nilai nonaktif: tidak, false, 0, no, nonaktif, mati, off (tidak peka huruf besar/kecil). Label yang tidak ada dianggap AKTIF. Cache `getInfo()` 60 detik.

**Mode perbaikan:** `Aplikasi Aktif: Tidak` -> card info tampil tanpa petunjuk, filter/pencarian/daftar siswa disembunyikan, muncul pesan perbaikan. Guard server: `getDetailLengkap` dan `mulaiUjian` baru menolak (error `maintenance`; resume dan `submitUjian` tetap boleh). Link langsung `#/siswa/...` dan `#/ujian/...` dialihkan ke Home (card perbaikan) di kedua frontend.

**Frontend:** `Fronted \ljo\docs` / `gas` = `Tidak` -> frontend tersebut menampilkan pesan "Halaman Ini Dinonaktifkan". Bisa salah satu atau keduanya. (Backend `/exec` tetap hidup.)

**Cek Rekap:** `Cek Rekap Kirim` / `Cek Rekap Nilai` = `Off` -> data terkait TIDAK dikirim oleh `getRekapPublik`, tab disembunyikan; bila keduanya Off, tombol REKAP PSAS disembunyikan.

**PIN siswa (V.2.8):** saat tombol Kerjakan/Lanjutkan diklik, siswa memasukkan PIN = tanggal lahir kolom `LAHIR` di DATA-PESERTA, format `DDMMYYYY` (nilai boleh berupa tanggal Sheets, teks `15-03-2010`, `2010-03-15`, `2010/03/15`, `2010.3.15`, atau `15032010`). Dialog PIN memuat petunjuk format dan checkbox "Tampilkan PIN" agar siswa tidak salah ketik. Diperiksa di SERVER (`cekPin_` di `mulaiUjian`); tanggal lahir tidak pernah dikirim ke browser. 5 kali salah -> dikunci 5 menit per siswa. Baris `PIN Siswa: Off` mematikan fitur. Halaman `#/ujian/...` yang dibuka langsung tanpa PIN dialihkan ke profil siswa. `submitUjian` dan `saveProgress` tidak meminta PIN agar jawaban tidak hilang.

**Satuan toleransi:** `Menit` (x1), `Jam` (x60), `Hari` (x1440). Jika nilai Toleransi kosong/tidak valid -> fallback `CONFIG.TOLERANCE_MINUTES` (120 menit).

### 7.5 `REKAP` (auto-create)
| # | Kolom | Sumber |
|---|---|---|
| 1 | Timestamp | waktu submit (`yyyy-MM-dd HH:mm:ss`) |
| 2 | Email Address | = Email_Belajar |
| 3 | Score | nilai 0-100 dari sheet `KUNCI` (kosong bila kunci tidak ditemukan / multi-jawaban) |
| 4 | Nama Lengkap | `NAMA` |
| 5 | Nomor Peserta | `NO-PESERTA` |
| 6 | Kelas | `KLS` |
| 7 | Email_Belajar | `EMAIL_BELAJAR` |
| 8 | Mata Pelajaran | JADWAL |
| 9 | Mulai | klik Kerjakan (server time) |
| 10 | Jawaban | `A|B|C|...` pipe-delimited |
| 11 | HP yg digunakan | `HP_OPTIONS` |
| 12 | Selesai | waktu submit |

---

## 8. Validasi & Aturan

| Aturan | Implementasi |
|---|---|
| Window jadwal | `now in [start, end + toleransi]`; `start`/`end` dari tanggal + jam JADWAL |
| Waktu acuan | **Server** (bukan jam HP siswa) |
| Anti-dobel | Cek `REKAP` pada (NO-PESERTA, Mata Pelajaran) |
| Resume | Progres disimpan per mapel; masuk lagi -> lanjut, `Mulai` tetap |
| Soal kosong | Submit ditolak, nomor kosong ditampilkan |
| HP wajib | Submit ditolak bila belum dipilih |
| Multi-siswa | Tidak ada device lock; identitas = NO-PESERTA |

---

## 9. Fitur (Status)

| # | Fitur | Status |
|---|---|---|
| 1 | Branding LJO dari sheet INFO | OK |
| 2 | Filter Tingkat -> Kelas -> Siswa | OK |
| 3 | Autocomplete nama | OK |
| 4 | Detail Siswa (10 kolom) | OK |
| 5 | Tabel Jadwal + status + aksi | OK |
| 6 | Format tanggal Indonesia & waktu WIB | OK |
| 7 | Toleransi dinamis dari `INFO!B5:C5` | OK |
| 8 | Modal Luar Jadwal / Sudah Mengerjakan | OK |
| 9 | Ujian A/B/C/D berpaginasi | OK |
| 10 | Resume progres | OK |
| 11 | HP wajib + validasi soal kosong | OK |
| 12 | Simpan ke REKAP | OK |
| 13 | Mobile-first UI | OK |
| 14 | Teks soal | TIDAK DIPERLUKAN (input dari kertas) |
| 15 | Score / penilaian otomatis (dari sheet `KUNCI`, dihitung saat submit, tampil di jadwal dan modal Terkirim) | OK (baris KUNCI multi-jawaban di-skip, Score kosong) |
| 16 | Mode perbaikan (`INFO!A6:B6` Aplikasi Aktif: Ya/Tidak) + guard server `mulaiUjian` | OK (V.2.3) |
| 17 | Dua frontend (GAS `gas/Index.html` dan GitHub Pages `docs/`) dengan fitur sama | OK |
| 18 | Halaman REKAP PSAS (pivot kelas x mapel per tingkat: sudah biru, belum merah; tombol di header, kedua frontend) | OK (V.2.4, deployment @10; uji browser Incognito oleh user) |
| 19 | Halaman rekap guru / admin (dengan kunci rahasia, ekspor) | BELUM |

---

## 10. Alur Fungsi Server

| Fungsi | Peran |
|---|---|
| `doGet(e)` | Serve `Index.html` (ALLOWALL untuk Sites) |
| `ss_`, `sheet_`, `readTable_` | Akses spreadsheet |
| `getInfo()` | INFO + toleransi terhitung |
| `getToleranceMs_()` | Toleransi dalam ms |
| `toDate_`, `formatTanggalIndo_` | Date -> `Senin, 7 Des 2026` |
| `parseTimeRange_`, `formatWaktuRange_` | `07.00 - 08.30` -> `07.00 - 08.30 WIB` |
| `pesertaCtx_`, `siswaFromRow_` | Baca DATA-PESERTA |
| `getTingkat`, `getKelas`, `getSiswa`, `searchSiswa` | Filter/cari |
| `getSiswaByNopes_` | Lookup No Peserta |
| `getJadwal()` | Jadwal + window + format tanggal/waktu |
| `rekapSheet_`, `getSubmittedMapels_` | REKAP |
| `getDetailLengkap(nopes)` | Detail + status mapel |
| `mulaiUjian`, `saveProgress`, `submitUjian` | Inti ujian |
| `getRekapPublik()`, `fmtRekapCell_` | Data halaman REKAP PSAS (done, classTotals, grades, perGrade termasuk siswa+nilai) |
| `debugJadwal`, `debugInfo`, `test*` | Diagnosa di editor |

---

## 11. Deploy

```bash
clasp push --force
clasp deploy --deploymentId AKfycbyvy-su0k0gdt7HiVeZboG1ccBO7HTysmn72y5QHRcfYfC5DkEaSYj_ulD6OYYkZ_RO9w --description "<desc>"
```

Setelah deploy: **Deploy -> Manage deployments -> Edit -> Execute as: Me, Who has access: Anyone -> Deploy**, lalu uji Incognito.

---

## 12. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Tanggal tampil `Mon Dec 07 2026 00:00:00 GMT+0700` | Data lama / cache browser | Versi ini sudah memformat; hard refresh Incognito |
| Waktu tampil `07.00 - 21.30` (aneh) | Nilai WAKTU berupa Date object dengan jam aneh | Jalankan `debugJadwal()` di editor, lihat tipe & nilai |
| Selalu "Mapel di Luar Jadwal" | Tanggal/jam JADWAL tidak terbaca | Cek format; lihat `debugJadwal()` |
| "Anda memerlukan akses" | Akses deployment bukan Anyone | Set ulang akses |
| "Kolom JADWAL tidak ditemukan" | Header kurang | Lengkapi header wajib |
| "Script standalone: isi SPREADSHEET_ID" | Script tidak bound | Isi `CONFIG.SPREADSHEET_ID` |

---

## 13. Kepemilikan

Internal sekolah. Akun: `smpnduakarawangbarat@gmail.com`.

Lihat `PROGRESS.md` untuk riwayat & handover.
