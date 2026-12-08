# Laporan Impor PSAS (Google Form) ke REKAP

Sumber: `PSAS-GANJIL-2026.xlsx` sheet `PSAS` | Hasil: `PSAS-GANJIL-2026_REKAP-IMPOR.xlsx` | Dibuat: 2026-12-08 07:33:09

## Ringkasan

| Item | Nilai |
|---|---|
| Sheet sumber | PSAS (hasil Google Form) |
| Baris data sumber (tidak kosong) | 2064 |
| Baris kosong dilewati | 0 |
| Peserta resmi di DATA-PESERTA | 1283 |
| TOTAL BERHASIL DIIMPOR KE REKAP | 2036 |
| - nopes sudah benar (exact) | 1881 |
| - nopes hanya beda format (spasi dll), dinormalisasi | 59 |
| - nopes salah ketik, DIPULIHKAN (perlu cek, lihat sheet DIPULIHKAN) | 96 |
| - jawaban kosong 1-3 soal, dipulihkan dan diimpor (kosong = salah) | 15 |
| DITOLAK: nopes tidak valid / tidak bisa dipulihkan | 8 |
| DITOLAK: mapel tidak dikenal | 0 |
| DITOLAK: jawaban tidak lengkap (lebih dari 3 soal kosong) | 1 |
| DITOLAK: jawaban tidak valid (bukan A-D) | 0 |
| DILEWATI: duplikat (nopes+mapel), ambil yang pertama | 19 |
| Cek: impor + ditolak + duplikat | 2064 |
| Info: baris yang email form-nya beda dengan DATA-PESERTA (REKAP memakai email resmi) | 344 |
| Info: peringatan (nama/kelas beda, mapel dipetakan, HP) - lihat sheet PERINGATAN | 50 |
| Diimpor per mapel: Pendidikan Agama Islam dan Budi Pekerti | 991 |
| Diimpor per mapel: Pendidikan Pancasila | 1045 |
| Diimpor per mapel & tanggal Timestamp: Pendidikan Agama Islam dan Budi Pekerti / 2026-12-06 | 983 |
| Diimpor per mapel & tanggal Timestamp: Pendidikan Agama Islam dan Budi Pekerti / 2026-12-07 | 8 |
| Diimpor per mapel & tanggal Timestamp: Pendidikan Pancasila / 2026-12-06 | 982 |
| Diimpor per mapel & tanggal Timestamp: Pendidikan Pancasila / 2026-12-07 | 63 |
| Catatan | Score dikosongkan (Score di Form hanya jumlah soal terjawab, bukan nilai). |
| Catatan | Mulai dikosongkan (waktu mulai tidak tercatat di Form). Selesai = Timestamp Form. |
| Catatan | Nama, kelas, email di REKAP memakai data resmi DATA-PESERTA. |

## Aturan impor

1. Kunci utama: Nomor Peserta (dicocokkan dengan DATA-PESERTA, format dinormalisasi ke digit).
2. Nopes salah ketik dipulihkan hanya jika nama mirip (>=0.75) DAN ada bukti tambahan (email sama / nopes mirip selisih <=2 digit / kelas sama). Selain itu ditolak.
3. Duplikat (nopes+mapel): diambil yang Timestamp paling awal.
4. Jawaban kosong maksimal 3 soal: diimpor (posisi kosong dipertahankan, dihitung salah). Lebih dari 3 kosong atau nilai bukan A-D: ditolak.
5. Nama mapel dicocokkan tanpa membedakan huruf besar/kecil; PKN dipetakan ke Pendidikan Pancasila.

## Ditolak / dilewati (28 baris)

| Baris | Status | Nama (form) | Kelas | Nopes (form) | Mapel | Alasan |
|---|---|---|---|---|---|---|
| 183 | DUPLIKAT_DILEWATI | neng salma dwi pratiwi | 9i | 26-1232-133-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 20 (dipertahankan karena paling awal); jawaban sama / nopes dikoreksi 26-1232-133-9 -> 26-1232-033-9 (keyakinan TINGGI; bukti: email_address,kelas_sama,nama_mirip_kelas_sama,nopes_mirip) / email form beda dengan DATA-PESERTA |
| 232 | DUPLIKAT_DILEWATI | Noerdin hakim sunjaya | 9h | 26-1184-029-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 174 (dipertahankan karena paling awal); jawaban sama |
| 415 | DITOLAK_NOPES_TIDAK_VALID | AHMAD HIDAYAT | 8a | 26-0438-003-8 | Pendidikan Agama Islam da | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0478-043-8 (ZHILDAN ADYA FAHRAZA, sim 0.48); 26-0439-004-8 (AIRA DWI PUTRI, sim 0.37) |
| 584 | DUPLIKAT_DILEWATI | RASYA AL-KHASBY | 9E | 26-1057-028-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 5 (dipertahankan karena paling awal); jawaban BEDA |
| 597 | DUPLIKAT_DILEWATI | Egi Permana | 9E | 26-1035-006-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 52 (dipertahankan karena paling awal); jawaban sama |
| 622 | DITOLAK_NOPES_TIDAK_VALID | AFRI PUTRA PRATAMA | 8A | 26-0437-002-8 | Pendidikan Agama Islam da | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0436-001-8 (ADITYA PRATAMA, sim 0.75); 26-0439-004-8 (AIRA DWI PUTRI, sim 0.56) |
| 664 | DITOLAK_JAWABAN_TIDAK_LENGKAP | Adlie Fairuz | 7E | 26-0175-002-7 | Pendidikan Agama Islam da | soal kosong no: 31,32,33,34,35,36,37,38,39,40 (jumlah soal 40) |
| 667 | DUPLIKAT_DILEWATI | Revaldi Aryo Bimo | 9E | 26-1062-033-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 23 (dipertahankan karena paling awal); jawaban BEDA |
| 757 | DITOLAK_NOPES_TIDAK_VALID | M. Husen s. | 7H | 26-0335-021-7 | Pendidikan Agama Islam da | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0325-021-7 (MUHAMAD HUSEN SABANI, sim 0.62); 26-0330-026-7 (MUHAMMAD RIDWAN FIRMANSYAH, sim 0.29) |
| 819 | DUPLIKAT_DILEWATI | Anisa nur fadia | 8f | 26-0654-005-8 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 683 (dipertahankan karena paling awal); jawaban BEDA / email form beda dengan DATA-PESERTA |
| 868 | DUPLIKAT_DILEWATI | Muhammad alvariza | 7G | 26-0288-028-7 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 764 (dipertahankan karena paling awal); jawaban BEDA / email form beda dengan DATA-PESERTA |
| 990 | DUPLIKAT_DILEWATI | Muhammad Ramdani | 9G | 01-1726-953-2 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 987 (dipertahankan karena paling awal); jawaban sama / nopes dikoreksi 01-1726-953-2 -> 26-1136-023-9 (keyakinan TINGGI; bukti: email_belajar,kelas_sama,nama_mirip_kelas_sama) |
| 1145 | DUPLIKAT_DILEWATI | AHMAD SHOLEH RAMADHONI | 7H | 26-0305-001-7 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1094 (dipertahankan karena paling awal); jawaban sama |
| 1190 | DUPLIKAT_DILEWATI | Yoga SOBARI mudi putra | 8b | 26-0521-043-8 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 791 (dipertahankan karena paling awal); jawaban BEDA / email form beda dengan DATA-PESERTA |
| 1246 | DITOLAK_NOPES_TIDAK_VALID | M. DAFA AR RAHMAN ZAELANI | 8A | 25-0458-023-8 | Pendidikan Pancasila | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0458-023-8 (MUHAMAD DAFA AR RAHMAN ZAELANI, sim 0.89); 26-0763-030-8 (MUNAJAT NOOR ROJABI, sim 0.33) |
| 1262 | DITOLAK_NOPES_TIDAK_VALID | AFRI PUTRA PRATAMA | 8A | 26-0437-002-8 | Pendidikan Pancasila | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0436-001-8 (ADITYA PRATAMA, sim 0.75); 26-0439-004-8 (AIRA DWI PUTRI, sim 0.56) |
| 1292 | DITOLAK_NOPES_TIDAK_VALID | AHMAD HIDAYAT | 8a | 28-0438-003-8 | Pendidikan Pancasila | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; tidak ada kandidat |
| 1365 | DUPLIKAT_DILEWATI | Habib Ahmad Saefudin | 7H | 26-0313-009-7 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1168 (dipertahankan karena paling awal); jawaban sama |
| 1385 | DUPLIKAT_DILEWATI | Assyifa aprilia jayadi | 9b | 26-0909-007-9 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1207 (dipertahankan karena paling awal); jawaban BEDA |
| 1386 | DUPLIKAT_DILEWATI | RIAN  RAMADHAN | 7i | 26-0385-037-7 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 986 (dipertahankan karena paling awal); jawaban BEDA |
| 1449 | DUPLIKAT_DILEWATI | Muhammad afrizal | 8i | 26-0798-022-8 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1354 (dipertahankan karena paling awal); jawaban sama / email form beda dengan DATA-PESERTA |
| 1453 | DUPLIKAT_DILEWATI | Nayla Azahra | 9A | 26-0888-028-9 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1313 (dipertahankan karena paling awal); jawaban sama |
| 1664 | DUPLIKAT_DILEWATI | Muhammad yusuf torik inaban | 8A | 26-0464-029-8 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 752 (dipertahankan karena paling awal); jawaban BEDA |
| 1696 | DUPLIKAT_DILEWATI | erzza ahmad hidayat | 9E | 26-1038-009-9 | Pendidikan Agama Islam da | duplikat nopes+mapel dengan baris 808 (dipertahankan karena paling awal); jawaban BEDA |
| 1885 | DITOLAK_NOPES_TIDAK_VALID | REFI Abdillah | 9H | 26-1190-9 | Pendidikan Pancasila | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-1190-035-9 (REFI ABDILLAH SUHERMAN, sim 0.74) |
| 1958 | DITOLAK_NOPES_TIDAK_VALID | dinda naurah | 8e | 26-062-103-8 | Pendidikan Pancasila | nomor peserta tidak ada di DATA-PESERTA dan tidak bisa dipulihkan dengan aman; kandidat ditolak: 26-0620-013-8 (DINDA NAURAH NURUL AIN, sim 0.71); 26-0635-028-8 (NAJWA ZHAFIRA, sim 0.48) |
| 1999 | DUPLIKAT_DILEWATI | KIRANA NAZQUEE SETYA PUTRI | 7G | 26-0284-024-7 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 932 (dipertahankan karena paling awal); jawaban BEDA |
| 2054 | DUPLIKAT_DILEWATI | Azahra agustina | 7G | 26-0270-010-7 | Pendidikan Pancasila | duplikat nopes+mapel dengan baris 1785 (dipertahankan karena paling awal); jawaban sama |

## Nopes dipulihkan (98 baris) - mohon diverifikasi

| Baris | Nama (form) | Nopes form | Nopes resmi | Nama resmi | Keyakinan | Bukti | Status |
|---|---|---|---|---|---|---|---|
| 20 | neng salma dwi pratiwi | 26-1232-133-9 | 26-1232-033-9 | NENG SALMA DWIPRATIWI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 55 | Nazwa Qurotul Aini | 25-1139-026-9 | 26-1139-026-9 | NAZWA QUROTUL AINI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 59 | dera esa Fauzy | 26-0998-101-9 | 26-0998-010-9 | DERA ESA FAUZY | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 68 | Azhara Khanza Aqila | 26-0911-0090 | 26-0911-009-9 | AZHARA KHANZA AQILA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 101 | Eza valenzio iskandar | 28-0785-009-8 | 26-0785-009-8 | EZA VALENZIO ISKANDAR | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 102 | Bunawar azamiy | 26-0916-014 | 26-0916-014-9 | BUNAWAR AZAMIY | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 140 | RASYA ADITYA | 26 - 0854 - 054 - 8 | 26-0854-036-8 | RASYA ADITYA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 143 | zahmi zhiyya yosika | 26-0043-041-9 | 26-0943-041-9 | ZAHMI ZHIYYA YOSIKA | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 148 | Shofiahana Latif | 27-1237-038-9 | 26-1237-038-9 | SHOFIAHANA LATIF | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 159 | HASBY NURIL RIZIQ | 26-1168-0139-9 | 26-1168-013-9 | HASBY NURIL RIZIQ | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 183 | neng salma dwi pratiwi | 26-1232-133-9 | 26-1232-033-9 | NENG SALMA DWIPRATIWI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | DUPLIKAT_DILEWATI |
| 186 | Ardian Bima Robiansyah | 26-0527-007-8 | 26-0572-007-8 | ARDIAN BIMA ROBIANSYAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 208 | Muhammad dwi mualana putra | 26-0801-025-9 | 26-0801-025-8 | MUHAMMAD DWI MAULANA PUTRA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 212 | Rizky Ramadhan | 26-1146-033-26 | 26-1146-033-9 | RIZKY RAMADHAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 224 | Restu Muhammad nurohman | 260-0937-035-9 | 26-0937-035-9 | RESTU M. NUROHMAN | SEDANG | email_address,kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 249 | Raisya sri handayani | 26-118-033-9 | 26-1188-033-9 | RAISYA SRI HANDAYANI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 340 | Salwa Nurfaadhilah | 25-1104-034-9 | 26-1104-034-9 | SALWA NURFAADHILAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 387 | alyssa oktaviani | 26-0738-003-8 | 26-0736-003-8 | ALYSSA OKTAVIANI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 406 | dian Saputra | 26-0148-027-7 | 26-0148-017-7 | DIAN SAPUTRA | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 433 | Kenzie Karrem El Azzam | 26-1256-140-9 | 26-1256-014-9 | KENZIE KARREM EL AZZAM | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 516 | Rezky Pratama Agustian | 20-0893-033-9 | 26-0893-033-9 | REZKY PRATAMA AGUSTIAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 569 | clarisa agustina | 26--0614-007-6 | 26-0614-007-8 | CLARISA AGUSTINA | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 642 | AL DZAKI BERDIKA AZMI FAHRIZQI | 26-0567-0025-8 | 26-0567-002-8 | AL DZAKI BERDIKA AZMI FAHRIZQI | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 671 | Anggie nur fitriyani | 26-0177-044-7 | 26-0177-004-7 | ANGGIE NUR FITRIYANI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 673 | ashafa shakilla putri. | 26-0309-005 | 26-0309-005-7 | ASHAFA SHAKILLA PUTRI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 678 | Renata Dwi rahayu | 26 -1257 - 033 - 9 | 26-1275-033-9 | RENATA DWI RAHAYU | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 685 | Samira nazifa | 26-1105-034-9 | 26-1105-035-9 | SAMIRA NAZIFA | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 701 | ilham muhammad kahfi | 16-1214-015-9 | 26-1214-015-9 | ILHAM MUHAMMAD KAHFI | TINGGI | email_address,email_belajar,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 704 | FAJAR ISKANDAR | 26-705-014-8 | 26-0706-014-8 | FAJAR ISKANDAR | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 717 | ALYA NURAINI | 26-0869-009-09 | 26-0869-009-9 | ALYA NURAINI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 783 | Rasya Muhammad Habil | 26-0638-032-8 | 26-0639-032-8 | RASYA MUHAMMAD HABIL | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 797 | Muhamad Sayid Afkar | 26-0676-027 | 26-0676-027-8 | MUHAMAD SAYID AFKAR | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 838 | rahma ayudian | 26-0383-085-7 | 26-0383-035-7 | RAHMA AYUDIAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 855 | Oktavia humayrah | 06-0298-038-7 | 26-0298-038-7 | OKTAVIA HUMAYRAH | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 859 | Ayu Diah Pertiwi | 26-0104-009-7 | 26-0140-009-7 | AYU DIAH PERTIWI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 870 | MUHAMMAD IKBAL PUTRA ROSADI | 26-0376-023-7 | 26-0376-028-7 | MUHAMMAD IKBAL PUTRA ROSADI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 877 | SITI SOPIA MARWAH | 26-0678-038-8 | 26-0687-038-8 | SITI SOPIA MARWAH | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 878 | Silvana apriliani | 26-0288-040-7 | 26-0388-040-7 | SILVANA APRILIANI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 896 | Muhammad Fachri Hardyan | 29-0289-029-7 | 26-0289-029-7 | MUHAMMAD FACHRI HARDYAN | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 918 | HASBI DZAKWAN RAMADHAN | 06-0455-020-8 | 26-0455-020-8 | HASBI DZAKWAN RAMADHAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 920 | SUGITA PRATMA | 26-0302-04-7 | 26-0302-042-7 | SUGITA PRATAMA | TINGGI | kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 980 | ROSID | 26-0300-040- | 26-0300-040-7 | ROSID | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 986 | RIAN  RAMADHAN | 26-385-037-7 | 26-0385-037-7 | RIAN RAMADHAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 987 | Muhammad Ramdani | 0117-26-953-2 | 26-1136-023-9 | MUHAMAD RAMDANI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama | IMPOR_DIPULIHKAN |
| 990 | Muhammad Ramdani | 01-1726-953-2 | 26-1136-023-9 | MUHAMAD RAMDANI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama | DUPLIKAT_DILEWATI |
| 992 | Muhammad Ramdani | 01-1726-953-2 | 26-1136-023-9 | MUHAMAD RAMDANI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama | IMPOR_DIPULIHKAN |
| 1065 | nasya aulia zivara | 26-0932-0309-9 | 26-0932-030-9 | NASYA AULIA ZIVARA | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1073 | RIVA RAHMAWATI | 26-0387-038-7 | 26-0387-039-7 | RIVA RAHMAWATI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1097 | Muhammad Zein fikri | 26-0207-028-7 | 26-0201-028-7 | MUHAMMAD ZEIN FIKRI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1116 | kenzie fausta | 26-0101-013-9 | 26-1001-013-9 | KENZIE FAUSTA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1148 | Reksa anugrah | 26-1021-033 | 26-1021-033-9 | REKSA ANUGRAH | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1162 | TianADRlANSYAH | 26-0941-049-9 | 26-0941-039-9 | TIAN ADRIANSYAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1163 | ALTAF ZAHIDAN CHOINURAHMAN | 26-0051-007-07 | 26-0051-007-7 | ALTAF ZAHIDAN CHOINURAHMAN | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1202 | ALIFIA NURLAELA HASAN | 29-0906-004-9 | 26-0906-004-9 | ALIFIA NURLAELA HASAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1247 | indah Agustin | 26-1216-107-9 | 26-1216-017-9 | INDAH AGUSTIN | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1255 | Ardian Bima Robiansyah | 26-0527-007-8 | 26-0572-007-8 | ARDIAN BIMA ROBIANSYAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1281 | Aditya Pratama | 26-036-001-8 | 26-0436-001-8 | ADITYA PRATAMA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1301 | neng salma dwi pratiwi | 26-1232-133-9 | 26-1232-033-9 | NENG SALMA DWIPRATIWI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1331 | mochamad raihan nugraha | 26-08800-020-9 | 26-0880-020-9 | MOCHAMAD RAIHAN NUGRAHA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1363 | SILFIA ARIYANTI | 26-065-038-8 | 26-0645-038-8 | SILFIA ARIYANTI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1409 | Maura Raudhatunnisa | 06-0628-021-8 | 26-0628-021-8 | MAURA RAUDHATUNNISA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1413 | NANDA EKA ABIMANYU | 26-0029-029-17 | 26-0029-029-7 | NANDA EKA ABIMANYU | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1425 | Risma noviyanti | 26-1022-034 | 26-1022-034-9 | RISMA NOVIYANTI | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1431 | Taufik hidayat | 26-0562-040 | 26-0562-040-8 | TAUFIK HIDAYAT | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1432 | Taufiqurrohman | 26-1019-039-9 | 26-1109-039-9 | TAUFIQURROHMAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1471 | khansa alifah s | 26-1221-0229-9 | 26-1221-022-9 | KHANSA ALIFAH SAFITRI | SEDANG | email_address,email_belajar,kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1516 | Ibrahim Al Ghifari | 27-0790-014-8 | 26-0790-014-8 | IBRAHIM AL GHIFARI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1547 | Maulana Malik Ibrahim | 26-0839-012-8 | 26-0839-021-8 | MAULANA MALIK IBRAHIM | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1587 | Muhammad alvariza | 26-0287-027-27 | 26-0287-027-7 | MUHAMMAD ALVARIZA | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1606 | sri mulyati | 26-0859-041 | 26-0859-041-8 | SRI MULYATI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1618 | sopia rahmadani | 26-0126-038-9 | 26-1026-038-9 | SOPIA RAHMADANI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1621 | HAIKAL NUR'ALAMSYAH | 26-1167-912-9 | 26-1167-012-9 | HAIKAL NUR'ALAMSYAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1632 | Nasarudin | 25-0549-027-8 | 26-0549-027-8 | NASARUDIN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1645 | Nazwa Zhafira kamil | 26-0248-9032-7 | 26-0248-032-7 | NAZWA ZHAFIRA KAMIL | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1658 | Ahmad Maulana | 26-003-003-7 | 26-0003-003-7 | AHMAD MAULANA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1668 | william alfarizki | 26-1154-041-8 | 26-1154-041-9 | WILLIAM ALFARIZKI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1672 | MUHAMMAD YAZEED ABQORY | 27-1049-020-9 | 26-1049-020-9 | MUHAMMAD YAZEED ABQORY | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1700 | Saeful ahyar | 26-1103-032-9 | 26-1102-032-9 | SAEFUL AHYAR | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1716 | RASYA AL-KHASBY | 26-1057-038-9 | 26-1057-028-9 | RASYA AL-KHASBY | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1728 | nurpadilah | 26-1099-028-9 | 26-1098-028-9 | NUR PADILAH | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1782 | SITI SOPIA MARWAH | 26-0678-038-8 | 26-0687-038-8 | SITI SOPIA MARWAH | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1791 | Amelia Putri syafina | 2-0652-003-8 | 26-0652-003-8 | AMELIA PUTRI SYAFINA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1808 | zahiro ckurotain | 26-0682-043-8 | 26-0692-043-8 | ZAHIRO CKUROTAIN | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1832 | Havika zafarani s | 26-1168-014-9 | 26-1169-014-9 | HAVIKA ZAFARANI SAPUTRA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1838 | rasya hafizh rafizan | 26-1146-032-9 | 26-1145-032-9 | RASYA HAFIZH RAFIZAN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1844 | Sifa Aulia | 28-0561-039-8 | 26-0561-039-8 | SIFA AULIA | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1873 | RENOVA ALESSA PUTRA ARYANTO | 26-01191-036-9 | 26-1191-036-9 | RENOVA ALESSA PUTRA ARYANTO | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1888 | RIZKI MAULANA KOMARUDIN | 26-1196-040-9 | 26-1195-040-9 | RIZKI MAULANA KOMARUDIN | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1896 | Putra Aditia Pratama | 25-0594-029-8 | 26-0594-029-8 | PUTRA ADITIA PRATAMA | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1900 | Ayu Diah Pertiwi | 26-01040-009-7 | 26-0140-009-7 | AYU DIAH PERTIWI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1909 | tibyaan aufanafis azizie | 28-1283-041-9 | 26-1283-041-9 | TIBYAAN AUFANAFIS AZIZIE | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1956 | Deavira Anggraeni | 26-0272-912-7 | 26-0272-012-7 | DESVIRA ANGGRAENI | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 1977 | clarisa agustina | 26-0614-007-7 | 26-0614-007-8 | CLARISA AGUSTINA | TINGGI | kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 2001 | MUTIARA PUTRI ANGGRAENI | 26-0295-935-7 | 26-0295-035-7 | MUTIARA PUTRI ANGGRAENI | TINGGI | email_address,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 2005 | Felisa putri anugrah | 26-0662-013-0 | 26-0662-013-8 | FELISA PUTRI ANUGRAH | TINGGI | email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 2015 | arisya khoerunisa | 26-00699-007-8 | 26-0699-007-8 | ARISYA KHOERUNISA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nama_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 2037 | OKTAVIA INDAZIL ARSY | 26-0724-023-8 | 26-0724-032-8 | OKTAVIA INDAZIL ARSI | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |
| 2045 | Arkananta daniel rafiandra | 26-0613-005-8 | 26-0613-006-8 | ARKANANTA DANIEL RAFIIANDRA | TINGGI | email_address,email_belajar,kelas_sama,nama_mirip_kelas_sama,nopes_mirip | IMPOR_DIPULIHKAN |

## Peringatan (50)

| Baris | Nopes resmi | Jenis | Detail |
|---|---|---|---|
| 131 | 26-0794-018-8 | KELAS_BEDA | kelas form: VIII I (8I) / kelas resmi: 8.I |
| 155 | 26-0922-020-9 | NAMA_BEDA | nama form: Farrel / nama resmi: FARREL LAKSMANA / sim 0.57 |
| 174 | 26-1184-029-9 | NAMA_BEDA | nama form: Paisal / nama resmi: NOERDIN HAKIM SUNJAYA / sim 0.30 |
| 287 | 26-0752-019-8 | KELAS_BEDA | kelas form: 8h (VIII) / kelas resmi: 8.H |
| 300 | 26-0443-008-8 | KELAS_BEDA | kelas form: VII A / kelas resmi: 8.A |
| 332 | 26-0506-028-8 | KELAS_BEDA | kelas form: VIII8 / kelas resmi: 8.B |
| 343 | 26-0510-032-8 | KELAS_BEDA | kelas form: VIII B/8B / kelas resmi: 8.B |
| 359 | 26-0765-032-8 | KELAS_BEDA | kelas form: VIII H / 8H / kelas resmi: 8.H |
| 452 | 26-0141-010-7 | KELAS_BEDA | kelas form: Kelas 7D / kelas resmi: 7.D |
| 486 | 26-0317-013-7 | MAPEL_DIPETAKAN | mapel dikoreksi manual: IPA -> Pendidikan Agama Islam dan Budi Pekerti (salah pilih opsi di Form) |
| 538 | 26-1097-027-9 | KELAS_BEDA | kelas form: 9fq / kelas resmi: 9.F |
| 540 | 26-0941-039-9 | NAMA_BEDA | nama form: Tian / nama resmi: TIAN ADRIANSYAH / sim 0.42 |
| 540 | 26-0941-039-9 | KELAS_BEDA | kelas form: Tian ADRIANSYAH / kelas resmi: 9.B |
| 701 | 26-1214-015-9 | KELAS_BEDA | kelas form: 98.0 / kelas resmi: 9.I |
| 734 | 26-0507-029-8 | MAPEL_DIPETAKAN | mapel dikoreksi manual: IPS -> Pendidikan Agama Islam dan Budi Pekerti (salah pilih opsi di Form) |
| 742 | 26-0898-038-9 | NAMA_BEDA | nama form: Siti / nama resmi: SITI ROBIATUL ADAWIYAH / sim 0.31 |
| 944 | 26-0377-029-7 | NAMA_BEDA | nama form: m.iqbal.s / nama resmi: MUHAMMAD IQBAL SAEFUDIN / sim 0.56 |
| 971 | 26-0268-008-7 | KELAS_BEDA | kelas form: KELAS 7G / kelas resmi: 7.G |
| 977 | 26-0491-013-8 | NAMA_BEDA | nama form: au / nama resmi: FAHRI RAMDHANI AR RASYID / sim 0.08 |
| 977 | 26-0491-013-8 | KELAS_BEDA | kelas form: Fahri ramdhani Ar Rasyid / kelas resmi: 8.B |
| 1056 | 26-0510-032-8 | KELAS_BEDA | kelas form: VIII B/8B / kelas resmi: 8.B |
| 1191 | 26-0443-008-8 | KELAS_BEDA | kelas form: VII A / kelas resmi: 8.A |
| 1221 | 26-0358-010-7 | NAMA_BEDA | nama form: Fakhri / nama resmi: FAKHRI ZHAFRAN KHAIRY / sim 0.44 |
| 1344 | 26-0759-026-8 | KELAS_BEDA | kelas form: H8 / kelas resmi: 8.H |
| 1430 | 26-0268-008-7 | KELAS_BEDA | kelas form: KELAS 7G / kelas resmi: 7.G |
| 1433 | 26-0444-009-8 | NAMA_BEDA | nama form: Budi / nama resmi: BUDI SETIAWAN / sim 0.47 |
| 1451 | 26-0375-027-7 | KELAS_BEDA | kelas form: 7i8 / kelas resmi: 7.I |
| 1456 | 26-0794-018-8 | KELAS_BEDA | kelas form: VIII I (8I) / kelas resmi: 8.I |
| 1642 | 26-0357-009-7 | NAMA_BEDA | nama form: Faeyza / nama resmi: FAEYZA ARKAN AL ZIDNI / sim 0.44 |
| 1676 | 26-0631-024-8 | NAMA_BEDA | nama form: MUHAMMAD / nama resmi: MUHAMMAD DIMAS BASKARA / sim 0.53 |
| 1681 | 26-0232-016-7 | KELAS_BEDA | kelas form: 7F/VII F / kelas resmi: 7.F |
| 1710 | 26-0377-029-7 | NAMA_BEDA | nama form: M.iqbal.s / nama resmi: MUHAMMAD IQBAL SAEFUDIN / sim 0.56 |
| 1751 | 26-0683-034-8 | KELAS_BEDA | kelas form: 8d / kelas resmi: 8.F |
| 1776 | 26-0141-010-7 | KELAS_BEDA | kelas form: Kelas 7D / kelas resmi: 7.D |
| 2064 | 26-0856-038-8 | MAPEL_DIPETAKAN | alias mapel: PKN -> Pendidikan Pancasila |
| 38 | 26-1187-032-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 31 |
| 492 | 26-0566-001-8 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 36 |
| 573 | 26-0327-023-7 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 38 |
| 596 | 26-1050-021-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 36 |
| 663 | 26-1283-041-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 37 |
| 701 | 26-1214-015-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 33,38 |
| 1082 | 26-0926-024-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 40 |
| 1208 | 26-0205-032-7 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 39 |
| 1293 | 26-1225-026-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 33 |
| 1382 | 26-1235-036-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 33 |
| 1423 | 26-0847-029-8 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 38 |
| 1502 | 26-1240-041-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 32,34,39 |
| 1546 | 26-0796-020-8 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 36 |
| 1668 | 26-1154-041-9 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 36 |
| 1797 | 26-0577-012-8 | JAWABAN_KOSONG_DIIMPOR | soal kosong no: 37 |
