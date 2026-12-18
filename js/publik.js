/* ===== TAMPILAN PUBLIK: KAMAR PER KOS (tanpa login) ===== */

let DAFTAR_KOS = []; // diisi dari server
let SEMUA_DATA = [];     // semua kamar (kosong & terisi), dari server
let WA_DATA = {};        // nomor WA per kos
let NAMA_KOS = 'Kos';    // judul dari server
let KOTA_DATA = {};     // kota per kos, dari server
let PILIH_KOS = ''; // kos yang sedang ditampilkan
let FAS_LIST = [];       // daftar fasilitas + harga tambahan, dari server
let KAMAR_AKTIF = null;  // kamar yang sedang dibuka di modal
let ALAMAT_DATA = {};    // alamat per kos, dari server
let TATA_TERTIB = [];    // tata tertib kos, dari server

// Ambil data kamar dari server. Tidak memerlukan token.
async function ambilKosong() {
  const r = await api({ action: 'kamarKosong' });
  if (!r.ok) throw new Error(r.error || 'Gagal memuat data kamar');
  return r;
}

// Bentuk tautan WhatsApp dengan pesan otomatis untuk satu kamar.
// Pilihan tipe sewa: field harga di data kamar (hj = jam, hh = hari, h = bulan)
const TIPE_HARGA = [
  { t: 'jam', l: 'Per jam', s: 'jam', f: 'hj' },
  { t: 'hari', l: 'Harian', s: 'hari', f: 'hh' },
  { t: 'bulan', l: 'Bulanan', s: 'bulan', f: 'h' }
];
let TIPE_AKTIF = 'bulan';

function infoTipe(k, t) {
  const d = TIPE_HARGA.find(x => x.t === t) || TIPE_HARGA[2];
  return { l: d.l, s: d.s, h: k[d.f] || 0 };
}

// Blok harga di modal: tombol tipe sewa (hanya yang harganya terisi) + harga terpilih
function hargaBlok(k) {
  const cls = k.terisi ? 'text-blue-600' : 'text-green-600';
  const opsi = TIPE_HARGA.filter(d => k[d.f] > 0);
  if (k.terisi || opsi.length < 2) {
    return `<p class='text-sm mt-2'><b class='${cls}'>${rp(k.h)}</b>/bulan</p>`;
  }
  const tombolTipe = opsi.map(d => `<button type='button' data-t='${d.t}' onclick="setTipe('${d.t}')" class='tipe_harga btn ${d.t === TIPE_AKTIF ? 'bg-green-600 text-white' : 'bg-slate-100 text-slate-700'}'>${d.l}</button>`).join('');
  const i = infoTipe(k, TIPE_AKTIF);
  return `<h4 class='font-bold mt-4 text-sm'>Pilih durasi sewa</h4><div class='grid grid-cols-2 gap-2 mt-2'>${tombolTipe}</div>` +
    `<p id='hargaTipe' class='text-sm mt-3'><b class='${cls} text-lg'>${rp(i.h)}</b>/${i.s}</p>` +
    `<div id='boxDurasi' class='hidden'><label class='lbl'>Tanggal mulai</label><input id='fMulai' type='date' class='inp' oninput='ubahSewaPublik()'>` +
    `<label class='lbl' id='lblDur'>Durasi</label><input id='fDur' type='number' min='1' value='1' class='inp' oninput='ubahSewaPublik()'>` +
    `<div id='boxJam' class='hidden'><label class='lbl'>Jam mulai</label><input id='fJam' type='time' class='inp' oninput='ubahSewaPublik()'></div>` +
    `<p id='fSelesai' class='text-xs text-slate-500 mt-1'></p><p id='fTotal' class='text-sm mt-1'></p></div>`;
}

// Waktu sekarang (jam perangkat pemesan), format yyyy-MM-dd dan HH:mm
function sekarangLokal() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return { tgl: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), jam: p(d.getHours()) + ':' + p(d.getMinutes()) };
}

// Batas pilihan: tanggal tidak boleh lewat; untuk sewa per jam di hari ini, jam tidak boleh sebelum sekarang
function batasWaktu() {
  const eM = $('fMulai'), eJ = $('fJam');
  const now = sekarangLokal();
  if (eM) eM.min = now.tgl;
  if (eM && eJ) {
    const hariIni = eM.value === now.tgl;
    eJ.min = hariIni ? now.jam : '';
    if (TIPE_AKTIF == 'jam' && hariIni && eJ.value && eJ.value < now.jam) {
      eJ.value = '';
      toast('Jam mulai tidak boleh sebelum jam sekarang (' + now.jam + ')', true);
    }
  }
}

// Cek waktu mulai tidak di masa lalu. Mengembalikan pesan error, atau '' jika valid
function cekWaktuMulai(sw) {
  if (!sw.lain || !sw.mulai) return '';
  const now = sekarangLokal();
  if (sw.mulai < now.tgl) return 'Tanggal mulai tidak boleh sebelum hari ini';
  if (TIPE_AKTIF == 'jam' && sw.mulai == now.tgl && sw.jam && sw.jam < now.jam) return 'Jam mulai tidak boleh sebelum jam sekarang (' + now.jam + ')';
  return '';
}

function setTipe(t) {
  TIPE_AKTIF = t;
  const k = KAMAR_AKTIF;
  if (!k) return;
  document.querySelectorAll('.tipe_harga').forEach(b => {
    const on = b.dataset.t === t;
    b.classList.toggle('bg-green-600', on);
    b.classList.toggle('text-white', on);
    b.classList.toggle('bg-slate-100', !on);
    b.classList.toggle('text-slate-700', !on);
  });
  const i = infoTipe(k, t);
  const el = $('hargaTipe');
  if (el) el.innerHTML = `<b class='text-green-600 text-lg'>${rp(i.h)}</b>/${i.s}`;
  ubahSewaPublik();
}

// Info sewa sesuai pilihan: durasi, tanggal/jam mulai, waktu selesai, dan total (harga x durasi)
function sewaInfo() {
  const k = KAMAR_AKTIF;
  const ti = infoTipe(k, TIPE_AKTIF);
  const lain = TIPE_AKTIF != 'bulan';
  const eD = $('fDur'), eM = $('fMulai'), eJ = $('fJam');
  const d = lain ? Math.max(1, Math.floor(+(eD && eD.value) || 1)) : 1;
  const mulai = lain && eM ? eM.value : '';
  const jam = TIPE_AKTIF == 'jam' && eJ ? eJ.value : '';
  const sel = lain ? hitungSelesai(TIPE_AKTIF, mulai, jam, d) : '';
  const total = ti.h * d;
  const teks = lain ? ti.l + ' ' + d + ' ' + ti.s + (mulai ? ', mulai ' + mulai : '') + (jam ? ' jam ' + jam : '') + ', total ' + rp(total) : '';
  return { ti: ti, lain: lain, d: d, mulai: mulai, jam: jam, sel: sel, total: total, teks: teks };
}

// Tampilkan/sembunyikan isian durasi dan jam sesuai tipe, lalu perbarui selesai dan total
function ubahSewaPublik() {
  const k = KAMAR_AKTIF;
  if (!k) return;
  batasWaktu();
  const box = $('boxDurasi');
  if (box) {
    const s = sewaInfo();
    box.classList.toggle('hidden', !s.lain);
    $('boxJam').classList.toggle('hidden', TIPE_AKTIF != 'jam');
    $('lblDur').textContent = 'Durasi (' + s.ti.s + ')';
    $('fSelesai').textContent = s.sel ? 'Selesai: ' + s.sel : '';
    $('fTotal').innerHTML = s.lain ? 'Total: <b>' + rp(s.total) + '</b>' : '';
  }
  hitungTambahan();
}

function linkWA(nomor, kos, kamar, harga, tambahan, nama, tipe, sewa, hp) {
  let n = String(nomor || '').replace(/\D/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  let pesan = 'Halo, saya ingin memesan Kamar ' + kamar + ' di ' + kos + ' (' + rp(harga) + '/' + (tipe || 'bulan') + ')';
  const extra = String(tambahan || '').trim();
  if (extra) pesan += '. Fasilitas tambahan yang saya minta: ' + extra;
  if (nama) pesan += '. Nama saya ' + nama;
  if (hp) pesan += '. No HP saya ' + hp;
  if (sewa) pesan += '. Sewa: ' + sewa;
  pesan += '. Apakah masih tersedia?';
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(pesan);
}

// Pecah teks fasilitas (dipisah koma) menjadi daftar.
function daftarFasilitas(teks) {
  const f = String(teks || '').split(',').map(s => s.trim()).filter(Boolean);
  if (!f.length) return `<p class='text-sm text-slate-400'>Belum ada data fasilitas.</p>`;
  return `<ul class='list-disc ml-5 text-sm space-y-1'>${f.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

// Fasilitas tambahan = fasilitas di daftar yang belum dimiliki kamar ini
function fasTambahan(k) {
  const punya = String(k.fasilitas || '').split(',').map(s => s.trim()).filter(Boolean);
  return FAS_LIST.filter(f => punya.indexOf(f.n) < 0);
}

function pilihTambahan() {
  const k = KAMAR_AKTIF;
  if (!k) return [];
  const dipilih = Array.from(document.querySelectorAll('.fas_tambah')).filter(c => c.checked).map(c => c.value);
  return fasTambahan(k).filter(f => dipilih.indexOf(f.n) >= 0);
}

function hitungTambahan() {
  const k = KAMAR_AKTIF;
  if (!k) return;
  const wa = $('tombolWA');
  const nm = $('fNama');
  const hpEl = $('fHp');
  const pilih = pilihTambahan().map(f => f.n).join(', ');
  const ti = infoTipe(k, TIPE_AKTIF);
  if (wa) wa.href = linkWA(WA_DATA[k.kos] || '', k.kos, k.nm, ti.h, pilih, nm ? nm.value.trim() : '', ti.s, sewaInfo().teks, hpEl ? hpEl.value.replace(/[^\d+]/g, '') : '');
}

// Buka modal detail untuk satu kamar.
function detailKamarPublik(i) {
  const k = SEMUA_DATA[i];
  if (!k) return;
  KAMAR_AKTIF = k;
  TIPE_AKTIF = 'bulan';
  const nomorWA = WA_DATA[k.kos] || '';
  const tambah = fasTambahan(k);
  const blokTambah = '';
  const btnSekarang = k.terisi ? '' : `<button type='button' id='tombolSekarang' onclick='pesanSekarang(this)' class='btn w-full bg-blue-600 text-white mt-5'>Pesan Sekarang</button>`;
  const blokKetik = `<h4 class='font-bold mt-5 text-sm'>Data pemesan</h4><label class='lbl'>Nama Anda</label><input id='fNama' class='inp' maxlength='80' oninput='hitungTambahan()'><label class='lbl'>No HP / WhatsApp Anda</label><input id='fHp' type='tel' class='inp' maxlength='30' oninput='hitungTambahan()'>`;
  const status = k.terisi
    ? `<span class='inline-block mt-3 text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700'>TERISI</span>`
    : `<span class='inline-block mt-3 text-[11px] font-bold px-2 py-0.5 rounded-full bg-green-100 text-green-700'>KOSONG</span>`;
  const tombol = (!k.terisi && nomorWA)
    ? `<a id='tombolWA' href='${linkWA(nomorWA, k.kos, k.nm, k.h, '')}' onclick='kirimCalon(event)' target='_blank' rel='noopener' class='btn w-full bg-green-600 text-white text-center mt-5 block'>Pesan via WhatsApp</a>`
    : (k.terisi ? `<p class='text-sm text-slate-500 mt-5'>Kamar ini sedang terisi.</p>` : `<button type='button' disabled class='btn w-full bg-slate-200 text-slate-500 mt-5'>Nomor WhatsApp belum tersedia</button>`);
  modal(
    `<p class='text-xs text-slate-500'>${esc(k.kos)}</p>` +
    `<h3 class='font-bold text-2xl'>Kamar ${esc(k.nm)}</h3>` +
    status +
    hargaBlok(k) +
    `<details class='mt-5 border-t border-slate-200 pt-3'><summary class='font-bold text-sm cursor-pointer list-none flex items-center justify-between'>Fasilitas <span class='text-xs font-normal text-slate-500'>&#9662;</span></summary><div class='mt-2'>` +
    daftarFasilitas(k.fasilitas) + `</div></details>` +
    (TATA_TERTIB.length ? `<details class='mt-3 border-t border-slate-200 pt-3'><summary class='font-bold text-sm cursor-pointer list-none flex items-center justify-between'>Tata Tertib <span class='text-xs font-normal text-slate-500'>&#9662;</span></summary><div class='mt-2'><ol class='list-decimal ml-5 text-sm space-y-1'>${TATA_TERTIB.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div></details>` : '') +
    (k.terisi ? '' : blokTambah + blokKetik) +
    btnSekarang + tombol +
    `<button onclick='tutup()' class='btn w-full bg-slate-100 mt-3'>Tutup</button>`
  );
}

// Kirim data calon ke server, lalu biarkan tautan WhatsApp terbuka seperti biasa.
function kirimCalon(ev) {
  const k = KAMAR_AKTIF;
  if (!k) return;
  const n = ($('fNama').value || '').trim(), hp = ($('fHp').value || '').replace(/[^\d+]/g, '');
  if (!n) { ev.preventDefault(); toast('Isi nama Anda dulu', true); return; }
  if (hp.length < 8) { ev.preventDefault(); toast('Isi nomor HP yang benar', true); return; }
  const sw = sewaInfo();
  if (sw.lain && !sw.mulai) { ev.preventDefault(); toast('Isi tanggal mulai sewa', true); return; }
  if (TIPE_AKTIF == 'jam' && !sw.jam) { ev.preventDefault(); toast('Isi jam mulai', true); return; }
  const salahWaktu = cekWaktuMulai(sw);
  if (salahWaktu) { ev.preventDefault(); toast(salahWaktu, true); return; }
  const ti = infoTipe(k, TIPE_AKTIF);
  if (!(ti.h > 0)) { ev.preventDefault(); toast('Harga kamar untuk tipe sewa ini belum diisi, hubungi pemilik kos', true); return; }
  const extra = [sw.lain ? 'Sewa ' + sw.teks : 'Sewa ' + ti.l + ' ' + rp(ti.h)].concat(pilihTambahan().map(f => f.n)).join(', ');
  api({ action: 'calonBaru', kos: k.kos, km: k.nm, n: n, hp: hp, extra: extra, tipe: TIPE_AKTIF, dur: sw.d, jamMulai: sw.jam })
    .then(r => { if (r && r.ok === false) toast(r.error || 'Data pemesan gagal dikirim', true); })
    .catch(() => {});
  // Tutup modal setelah WhatsApp sempat terbuka
  setTimeout(() => { tutup(); toast('Pesanan dikirim, silakan lanjutkan di WhatsApp'); }, 400);
}

// Pesan Sekarang: kirim data calon ke server tanpa membuka WhatsApp, lalu tampilkan hasilnya.
async function pesanSekarang(btn) {
  const k = KAMAR_AKTIF;
  if (!k) return;
  const n = ($('fNama').value || '').trim(), hp = ($('fHp').value || '').replace(/[^\d+]/g, '');
  if (!n) { toast('Isi nama Anda dulu', true); return; }
  if (hp.length < 8) { toast('Isi nomor HP yang benar', true); return; }
  const sw = sewaInfo();
  if (sw.lain && !sw.mulai) { toast('Isi tanggal mulai sewa', true); return; }
  if (TIPE_AKTIF == 'jam' && !sw.jam) { toast('Isi jam mulai', true); return; }
  const salahWaktu = cekWaktuMulai(sw);
  if (salahWaktu) { toast(salahWaktu, true); return; }
  const ti = infoTipe(k, TIPE_AKTIF);
  if (!(ti.h > 0)) { toast('Harga kamar untuk tipe sewa ini belum diisi, hubungi pemilik kos', true); return; }
  const extra = [sw.lain ? 'Sewa ' + sw.teks : 'Sewa ' + ti.l + ' ' + rp(ti.h)].concat(pilihTambahan().map(f => f.n)).join(', ');
  const teksAwal = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Mengirim...';
  try {
    const r = await api({ action: 'calonBaru', kos: k.kos, km: k.nm, n: n, hp: hp, extra: extra, tipe: TIPE_AKTIF, dur: sw.d, jamMulai: sw.jam });
    if (r && r.ok === false) throw new Error(r.error || 'Data pemesan gagal dikirim');
    tutup();
    toast('Pesanan terkirim. Pemilik kos akan menghubungi Anda.');
  } catch (e) {
    btn.disabled = false;
    btn.textContent = teksAwal;
    toast(e.message || 'Gagal mengirim pesanan', true);
  }
}

let TAMPIL_KOS = null; // kos yang sedang dibuka (null = daftar kos)
let FOTO_KOS = {};     // foto per kos, dari server (maks 5)
let SLIDE_IDX = {};    // posisi slider per kos

// Buka satu kos: tampilkan slider foto dan card kamar
function bukaKos(nama) {
  TAMPIL_KOS = nama;
  PILIH_KOS = nama;
  SLIDE_IDX[nama] = 0;
  gambarPublik();
  window.scrollTo(0, 0);
}

// Kembali ke daftar kos
function kembaliDaftarKos() {
  TAMPIL_KOS = null;
  gambarPublik();
  window.scrollTo(0, 0);
}

// Geser slider foto satu kos ke kiri (-1) atau kanan (+1)
function geserSlider(kos, arah) {
  const jumlah = (FOTO_KOS[kos] || []).length;
  if (jumlah < 2) return;
  const sekarang = SLIDE_IDX[kos] || 0;
  SLIDE_IDX[kos] = (sekarang + arah + jumlah) % jumlah;
  aktifkanSlider();
}

// Terapkan posisi slider ke tampilan (track dan titik)
function aktifkanSlider() {
  document.querySelectorAll('[data-slider]').forEach(el => {
    const kos = el.dataset.slider;
    const i = SLIDE_IDX[kos] || 0;
    const track = el.querySelector('.slider-track');
    if (track) track.style.transform = 'translateX(-' + (i * 100) + '%)';
    el.querySelectorAll('.slider-dot').forEach((d, j) => {
      d.classList.toggle('bg-green-600', j === i);
      d.classList.toggle('bg-slate-300', j !== i);
    });
  });
}

// Ganti foto otomatis setiap 4 detik. Berhenti sementara kalau kursor ada di atas slider.
setInterval(() => {
  document.querySelectorAll('[data-slider]').forEach(el => {
    const kos = el.dataset.slider;
    if ((FOTO_KOS[kos] || []).length > 1 && !el.matches(':hover')) geserSlider(kos, 1);
  });
}, 4000);

// Slider foto 5 gambar untuk satu kos
function sliderKos(kos) {
  const foto = (FOTO_KOS[kos] || []).slice(0, 5);
  if (!foto.length) return `<div class='card text-center text-sm text-slate-500'>Belum ada foto kos.</div>`;
  const slides = foto.map(u => `<div class='w-full h-64 lg:h-80 shrink-0 bg-slate-200'><img src='${esc(u)}' alt='Foto ${esc(kos)}' class='w-full h-full object-cover' loading='lazy' onerror="this.style.display='none'"></div>`).join('');
  const titik = foto.map(() => `<span class='slider-dot w-2 h-2 rounded-full bg-slate-300'></span>`).join('');
  const panah = foto.length > 1
    ? `<button onclick="geserSlider('${esc(kos)}',-1)" class='absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 shadow text-xl'>&#8249;</button>` +
      `<button onclick="geserSlider('${esc(kos)}',1)" class='absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 shadow text-xl'>&#8250;</button>` +
      `<div class='absolute bottom-3 inset-x-0 flex justify-center gap-2'>${titik}</div>`
    : '';
  return `<div data-slider='${esc(kos)}' class='relative overflow-hidden rounded-2xl shadow-sm'>` +
    `<div class='slider-track flex transition-transform duration-500 ease-out'>${slides}</div>${panah}</div>`;
}

// ===== SLIDESHOW CARD KOS & KAMAR: fade, panah, titik, geser jari, auto-play =====
function slidePublikHtml(f) {
  const imgs = f.map((u, i) => `<img src='${esc(u)}' alt='' loading='lazy' style='grid-area:1/1;opacity:${i ? 0 : 1}' class='w-full h-40 lg:h-52 object-cover transition-opacity duration-500'>`).join('');
  const btn = 'absolute top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/80 shadow text-lg leading-7 text-center cursor-pointer select-none';
  const panah = `<span role='button' onclick='ssGeser(event,-1)' class='${btn} left-1'>&#8249;</span><span role='button' onclick='ssGeser(event,1)' class='${btn} right-1'>&#8250;</span>`;
  const titik = f.map((_, i) => `<span class='ss-dot w-1.5 h-1.5 rounded-full bg-white shadow' style='opacity:${i ? 0.5 : 1}'></span>`).join('');
  return `<div data-ss='${f.length}' data-i='0' class='relative overflow-hidden grid' ontouchstart='ssMulai(event)' ontouchend='ssSelesai(event)'>${imgs}${panah}<div class='absolute bottom-2 inset-x-0 flex justify-center gap-1.5 pointer-events-none'>${titik}</div></div>`;
}

// Tampilkan foto ke-i pada satu slideshow
function ssTampil(el, i) {
  el.dataset.i = i;
  el.querySelectorAll('img').forEach((im, j) => { im.style.opacity = j === i ? 1 : 0; });
  el.querySelectorAll('.ss-dot').forEach((d, j) => { d.style.opacity = j === i ? 1 : 0.5; });
}

// Geser satu langkah (arah -1 atau +1) dengan putaran
function ssLangkah(el, arah) {
  const n = +el.dataset.ss || 1;
  ssTampil(el, (+el.dataset.i + arah + n) % n);
}

// Klik panah: jangan ikut membuka card di bawahnya
function ssGeser(ev, arah) {
  ev.stopPropagation();
  ev.preventDefault();
  const el = ev.currentTarget.closest('[data-ss]');
  if (el) ssLangkah(el, arah);
}

let SS_X = 0;
function ssMulai(ev) { SS_X = ev.changedTouches[0].clientX; }
function ssSelesai(ev) {
  const dx = ev.changedTouches[0].clientX - SS_X;
  if (Math.abs(dx) < 40) return;
  ssLangkah(ev.currentTarget, dx < 0 ? 1 : -1);
}

// Auto-play setiap 4 detik; berhenti sementara saat kursor di atas slideshow
setInterval(() => {
  document.querySelectorAll('[data-ss]').forEach(el => {
    if ((+el.dataset.ss || 0) > 1 && !el.matches(':hover')) ssLangkah(el, 1);
  });
}, 4000);

// Kartu kos di halaman awal: foto bergantian otomatis (memakai slideshow di atas)
function fotoSlidePublik(list) {
  const f = (list || []).filter(Boolean).slice(0, 5);
  if (!f.length) return '';
  if (f.length == 1) return `<img src='${esc(f[0])}' alt='' class='w-full h-40 lg:h-52 object-cover'>`;
  return slidePublikHtml(f);
}

// Halaman awal: daftar kos berupa card
function viewDaftarKos() {
  const kartuKos = kos => {
    const kamar = SEMUA_DATA.filter(k => k.kos == kos);
    const kosong = kamar.filter(k => !k.terisi).length;
    const foto = (FOTO_KOS[kos] || [])[0];
    return `<button onclick="bukaKos('${esc(kos)}')" class='kaca group w-full sm:w-[calc(50%-0.625rem)] rounded-3xl overflow-hidden text-center hover:shadow-xl hover:-translate-y-1 transition duration-300'>` +
      ((FOTO_KOS[kos] || []).filter(Boolean).length ? fotoSlidePublik(FOTO_KOS[kos]) : `<div class='w-full h-40 lg:h-52 bg-gradient-to-br from-green-300 via-emerald-200 to-teal-300'></div>`) +
      `<div class='p-4'><b class='text-lg block'>${esc(kos)}</b>` +
      (ALAMAT_DATA[kos] ? `<p class='text-xs text-slate-500 mt-1'>${esc(ALAMAT_DATA[kos])}</p>` : '') +
      `<p class='text-sm mt-2 font-semibold text-green-600'>${kosong} kamar kosong</p></div></button>`;
  };
  const perKota = {};
  DAFTAR_KOS.forEach(k => { const c = KOTA_DATA[k] || 'Lokasi lainnya'; (perKota[c] = perKota[c] || []).push(k); });
  const grup = Object.keys(perKota).map(c =>
    `<div class='mt-8'><h2 class='text-xs font-bold uppercase tracking-widest text-green-700 text-center'>${esc(c)}</h2><div class='flex flex-wrap justify-center gap-5 mt-4 max-w-3xl mx-auto'>${perKota[c].map(kartuKos).join('')}</div></div>`
  ).join('');
  return `<div class='text-center mt-6'><p class='text-sm text-slate-500'>Pilih kos untuk melihat kamar yang tersedia</p></div>` + grup;
}

// Halaman satu kos: card kamar dengan slideshow foto di dalamnya (hijau = kosong, biru = terisi)
function viewKos(kos) {
  const kamar = SEMUA_DATA.filter(k => k.kos == kos);
  const kosong = kamar.filter(k => !k.terisi).length;
  const isi = kamar.length
    ? `<div class='flex flex-wrap justify-center gap-4 mt-4'>` + kamar.map(k => {
        const i = SEMUA_DATA.indexOf(k);
        const kelas = k.terisi ? 'kaca kaca-terisi' : 'kaca border-green-400/70';
        const teks = k.terisi ? 'text-blue-600' : 'text-green-600';
        const label = k.terisi ? 'Terisi' : 'Kosong';
        return `<button onclick='detailKamarPublik(${i})' class='group w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] text-left rounded-2xl border ${kelas} p-5 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition duration-300 overflow-hidden'>` + fotoSlidePublik((k.foto || []).filter(Boolean).length ? k.foto : FOTO_KOS[kos]) +
          `<div class='flex items-center justify-between'><p class='text-xs text-slate-500'>Kamar</p><span class='text-[11px] font-bold ${teks}'>${label}</span></div>` +
          `<b class='text-3xl'>${esc(k.nm)}</b>` +
          `<p class='text-sm mt-2'><b class='${teks}'>${rp(k.h)} / bulan</b></p>` + (k.hj > 0 ? `<span class='inline-block text-sm font-bold ${teks} mr-3 mt-1'>${rp(k.hj)} / jam</span>` : '') + (k.hh > 0 ? `<span class='inline-block text-sm font-bold ${teks} mt-1'>${rp(k.hh)} / hari</span>` : '') + `</button>`;
      }).join('') + `</div>`
    : `<div class='card text-center text-sm text-slate-500 mt-4'>Belum ada data kamar.</div>`;
  const alamat = ALAMAT_DATA[kos] ? `<p class='text-sm text-slate-500 mt-1'>${esc(ALAMAT_DATA[kos])}</p>` : '';
  return `<div class='mt-2'><button onclick='kembaliDaftarKos()' class='btn bg-white border border-slate-200 text-slate-600'>&larr; Semua kos</button></div>` +
    `<div class='mt-4 text-center'><h2 class='text-xl font-bold'>${esc(kos)}</h2>${KOTA_DATA[kos] ? `<p class='text-sm text-slate-500'>${esc(KOTA_DATA[kos])}</p>` : ''}${alamat}<p class='text-sm text-slate-500 mt-1'>${kosong} kamar kosong</p></div>` +
    isi;
}

// Gambar kartu kamar untuk kos yang dipilih. Hijau = kosong, biru = terisi.
function bagianKos(kos) {
  const kamar = SEMUA_DATA.filter(k => k.kos == kos);
  const kosong = kamar.filter(k => !k.terisi).length;
  const isi = kamar.length
    ? `<div class='grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3 justify-items-center'>` + kamar.map(k => {
        const i = SEMUA_DATA.indexOf(k);
        const warna = k.terisi ? 'border-l-blue-500' : 'border-l-green-500';
        const teks = k.terisi ? 'text-blue-600' : 'text-green-600';
        const label = k.terisi ? 'Terisi' : 'Kosong';
        return `<button onclick='detailKamarPublik(${i})' class='card w-64 text-left border-l-4 ${warna} hover:shadow-md transition'>` + fotoSlidePublik(k.foto) +
          `<div class='flex items-center justify-between'><p class='text-xs text-slate-500'>Kamar</p><span class='text-[11px] font-bold ${teks}'>${label}</span></div>` +
          `<b class='text-3xl'>${esc(k.nm)}</b>` +
          `<p class='text-sm mt-2'><b class='${teks}'>${rp(k.h)}</b>/bulan</p>` +
          `<p class='text-xs text-slate-400 mt-2'>Klik untuk detail &rarr;</p></button>`;
      }).join('') + `</div>`
    : `<div class='card text-center text-sm text-slate-500 mt-3'>Belum ada data kamar.</div>`;
  const alamat = ALAMAT_DATA[kos] ? `<p class='text-sm text-slate-500 mt-1'>${esc(ALAMAT_DATA[kos])}</p>` : '';
  return `<section class='mt-8 text-center'><h2 class='text-lg font-bold'>${esc(kos)} <span class='text-sm font-normal text-slate-500'>(${kosong} kamar kosong)</span></h2>${alamat}<div class='mx-auto'>${isi}</div></section>`;
}

// Gambar ulang judul, navbar, dan kamar untuk kos yang dipilih.
function gambarPublik() {
  const el = $('publik');
  if (!el) return;
  const judul = `<div class='relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-600 via-emerald-500 to-teal-400 text-white text-center px-6 py-10 lg:py-14 shadow-lg'><div class='absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10'></div><div class='absolute -bottom-12 -left-8 w-52 h-52 rounded-full bg-white/10'></div><h1 class='relative text-4xl lg:text-6xl font-black mt-2'>Welcome</h1><p class='relative text-base lg:text-xl text-green-50 mt-3 italic'>kos & stay in bali</p></div>`;
  el.innerHTML = judul + (TAMPIL_KOS ? viewKos(TAMPIL_KOS) : viewDaftarKos());
  aktifkanSlider();
}

// Terima data dari server dan gambar.
function rPublik(data) {
  SEMUA_DATA = data.semua || [];
  WA_DATA = data.wa || {};
  NAMA_KOS = data.nama || 'Kos';
  // Judul halaman login & tab browser ikut dari sheet Kos
  document.title = NAMA_KOS;
  KOTA_DATA = data.kota || {};
  FAS_LIST = data.fasilitasList || [];
  ALAMAT_DATA = data.alamat || {};
  TATA_TERTIB = Array.isArray(data.tataTertib) ? data.tataTertib : [];
  FOTO_KOS = data.fotoKos || {};
  DAFTAR_KOS = Array.isArray(data.daftarKos) ? data.daftarKos.slice() : [];
  if (DAFTAR_KOS.indexOf(PILIH_KOS) < 0) PILIH_KOS = DAFTAR_KOS[0];
  SEMUA_DATA.forEach(k => { if (k.kos && !DAFTAR_KOS.includes(k.kos)) DAFTAR_KOS.push(k.kos); });
  gambarPublik();
}

// Dari form login, kembali ke daftar kamar
function kembaliPublik() {
  $('login').classList.add('hidden');
  $('publik').classList.remove('hidden');
  muatPublik();
}

// Muat tampilan publik. Dipanggil saat belum login.
async function muatPublik() {
  try {
    const data = await ambilKosong();
    rPublik(data);
  } catch (e) {
    const el = $('publik');
    if (el) el.innerHTML = `<div class='card text-sm text-red-700 bg-red-50 mt-4'>Gagal memuat: ${esc(e.message)}</div>`;
  }
}
