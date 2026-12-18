/**
 * KOS ANYELIR 6 - Backend Google Sheets (Apps Script)
 *
 * CARA PASANG:
 * 1. Buat Google Spreadsheet baru (nama bebas, mis. "Database Kos").
 * 2. Menu Extensions > Apps Script, hapus isi bawaan, tempel seluruh file ini.
 * 3. Ubah ADMIN_USER dan ADMIN_PASS di bawah (jangan pakai password contoh).
 * 4. Pilih fungsi "setup" lalu klik Run, izinkan akses saat diminta.
 * 5. Deploy > New deployment > jenis "Web app"
 *      Execute as : Me
 *      Who has access : Anyone
 *    Salin URL web app (berakhiran /exec) ke konstanta API_URL di index.html.
 * 6. Setiap kali kode ini diubah, buat Deploy > Manage deployments > Edit > New version.
 *
 * Password disimpan sebagai hash SHA-256 + salt di sheet "Users", bukan teks asli.
 */

var ADMIN_USER = 'admin';
var ADMIN_PASS = 'GANTI_PASSWORD_INI';

// Folder Google Drive tempat foto KTP disimpan (ID dari link folder)
var FOLDER_KTP_ID = '1XwvA4OFhxgaloUSC3zmz2Fz4Ho4i6aQM'; // folder Foto KTP & Foto Diri
var FOLDER_KOS_ID = '1ougKnXyKDHIITQHPfi8WLnPtLWaNs5UA'; // folder Foto Kos

var SESI_DETIK = 21600; // sesi login 6 jam (batas maksimum CacheService)
var MAX_GAGAL = 5;      // salah password berapa kali sebelum dikunci
var KUNCI_DETIK = 10;   // lama dikunci: 10 detik

var NUM = { id: 1, b: 1, y: 1, j: 1, u: 1, h: 1, hj: 1, hh: 1, dur: 1, sisa: 1 };

var TABEL = {
  Kamar: {
    k: ['nm', 'h', 'kos', 'fasilitas', 'hj', 'hh', 'foto1', 'foto2', 'foto3', 'foto4', 'foto5', 'nonaktif'],
    h: ['No Kamar', 'Harga Per Bulan', 'Kos', 'Fasilitas', 'Harga Per Jam', 'Harga Per Hari', 'Foto 1', 'Foto 2', 'Foto 3', 'Foto 4', 'Foto 5', 'Nonaktif (1=ya)']
  },
  Penyewa: {
    k: ['km', 'n', 'hp', 'st', 'mulai', 'tglKeluar', 'kt', 'kos', 'tipe', 'dur', 'jamMulai', 'selesai', 'prop', 'lunas', 'sisa', 'fd', 'pid'],
    h: ['Kamar', 'Nama', 'No HP', 'Status', 'Mulai Sewa', 'Tgl Keluar', 'Foto KTP (data)', 'Kos', 'Tipe Sewa (jam/hari/bulan)', 'Durasi', 'Jam Mulai', 'Selesai', 'Tagihan Proporsional (1=ya)', 'Lunas (LUNAS/BELUM)', 'Sisa Tagihan', 'Foto Diri (data)', 'ID Penyewa']
  },
  Tagihan: {
    k: ['id', 'n', 'km', 'b', 'y', 'j', 'u', 's', 'tglLunas', 'pid'],
    h: ['ID', 'Nama', 'Kamar', 'Bulan', 'Tahun', 'Total', 'Sudah Dibayar', 'Status (K/L)', 'Tgl Lunas', 'ID Penyewa']
  },
  Bayar: {
    k: ['n', 'j', 'b', 'y', 'tgl', 'km'],
    h: ['Nama', 'Jumlah', 'Bulan Tagihan', 'Tahun Tagihan', 'Tanggal Bayar', 'Kamar']
  },
  Pengeluaran: {
    k: ['n', 'j', 'b', 'y', 'tgl', 'kos'],
    h: ['Keterangan', 'Jumlah', 'Bulan', 'Tahun', 'Tanggal', 'Kos']
  },
  Pendapatan: {
    k: ['n', 'j', 'b', 'y', 'tgl', 'kos'],
    h: ['Keterangan', 'Jumlah', 'Bulan', 'Tahun', 'Tanggal', 'Kos']
  },
  Calon: {
    k: ['id', 'kos', 'km', 'n', 'hp', 'extra', 'tgl', 'tipe', 'dur', 'jamMulai'],
    h: ['ID', 'Kos', 'Kamar', 'Nama', 'No HP', 'Fasilitas Tambahan', 'Tanggal Masuk Data', 'Tipe Sewa', 'Durasi', 'Jam Mulai']
  },
  Kos: {
    k: ['nm', 'pemilik', 'alamat', 'hp', 'kota', 'foto1', 'foto2', 'foto3', 'foto4', 'foto5'],
    h: ['Nama Kos', 'Pemilik', 'Alamat', 'No HP', 'Kota', 'Foto 1', 'Foto 2', 'Foto 3', 'Foto 4', 'Foto 5']
  },
  Fasilitas: { k: ['n'], h: ['Nama Fasilitas'] }
};

var KE_KLIEN = { Kamar: 'K', Penyewa: 'P', Tagihan: 'G', Bayar: 'B', Pengeluaran: 'E', Pendapatan: 'M', Calon: 'C', Kos: 'S' };

/* ---------- SETUP (jalankan sekali dari editor) ---------- */

function setup() {
  if (!ADMIN_PASS || ADMIN_PASS === 'GANTI_PASSWORD_INI' || ADMIN_PASS.length < 6) {
    throw new Error('Ubah ADMIN_PASS di bagian atas file dulu (minimal 6 karakter), lalu jalankan setup lagi.');
  }
  migrasiFasilitas_();
  Object.keys(TABEL).forEach(function (n) { sheet_(n); });
  var su = usersSheet_();
  if (su.getLastRow() < 2) {
    buatUser_(ADMIN_USER, ADMIN_PASS);
    Logger.log('User ' + ADMIN_USER + ' dibuat.');
  } else {
    Logger.log('Sheet Users sudah berisi, user tidak dibuat ulang.');
  }
  Logger.log('Setup selesai. Sekarang lakukan Deploy > New deployment > Web app.');
}

// Menambah user lain: isi nama & password di bawah, pilih fungsi ini, lalu Run.
function tambahUser() {
  var USER_BARU = 'isi_nama_user';
  var PASS_BARU = 'isi_password_min_6';
  buatUser_(USER_BARU, PASS_BARU);
  Logger.log('User ' + USER_BARU + ' ditambahkan.');
}

// Pindahkan daftar fasilitas dari sheet Info ke sheet Fasilitas, lalu hapus sheet Info.
function migrasiFasilitas_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var info = ss.getSheetByName('Info');
  if (!info) return;
  var sh = sheet_('Fasilitas');
  if (sh.getLastRow() < 2) {
    var nilai = '';
    var last = info.getLastRow();
    if (last >= 2) {
      info.getRange(2, 1, last - 1, 2).getValues().forEach(function (r) {
        if (String(r[0]) == 'fasilitasList') nilai = String(r[1] || '');
      });
    }
    var daftar = daftarFasilitas_(nilai);
    if (daftar.length) sh.getRange(2, 1, daftar.length, 2).setValues(daftar.map(function (f) { return [f.n, f.h]; }));
  }
  ss.deleteSheet(info);
}

/* ---------- ENDPOINT ---------- */

function doGet() {
  return json_({ ok: true, app: 'Kos Bina Asri & Bina Lestari' });
}

function doPost(e) {
  var out;
  try {
    var req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    out = route_(req);
  } catch (err) {
    out = { ok: false, error: 'Server error: ' + err.message };
  }
  return json_(out);
}

/* ---------- DATA PUBLIK (tanpa login) ---------- */
// Hanya nomor & harga kamar kosong, serta nomor WA. Tidak ada data penyewa.
function kamarKosong_() {
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  var kamar = bacaTabel_('Kamar', tz).filter(function (k) { return String(k.nonaktif) !== '1'; });
  var penyewa = bacaTabel_('Penyewa', tz);
  var kosDaftar = kosList_(tz, {});
  var waKos = {}, alamatKos = {}, kotaKos = {};
  kosDaftar.forEach(function (k) { waKos[k.nm] = k.hp || ''; alamatKos[k.nm] = k.alamat || ''; kotaKos[k.nm] = k.kota || ''; });
  // Kunci gabungan kos + nomor kamar, karena nomor bisa sama di kos berbeda
  var terisi = {};
  penyewa.forEach(function (p) { if (p.st == 'Aktif') terisi[(p.kos || '') + '|' + p.km] = true; });
  var kosong = kamar
    .filter(function (k) { return !terisi[(k.kos || '') + '|' + k.nm]; })
    .map(function (k) { return { kos: k.kos || '', nm: k.nm, h: k.h, hj: k.hj || 0, hh: k.hh || 0, fasilitas: k.fasilitas || '' }; });
  var fotoKos = {};
  kosDaftar.forEach(function (k) { fotoKos[k.nm] = [k.foto1, k.foto2, k.foto3, k.foto4, k.foto5].filter(Boolean); });
  var semua = kamar.map(function (k) {
    return { kos: k.kos || '', nm: k.nm, h: k.h, hj: k.hj || 0, hh: k.hh || 0, fasilitas: k.fasilitas || '', terisi: !!terisi[(k.kos || '') + '|' + k.nm], foto: [k.foto1, k.foto2, k.foto3, k.foto4, k.foto5].filter(Boolean) };
  });
  return {
    ok: true,
    semua: semua,
    kosong: kosong,
    wa: waKos,
    alamat: alamatKos,
    kota: kotaKos,
    daftarKos: kosDaftar.map(function (k) { return k.nm; }),
    nama: kosDaftar.map(function (k) { return k.nm; }).join(' & ') || 'Kos',
    fasilitasList: bacaTabel_('Fasilitas', tz).map(function (f) { return { n: f.n, h: f.h }; }),
    fotoKos: fotoKos
  };
}

// Daftar fasilitas (nama + harga tambahan per bulan) disimpan sebagai teks JSON di sheet Info
function daftarFasilitas_(teks) {
  try {
    var a = JSON.parse(String(teks || '[]'));
    if (!Array.isArray(a)) return [];
    return a.filter(function (f) { return f && f.n; }).map(function (f) { return { n: String(f.n), h: Number(f.h) || 0 }; });
  } catch (err) {
    return [];
  }
}

/* ---------- CALON PENYEWA ---------- */
// Dikirim dari halaman publik (tanpa login). Sheet Calon tidak ikut ditimpa saat admin menyimpan.
function bersih_(v, maks) {
  return String(v === undefined || v === null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().substring(0, maks);
}

function calonBaru_(req) {
  var kos = bersih_(req.kos, 60), km = bersih_(req.km, 30), n = bersih_(req.n, 80);
  var hp = bersih_(req.hp, 30).replace(/[^\d+]/g, ''), extra = bersih_(req.extra, 300);
  var tipe = bersih_(req.tipe, 10);
  if (['jam', 'hari', 'bulan'].indexOf(tipe) < 0) tipe = 'bulan';
  var dur = Math.floor(Number(req.dur) || 1);
  if (dur < 1) dur = 1;
  if (dur > 999) dur = 999;
  var jamMulai = bersih_(req.jamMulai, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jamMulai)) jamMulai = '';
  if (!n) return { ok: false, error: 'Isi nama Anda.' };
  if (hp.length < 8) return { ok: false, error: 'Isi nomor HP yang benar.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Server sibuk, coba lagi.' };
  try {
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    var kamar = bacaTabel_('Kamar', tz).filter(function (k) { return k.nm == km && (k.kos || '') == kos; });
    if (!kamar.length) return { ok: false, error: 'Kamar tidak ditemukan.' };
    var ada = bacaTabel_('Calon', tz);
    if (ada.length >= 200) return { ok: false, error: 'Daftar calon penuh, hubungi pemilik.' };
    var dobel = ada.some(function (c) { return c.n == n && c.km == km && c.kos == kos; });
    if (dobel) return { ok: true };
    var sh = sheet_('Calon');
    var def = TABEL.Calon;
    var tgl = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm');
    var row = { id: new Date().getTime(), kos: kos, km: km, n: n, hp: hp, extra: extra, tgl: tgl, tipe: tipe, dur: dur, jamMulai: jamMulai };
    var r = sh.getLastRow() + 1;
    var rg = sh.getRange(r, 1, 1, def.k.length);
    rg.setNumberFormats([def.k.map(function (k) { return NUM[k] ? '0' : '@'; })]);
    rg.setValues([def.k.map(function (k) { return row[k]; })]);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

function calonHapus_(id) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Server sibuk, coba lagi.' };
  try {
    var sh = sheet_('Calon');
    var last = sh.getLastRow();
    if (last < 2) return { ok: true };
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = ids.length - 1; i >= 0; i--) {
      if (Number(ids[i][0]) === Number(id)) sh.deleteRow(i + 2);
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- FOTO KTP DI GOOGLE DRIVE ---------- */
// Foto baru (data:image/...) diunggah ke folder privat milik pemilik script.
// Sheet hanya menyimpan link. Foto yang sudah berupa link dibiarkan apa adanya.
// Unggah foto tanpa membatalkan seluruh penyimpanan. Kalau gagal, catat alasannya dan kembalikan kosong.
// Kalau upload gagal, pakai link foto lama (cadangan) supaya foto tidak hilang dari data penyewa
function fotoAman_(isi, nama, label, gagal, cadangan) {
  try {
    return fotoKeDrive_(isi, nama);
  } catch (err) {
    gagal.push(label + ' ' + nama + ': ' + err.message);
    return String(cadangan || '').indexOf('https://') === 0 ? cadangan : '';
  }
}

function fotoKeDrive_(kt, nama) {
  if (!kt || String(kt).indexOf('data:image') !== 0) return kt || '';
  var folder = DriveApp.getFolderById(FOLDER_KTP_ID);
  var m = String(kt).match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) return '';
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'KTP_' + nama + '_' + new Date().getTime());
  var file = folder.createFile(blob);
  // Foto bisa dilihat siapa saja yang punya link (supaya tampil di browser mana pun)
  bagikanFoto_(file);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1000';
}

// Membagikan foto ke 'siapa saja yang punya link'. Kalau kebijakan Drive melarang, foto tetap tersimpan (privat).
function bagikanFoto_(file) {
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (err) {
    Logger.log('Foto tetap tersimpan, tapi tidak bisa dibagikan: ' + err.message);
  }
}

function cariAtauBuatFolder_(nama) {
  var it = DriveApp.getFoldersByName(nama);
  return it.hasNext() ? it.next() : DriveApp.createFolder(nama);
}

/* ---------- DAFTAR KOS ---------- */
// Dibaca dari sheet Kos. Kalau belum ada, dua kos lama dipakai dengan nomor WA dari sheet Info.
function kosList_(tz, info) {
  var baris = bacaTabel_('Kos', tz).filter(function (k) { return k.nm; });
  return baris;
}

/* ---------- SIMPAN DAFTAR KOS (admin) ---------- */
function kosSimpan_(daftar) {
  if (!Array.isArray(daftar)) return { ok: false, error: 'Data kos tidak valid.' };
  var gagalKos = [];
  var bersihDaftar = daftar.map(function (k) {
    var nm = bersih_(k.nm, 60);
    var foto = function (f) {
      try { return fotoKosKeDrive_(String(f || ''), nm); } catch (err) { gagalKos.push('Foto kos ' + nm + ': ' + err.message); return ''; }
    };
    return { nm: nm, pemilik: bersih_(k.pemilik, 80), alamat: bersih_(k.alamat, 200), hp: bersih_(k.hp, 30), kota: bersih_(k.kota, 60), foto1: foto(k.foto1), foto2: foto(k.foto2), foto3: foto(k.foto3), foto4: foto(k.foto4), foto5: foto(k.foto5) };
  }).filter(function (k) { return k.nm; });
  var nama = {};
  for (var i = 0; i < bersihDaftar.length; i++) {
    if (nama[bersihDaftar[i].nm]) return { ok: false, error: 'Nama kos ' + bersihDaftar[i].nm + ' ganda.' };
    nama[bersihDaftar[i].nm] = true;
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Server sibuk, coba lagi.' };
  try {
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    var lama = kosList_(tz, {}).map(function (k) { return k.nm; });
    var terpakai = {};
    ['Kamar', 'Penyewa', 'Pengeluaran', 'Pendapatan', 'Calon'].forEach(function (t) {
      bacaTabel_(t, tz).forEach(function (r) { if (r.kos) terpakai[r.kos] = true; });
    });
    var hilang = lama.filter(function (nm) { return nama[nm] === undefined; });
    var yangDipakai = hilang.filter(function (nm) { return terpakai[nm]; });
    if (yangDipakai.length) return { ok: false, error: 'Kos ' + yangDipakai.join(', ') + ' masih punya data (kamar, penyewa, pengeluaran, atau calon), tidak bisa dihapus.' };
    var fotoKosLama = idFotoKosLama_(tz);
    var sh = sheet_('Kos');
    var def = TABEL.Kos;
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, def.k.length).clearContent();
    if (bersihDaftar.length) {
      sh.getRange(2, 1, bersihDaftar.length, def.k.length).setValues(bersihDaftar.map(function (k) {
        return def.k.map(function (c) { return k[c] || ''; });
      }));
    }
    buangFotoKosYatim_(fotoKosLama, bersihDaftar);
    return { ok: true, gagal: gagalKos };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

// Id semua foto kos (5 slot per kos) yang tersimpan di sheet Kos sekarang
function idFotoKosLama_(tz) {
  try {
    var ids = [];
    bacaTabel_('Kos', tz).forEach(function (k) {
      ['foto1', 'foto2', 'foto3', 'foto4', 'foto5'].forEach(function (f) {
        var id = idFotoDrive_(k[f]);
        if (id) ids.push(id);
      });
    });
    return ids;
  } catch (err) {
    return [];
  }
}

// Foto kos yang tadinya dipakai tapi sekarang tidak ada lagi di daftar kos dipindah ke Sampah Drive
function buangFotoKosYatim_(idLama, daftarBaru) {
  try {
    var dipakai = {};
    (daftarBaru || []).forEach(function (k) {
      ['foto1', 'foto2', 'foto3', 'foto4', 'foto5'].forEach(function (f) {
        var id = idFotoDrive_(k[f]);
        if (id) dipakai[id] = true;
      });
    });
    idLama.forEach(function (id) {
      if (!dipakai[id]) {
        try { DriveApp.getFileById(id).setTrashed(true); } catch (e) { Logger.log('Gagal membuang foto kos ' + id + ': ' + e.message); }
      }
    });
  } catch (err) {
    Logger.log('Gagal membuang foto kos lama: ' + err.message);
  }
}

// Foto kos (data:image) diunggah ke folder 'Foto Kos' di Drive, sheet hanya menyimpan link
function fotoKosKeDrive_(isi, nama) {
  if (!isi || String(isi).indexOf('data:image') !== 0) return isi || '';
  var m = String(isi).match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) return '';
  var folder = DriveApp.getFolderById(FOLDER_KOS_ID);
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'KOS_' + nama + '_' + new Date().getTime());
  var file = folder.createFile(blob);
  // Foto kos ditampilkan ke calon penyewa di halaman publik, jadi bisa dilihat siapa saja yang punya link
  bagikanFoto_(file);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1000';
}

// Id semua foto kamar (5 slot per kamar) yang tersimpan di sheet Kamar sekarang
function idFotoKamarLama_() {
  try {
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    var ids = [];
    bacaTabel_('Kamar', tz).forEach(function (k) {
      ['foto1', 'foto2', 'foto3', 'foto4', 'foto5'].forEach(function (f) {
        var id = idFotoDrive_(k[f]);
        if (id) ids.push(id);
      });
    });
    return ids;
  } catch (err) {
    return [];
  }
}

// Foto kamar (data:image) diunggah ke folder Foto Kamar di Drive, sheet hanya menyimpan link
function fotoKamarKeDrive_(isi, nama) {
  if (!isi || String(isi).indexOf('data:image') !== 0) return isi || '';
  var m = String(isi).match(/^data:(image\/[a-z]+);base64,(.+)$/);
  if (!m) return '';
  var folder = DriveApp.getFolderById(FOLDER_KOS_ID); // sama dengan folder Foto Kos
  var blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'KAMAR_' + nama + '_' + new Date().getTime());
  var file = folder.createFile(blob);
  bagikanFoto_(file);
  return 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1000';
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function route_(req) {
  if (req.action === 'login') return login_(req);
  if (req.action === 'kamarKosong') return kamarKosong_();
  if (req.action === 'calonBaru') return calonBaru_(req);
  var user = cekToken_(req.token);
  if (!user) return { ok: false, auth: false, error: 'Sesi habis, silakan login lagi.' };
  switch (req.action) {
    case 'load': return { ok: true, user: user, data: muat_() };
    case 'save': return simpan_(req.data);
    case 'calonHapus': return calonHapus_(req.id);
    case 'kosSimpan': return kosSimpan_(req.daftar);
    case 'gantiPassword': return gantiPassword_(user, req);
    case 'logout':
      CacheService.getScriptCache().remove('t_' + req.token);
      return { ok: true };
  }
  return { ok: false, error: 'Aksi tidak dikenal.' };
}

/* ---------- LOGIN & USER ---------- */

function login_(req) {
  var u = String(req.user || '').trim().toLowerCase();
  var p = String(req.pass || '');
  if (!u || !p) return { ok: false, error: 'Isi user dan password.' };
  var cache = CacheService.getScriptCache();
  var kf = 'f_' + u;
  var gagal = Number(cache.get(kf) || 0);
  if (gagal >= MAX_GAGAL) return { ok: false, error: 'Terlalu banyak percobaan salah. Coba lagi 15 menit lagi.' };
  var row = cariUser_(u);
  if (!row || !sama_(hash_(row.salt, p), row.hash)) {
    cache.put(kf, String(gagal + 1), KUNCI_DETIK);
    return { ok: false, error: 'User atau password salah.' };
  }
  cache.remove(kf);
  var token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('t_' + token, row.user, SESI_DETIK);
  return { ok: true, token: token, user: row.user };
}

function cekToken_(token) {
  if (!token) return null;
  return CacheService.getScriptCache().get('t_' + token);
}

function gantiPassword_(user, req) {
  var lama = String(req.lama || ''), baru = String(req.baru || '');
  if (baru.length < 6) return { ok: false, error: 'Password baru minimal 6 karakter.' };
  var row = cariUser_(user);
  if (!row || !sama_(hash_(row.salt, lama), row.hash)) return { ok: false, error: 'Password lama salah.' };
  var salt = Utilities.getUuid();
  var sh = usersSheet_();
  sh.getRange(row.baris, 2, 1, 2).setValues([[hash_(salt, baru), salt]]);
  return { ok: true };
}

function usersSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Users');
  if (!sh) {
    sh = ss.insertSheet('Users');
    sh.getRange(1, 1, 1, 3).setValues([['User', 'Hash Password', 'Salt']]).setFontWeight('bold');
    sh.getRange('A:C').setNumberFormat('@');
    sh.setFrozenRows(1);
  }
  return sh;
}

function cariUser_(u) {
  var sh = usersSheet_();
  var last = sh.getLastRow();
  if (last < 2) return null;
  var v = sh.getRange(2, 1, last - 1, 3).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).trim().toLowerCase() === u) {
      return { baris: i + 2, user: String(v[i][0]).trim(), hash: String(v[i][1]), salt: String(v[i][2]) };
    }
  }
  return null;
}

function buatUser_(user, pass) {
  user = String(user).trim().toLowerCase();
  if (!user) throw new Error('Nama user kosong.');
  if (String(pass).length < 6) throw new Error('Password minimal 6 karakter.');
  if (cariUser_(user)) throw new Error('User ' + user + ' sudah ada.');
  var salt = Utilities.getUuid();
  var sh = usersSheet_();
  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, 3).setNumberFormat('@').setValues([[user, hash_(salt, pass), salt]]);
}

function hash_(salt, pass) {
  var h = salt + ':' + pass;
  for (var i = 0; i < 500; i++) {
    var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + ':' + salt, Utilities.Charset.UTF_8);
    h = b.map(function (x) { x = x < 0 ? x + 256 : x; return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  return h;
}

function sama_(a, b) {
  if (a.length !== b.length) return false;
  var r = 0;
  for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/* ---------- DATA ---------- */

function sheet_(nama) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(nama);
  if (!sh) {
    sh = ss.insertSheet(nama);
    var def = TABEL[nama];
    sh.getRange(1, 1, 1, def.h.length).setValues([def.h]).setFontWeight('bold').setBackground('#dcfce7');
    sh.setFrozenRows(1);
  } else {
    // Sheet lama: pastikan judul kolom baru ikut tertulis (data tidak disentuh)
    var defL = TABEL[nama];
    if (defL) {
      var judulLama = sh.getRange(1, 1, 1, defL.h.length).getValues()[0];
      var beda = defL.h.some(function (h, i) { return judulLama[i] !== h; });
      if (beda) sh.getRange(1, 1, 1, defL.h.length).setValues([defL.h]).setFontWeight('bold').setBackground('#dcfce7');
    }
  }
  return sh;
}

function muat_() {
  var out = {};
  var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  Object.keys(KE_KLIEN).forEach(function (nama) {
    out[KE_KLIEN[nama]] = bacaTabel_(nama, tz);
  });
  // Hanya pemilik dan daftar fasilitas yang disimpan di sheet Info. Nama & kota diambil dari sheet Kos.
  var info = { fasilitasList: JSON.stringify(bacaTabel_('Fasilitas', tz).map(function (f) { return { n: f.n, h: f.h }; })) };
  out.INFO = info;
  return out;
}

function bacaTabel_(nama, tz) {
  var def = TABEL[nama];
  var sh = sheet_(nama);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, def.k.length).getValues();
  var rows = [];
  vals.forEach(function (row) {
    if (row.every(function (c) { return c === '' || c === null; })) return;
    var o = {};
    def.k.forEach(function (k, i) {
      var v = row[i];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      if (NUM[k]) v = Number(v) || 0; else v = (v === null || v === undefined) ? '' : String(v);
      o[k] = v;
    });
    rows.push(o);
  });
  return rows;
}

function simpan_(d) {
  if (!d) return { ok: false, error: 'Data kosong.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'Server sibuk, coba lagi.' };
  try {
    ['K', 'P', 'G', 'B', 'E', 'M'].forEach(function (c) {
      if (!Array.isArray(d[c])) throw new Error('Format data ' + c + ' salah.');
    });
    var gagalFoto = [];
    var fotoKamarLama = idFotoKamarLama_();
    // Foto kamar (5 slot) diunggah dulu; kegagalan dicatat per foto, data kamar tetap tersimpan
    (d.K || []).forEach(function (k) {
      ['foto1', 'foto2', 'foto3', 'foto4', 'foto5'].forEach(function (f) {
        try { k[f] = fotoKamarKeDrive_(k[f], k.nm + '_' + f); } catch (err) { gagalFoto.push('Foto kamar ' + k.nm + ': ' + err.message); k[f] = ''; }
      });
    });
    tulisLabel_('Kamar', d.K);
    buangFotoKosYatim_(fotoKamarLama, d.K);
    var ktLama = ktDriveLama_();
    var fdLama = fdDriveLama_();
    var ktP = (d.P || []).map(function (p) { return fotoAman_(p.kt, p.n, 'Foto KTP', gagalFoto, p.ktLama); });
    (d.P || []).forEach(function (p, i) { p.kt = ktP[i]; });
    var fdP = (d.P || []).map(function (p) { return fotoAman_(p.fd, 'DIRI_' + p.n, 'Foto diri', gagalFoto, p.fdLama); });
    (d.P || []).forEach(function (p, i) { p.fd = fdP[i]; });
    tulisLabel_('Penyewa', d.P);
    buangFotoYatim_(ktLama, d.P);
    buangFotoYatim_(fdLama, d.P, 'fd');
    tulisLabel_('Tagihan', d.G);
    tulisLabel_('Bayar', d.B);
    tulisLabel_('Pengeluaran', d.E);
    tulisLabel_('Pendapatan', d.M || []);
    var info = d.INFO || {};
    if (info.fasilitasList !== undefined) tulis_('Fasilitas', daftarFasilitas_(info.fasilitasList));
    return { ok: true, waktu: new Date().toISOString(), kt: (d.P || []).map(function (p) { return p.kt || ''; }), fd: (d.P || []).map(function (p) { return p.fd || ''; }), gagal: gagalFoto, fk: (d.K || []).map(function (k) { return [k.foto1 || '', k.foto2 || '', k.foto3 || '', k.foto4 || '', k.foto5 || '']; }) };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

// Id file foto KTP (link Drive buatan script ini) yang tersimpan di sheet Penyewa sekarang
function idFotoDrive_(url) {
  var m = String(url || '').match(/^https:\/\/drive\.google\.com\/thumbnail\?id=([A-Za-z0-9_-]+)/);
  return m ? m[1] : '';
}

function fdDriveLama_() {
  try {
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    return bacaTabel_('Penyewa', tz).map(function (p) { return idFotoDrive_(p.fd); }).filter(Boolean);
  } catch (err) {
    return [];
  }
}

function ktDriveLama_() {
  try {
    var tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    return bacaTabel_('Penyewa', tz).map(function (p) { return idFotoDrive_(p.kt); }).filter(Boolean);
  } catch (err) {
    return [];
  }
}

// Foto yang tadinya dipakai tapi sekarang tidak ada lagi di data Penyewa dipindah ke Sampah Drive
function buangFotoYatim_(idLama, penyewaBaru, kolom) {
  try {
    var dipakai = {};
    (penyewaBaru || []).forEach(function (p) {
      var id = idFotoDrive_(p[kolom || 'kt']);
      if (id) dipakai[id] = true;
    });
    idLama.forEach(function (id) {
      if (!dipakai[id]) DriveApp.getFileById(id).setTrashed(true);
    });
  } catch (err) {
    Logger.log('Gagal membuang foto lama: ' + err.message);
  }
}

// Tulis ke sheet dengan label: kalau gagal, pesan error menyebut sheet mana yang bermasalah
function tulisLabel_(nama, rows) {
  try {
    tulis_(nama, rows);
  } catch (err) {
    throw new Error('Gagal tulis sheet ' + nama + ': ' + err.message);
  }
}

function tulis_(nama, rows) {
  var def = TABEL[nama];
  var sh = sheet_(nama);
  var n = def.k.length;
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, n).clearContent();
  if (!rows.length) return;
  var vals = rows.map(function (r) {
    return def.k.map(function (k) {
      var v = r[k];
      if (NUM[k]) return Number(v) || 0;
      v = (v === undefined || v === null) ? '' : String(v);
      if (v.length > 45000) v = ''; // batas sel Google Sheets 50.000 karakter
      return v;
    });
  });
  var fmt = rows.map(function () {
    return def.k.map(function (k) { return NUM[k] ? '0' : '@'; });
  });
  var rg = sh.getRange(2, 1, vals.length, n);
  rg.setNumberFormats(fmt);
  rg.setValues(vals);
}
