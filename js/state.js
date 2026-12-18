/* ===== DATA BERSAMA & RENDER ===== */
// Setiap halaman mendaftar ke PAGES lewat js/page-*.js
const PAGES = {};

let K = [], P = [], G = [], B = [], E = [], M = [];
let CL = [];          // calon penyewa dari halaman publik (sheet Calon, tidak ikut disimpan massal)
let INFO = { fasilitasList: '[]' };
let TOKEN = localStorage.getItem('kos3_token') || '';
let USER = localStorage.getItem('kos3_user') || '';
let VIEW = 'h';
let DAFTAR_KOS_DATA = []; // daftar kos dari sheet Kos (diisi saat load)
let FIL = 'K';        // filter tagihan: K = kredit, L = lunas
let eid = -1;         // indeks/ID item yang sedang diedit
let ktTmp = '';       // foto KTP saat edit penyewa

const ada = n => P.find(p => p.n == n);
const sah = bb => G.some(g => g.n == bb.n && g.b == bb.b && g.y == bb.y);

// Fasilitas tambahan penyewa (teks JSON [{n,h}]) dan total biayanya per bulan
function fasExtraList(p) {
  try {
    const a = JSON.parse(p.fasExtra || '[]');
    return Array.isArray(a) ? a.filter(f => f && f.n).map(f => ({ n: String(f.n), h: Number(f.h) || 0 })) : [];
  } catch (e) { return []; }
}

// Fasilitas tambahan tidak dikenai biaya. Tagihan hanya dari harga sewa kamar.
function biayaExtra(p) {
  return 0;
}

// Tanggal tagihan bulan b/tahun y muncul = tanggal mulai sewa penyewa (maks. hari terakhir bulan itu)
// Tipe sewa: jam, hari, bulan. Penyewa lama tanpa tipe (atau bertipe tahunan) dianggap bulanan.
function tipeSewa(p) { return ['jam', 'hari'].indexOf(p.tipe) >= 0 ? p.tipe : 'bulan'; }

// Kamar dianggap terisi jika ada penyewa Aktif di kamar itu. kecuali = indeks penyewa di P yang diabaikan (saat edit).
function kamarTerisi(nm, kos, kecuali) {
  return P.some((p, i) => i !== kecuali && p.st == 'Aktif' && p.km == nm && (p.kos || 'Bina Asri') == (kos || 'Bina Asri'));
}

function kamarDari(p) {
  return K.find(k => k.nm == p.km && (!p.kos || (k.kos || 'Bina Asri') == p.kos)) || K.find(k => k.nm == p.km);
}

// Harga dasar satu tagihan menurut tipe sewa (bulanan = harga bulanan kamar)
function hargaSewa(p, km) {
  const t = tipeSewa(p), d = Math.max(1, +p.dur || 1);
  if (t == 'jam') return (km.hj || 0) * d;
  if (t == 'hari') return (km.hh || 0) * d;
  return km.h;
}

// Porsi tagihan bulan b/tahun y. Hanya bulanan baru (prop=1) di bulan pertama yang proporsional,
// dihitung dari tanggal mulai sampai akhir bulan (tanggal mulai ikut dihitung), memakai hari sebenarnya.
// Peralihan bulanan lama (tanpa prop=1) ke tagihan tiap tanggal 1: bulan peralihan proporsional
// dari tanggal mulai sewa sampai akhir bulan, bulan sesudahnya penuh dan muncul tiap tanggal 1.
const PERALIHAN_LAMA = { y: 2027, b: 1 };
function bulanLama(p) { return tipeSewa(p) == 'bulan' && String(p.prop) != '1'; }
function kePeralihan(b, y) { return y * 12 + b - (PERALIHAN_LAMA.y * 12 + PERALIHAN_LAMA.b); }

function porsiAwal(p, b, y) {
  if (bulanLama(p) && kePeralihan(b, y) == 0) {
    const dim0 = new Date(y, b, 0).getDate(), hr0 = Math.min(+String(p.mulai || '').split('-')[2] || 1, dim0);
    return (dim0 - hr0 + 1) / dim0;
  }
  return 1; // bulanan baru: tagihan selalu harga penuh, tidak diprorata
}

function tglMuncul(p, b, y) {
  const m = String(p.mulai || '').split('-');
  const hr = +m[2] || 1;
  // Bulanan baru: setelah bulan pertama, tagihan muncul tiap tanggal 1
  if (tipeSewa(p) == 'bulan' && String(p.prop) == '1' && !(+m[0] == y && +m[1] == b)) return new Date(y, b - 1, 1);
  // Bulanan lama: mulai bulan sesudah peralihan, tagihan muncul tiap tanggal 1
  if (bulanLama(p) && kePeralihan(b, y) > 0) return new Date(y, b - 1, 1);
  return new Date(y, b - 1, Math.min(hr, new Date(y, b, 0).getDate()));
}

// Teks periode tagihan penyewa bulanan untuk bulan b/tahun y: bulan pertama dihitung
// dari tanggal mulai sewa sampai akhir bulan, bulan-bulan berikutnya penuh (1 s/d akhir bulan).
// Dipakai card Tagihan dan card Data Penyewa.
function periodeSewaBulan(p, b, y) {
  if (tipeSewa(p) != 'bulan') return '';
  const m = String(p.mulai || '').split('-');
  if (+m[0] > y || (+m[0] == y && +m[1] > b)) return ''; // belum mulai sewa di bulan ini
  const akhir = new Date(y, b, 0).getDate();
  const mk = y + '-' + String(b).padStart(2, '0');
  if ((+m[0] == y && +m[1] == b && String(p.prop) == '1') || (bulanLama(p) && kePeralihan(b, y) == 0)) {
    const hr = Math.min(+m[2] || 1, akhir);
    return fTgl(mk + '-' + String(hr).padStart(2, '0')) + ' s/d ' + fTgl(mk + '-' + String(akhir).padStart(2, '0'));
  }
  if (String(p.prop) == '1') return '1 s/d ' + akhir + ' ' + BLN[b] + ' ' + y;
  return '';
}

// Kunci bulan dari tanggal mulai sewa, dipakai memasangkan tagihan jam/hari dengan sewanya
function bulanMulai_(p) {
  const m = String(p.mulai || '').split('-');
  return (+m[0] || 0) + '-' + (+m[1] || 0);
}

// Tagihan baru langsung mengisi jumlah yang sudah dibayar dari riwayat bayar bulan yang sama,
// supaya bulan yang sudah lunas tidak muncul lagi sebagai belum lunas.
function tagihanBaru_(p, b, y, total) {
  const bayar = B.filter(x => x.n == p.n && x.b == b && x.y == y);
  const u = Math.min(total, bayar.reduce((a, x) => a + (+x.j || 0), 0));
  const lunas = total > 0 && u >= total;
  const tglBayar = bayar.map(x => String(x.tgl || '')).sort().pop() || '';
  return { id: newId(), pid: p.pid || '', n: p.n, km: p.km, b: b, y: y, j: total, u: u, s: lunas ? 'L' : 'K', tglLunas: lunas ? tglBayar : '' };
}

// Memberi ID baru ke tagihan yang ID-nya sama dengan tagihan lain (data lama yang terlanjur bentrok)
function perbaikiIdTagihan_() {
  P.forEach(p => { if (!p.pid) p.pid = newId(); });
  const sudah = new Set();
  G.forEach(g => {
    if (sudah.has(String(g.id))) g.id = newId();
    sudah.add(String(g.id));
  });
}

// Buat tagihan bulanan otomatis untuk penyewa aktif, mulai dari tanggal sewa tiap bulan.
// Sewa jam/hari yang diulang di bulan yang sama tetap dapat tagihan baru: tagihan dipasangkan
// dengan urutan sewa bernama sama pada bulan mulai sewa, bukan sekadar nama + bulan.
function buatTagihan() {
  const now = new Date(), cy = now.getFullYear(), cb = now.getMonth() + 1;
  let ch = false;
  P.forEach(p => {
    if (p.st == 'Keluar') return;
    const km = kamarDari(p);
    if (!km) return;
    const m = String(p.mulai || '').split('-');
    let y = +m[0] || cy, b = +m[1] || cb;
    if (y < 2000) y = 2000;
    if (tipeSewa(p) != 'bulan') {
      // Nama dipakai tipe campuran (jam/hari + bulanan): pakai perilaku lama agar aman
      if (P.some(q => q.n == p.n && tipeSewa(q) == 'bulan')) return;
      const sewaSebulan = P.filter(q => q.n == p.n && q.km == p.km && tipeSewa(q) != 'bulan' && bulanMulai_(q) == y + '-' + b);
      const tagihanSebulan = G.filter(g => g.n == p.n && g.km == p.km && g.b == b && g.y == y);
      if (tagihanSebulan.length > sewaSebulan.indexOf(p)) return;
      if (tglMuncul(p, b, y) > now) return;
      const total = hargaSewa(p, km) + biayaExtra(p);
      if (total > 0) {
        G.push(tagihanBaru_(p, b, y, total));
        ch = true;
      }
      return;
    }
    while (y < cy || (y == cy && b <= cb)) {
      if (tglMuncul(p, b, y) > now) break;
      if (!G.find(g => (g.pid ? g.pid == p.pid : (g.n == p.n && g.km == p.km && tagihanMilik_(g, p) === p)) && g.b == b && g.y == y)) {
        const porsi = porsiAwal(p, b, y);
        const total = porsi < 1 ? Math.round(hargaSewa(p, km) * porsi) + Math.round(biayaExtra(p) * porsi) : hargaSewa(p, km) + biayaExtra(p);
        if (total > 0) {
          G.push(tagihanBaru_(p, b, y, total));
          ch = true;
        }
      }
      b++;
      if (b > 12) { b = 1; y++; }
    }
  });
  return ch;
}

// Apakah waktu sewa jam/hari sudah habis? Per jam: habis tepat pada jam Selesai.
// Harian: cek in bebas, cek out jam 07:00 pada tanggal Selesai (ke esokannya).
// Keluar selalu MANUAL oleh pemilik (cek fisik + pengembalian kunci); fungsi ini
// hanya untuk menampilkan peringatan merah di card.
function waktuHabis(p) {
  if (tipeSewa(p) == 'bulan' || !p.mulai) return false;
  const pad2 = n => String(n).padStart(2, '0');
  const kini = new Date();
  const kiniStr = kini.getFullYear() + '-' + pad2(kini.getMonth() + 1) + '-' + pad2(kini.getDate()) + ' ' + pad2(kini.getHours()) + ':' + pad2(kini.getMinutes());
  let batas = String(p.selesai || '');
  if (!batas) batas = hitungSelesai(tipeSewa(p), p.mulai, p.jamMulai, p.dur);
  if (!batas) return false;
  if (batas.indexOf(' ') < 0) batas = batas + ' 07:00'; // harian: cek out jam 07:00
  return kiniStr >= batas;
}

// Cari tagihan yang dimiliki satu riwayat bayar. Kalau ada beberapa tagihan bernama sama di
// bulan yang sama (sewa ulang), pembayaran dibaca urut: mengisi tagihan pertama sampai penuh,
// lalu tagihan berikutnya.
function tagihanDariBayar_(x) {
  const kandidat = G.filter(g => g.n == x.n && g.b == x.b && g.y == x.y && (!x.km || g.km == x.km));
  if (!kandidat.length) return null;
  if (kandidat.length == 1) return kandidat[0];
  let k = 0, sisa = kandidat[0].j;
  const bayar = B.filter(b => b.n == x.n && b.b == x.b && b.y == x.y && (!x.km || b.km == x.km));
  for (let i = 0; i < bayar.length; i++) {
    if (bayar[i] === x) return kandidat[k];
    sisa -= bayar[i].j;
    while (sisa <= 0 && k < kandidat.length - 1) { k++; sisa += kandidat[k].j; }
  }
  return kandidat[k];
}

// Status lunas & sisa per penyewa, dihitung dari semua tagihan (G) yang namanya sama.
// Nilainya ikut disimpan ke kolom lunas & sisa di sheet Penyewa.
function hitungLunasSisa() {
  P.forEach(p => {
    const ts = G.filter(g => g.n == p.n && g.km == p.km && tagihanMilik_(g, p) === p);
    if (!ts.length) { p.lunas = ''; p.sisa = 0; return; }
    const sisa = ts.reduce((a, g) => a + Math.max(0, (g.j || 0) - (g.u || 0)), 0);
    p.sisa = sisa;
    p.lunas = sisa > 0 ? 'BELUM' : 'LUNAS';
  });
}

function rHead() {
  // Judul diambil dari nama kos di menu Kos, misalnya "Bina Asri & Bina Lestari"
  const judul = DAFTAR_KOS_DATA.length ? DAFTAR_KOS_DATA.map(k => k.nm).join(' & ') : 'Kos';
  $('sNama').textContent = judul;
  // Kota diambil dari menu Kos; kota yang sama hanya tampil sekali
  const kota = [...new Set(DAFTAR_KOS_DATA.map(k => k.kota).filter(Boolean))].join(' & ');
  $('sSub').textContent = kota;
  $('hNama').textContent = judul;
  $('hSub').textContent = kota;
  $('sUser').textContent = USER;
  document.title = judul;
}

// Gambar ulang semua halaman
function R() {
  const ch = buatTagihan();
  hitungLunasSisa();
  rHead();
  MENU.forEach(k => PAGES[k].render());
  if (ch) jadwalSimpan();
}

// Ubah data lalu simpan ke spreadsheet
function commit() {
  R();
  jadwalSimpan();
}
