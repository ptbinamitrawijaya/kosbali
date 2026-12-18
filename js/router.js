/* ===== NAVIGASI & MULAI APLIKASI ===== */

// Gambar menu bawah dan sidebar dari NAV di config.js
function navRender() {
  const mk = side => NAV.map(n =>
    `<button data-n='${n[0]}' class='nv ${side ? 'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-slate-50' : 'flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold'}'>${ic(n[2])}<span>${n[1]}</span></button>`
  ).join('');
  $('navS').innerHTML = mk(true) +
    `<button onclick='logout()' class='flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-50 text-red-600'>${ic('out')}<span>Keluar</span></button>`;
  // Bar bawah di HP: hanya menu utama, sisanya lewat tombol Lainnya
  const NAV_UTAMA = ['h', 'k', 'p', 't'];
  const tombolBawah = n => `<button data-n='${n[0]}' class='nv flex flex-col items-center gap-1 py-2.5 text-xs font-semibold'>${ic(n[2], 'w-6 h-6')}<span>${n[1]}</span></button>`;
  $('navB').innerHTML = NAV.filter(n => NAV_UTAMA.indexOf(n[0]) >= 0).map(tombolBawah).join('') +
    `<button onclick='bukaLainnya()' class='flex flex-col items-center gap-1 py-2.5 text-xs font-semibold text-slate-500'>${ic('more', 'w-6 h-6')}<span>Lainnya</span></button>`;
}

// Menu sisa di HP (Kos, Fasilitas, Calon, Keluar), dibuka lewat tombol Lainnya
function bukaLainnya() {
  const NAV_UTAMA = ['h', 'k', 'p', 't'];
  const sisa = NAV.filter(n => NAV_UTAMA.indexOf(n[0]) < 0);
  modal(`<div class='min-h-[60vh] flex flex-col'><h3 class='font-bold text-lg mb-3'>Menu lainnya</h3><div class='grid grid-cols-2 gap-3 flex-1 content-start'>` +
    sisa.map(n => `<button onclick="tutup();T('${n[0]}')" class='flex flex-col items-center justify-center gap-2 py-5 rounded-2xl bg-slate-100 text-slate-700 text-base font-semibold active:scale-95 transition'>${ic(n[2], 'w-7 h-7')}<span>${n[1]}</span></button>`).join('') +
    `</div><button onclick='tutup();logout()' class='btn w-full bg-red-50 text-red-600 mt-4 py-3 text-base'>Keluar</button><button onclick='tutup()' class='btn w-full bg-slate-100 mt-1 py-3 text-base'>Tutup</button>`);
}

// Pindah halaman
function T(x) {
  VIEW = x;
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  $('v-' + x).classList.remove('hidden');
  document.querySelectorAll('.nv').forEach(b => {
    const on = b.dataset.n == x;
    b.classList.toggle('text-green-700', on);
    b.classList.toggle('bg-green-50', on);
    b.classList.toggle('text-slate-500', !on);
  });
  window.scrollTo(0, 0);
}

// Pasang setiap halaman dari PAGES ke dalam kerangka index.html
function pasangHalaman() {
  const wadah = $('halaman');
  MENU.forEach(k => {
    const s = document.createElement('section');
    s.id = 'v-' + k;
    s.className = 'view hidden';
    s.innerHTML = PAGES[k].html;
    wadah.appendChild(s);
  });
}

// Isi pilihan bulan & tahun, lalu tanggal default
function isiPilihan() {
  const th = new Date().getFullYear();
  $('pb').innerHTML = BLN.slice(1).map((n, i) => `<option value='${i + 1}'>${n}</option>`).join('');
  let yo = '';
  for (let y = th - 5; y <= th + 5; y++) yo += `<option value='${y}'>${y}</option>`;
  $('pt').innerHTML = yo;
  $('ptTahun').innerHTML = yo;
  $('pb').value = new Date().getMonth() + 1;
  $('pt').value = th;
  $('ptTahun').value = th;
  $('eu_t').value = hariIni();
  $('pd_t').value = hariIni();
  $('pm').value = hariIni();
}

function init() {
  pasangHalaman();
  isiPilihan();
  navRender();
  $('logoL').innerHTML = ic('home', 'w-8 h-8');
  $('logoS').innerHTML = ic('home', 'w-6 h-6');
  $('logoH').innerHTML = ic('home', 'w-6 h-6');
  $('icAkunH').innerHTML = ic('user');
  $('icAkunS').innerHTML = ic('user', 'w-4 h-4');
  $('ikonLogin').innerHTML = ic('user', 'w-4 h-4');
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-n]');
    if (b && siap) T(b.dataset.n);
  });
  $('loginPass').addEventListener('keydown', e => { if (e.key === 'Enter') masuk(); });
  $('loginUser').addEventListener('keydown', e => { if (e.key === 'Enter') $('loginPass').focus(); });
  if (!API_URL) $('loginWarn').classList.remove('hidden');
  if (TOKEN && API_URL) {
    $('boot').classList.remove('hidden');
    mulai().catch(e => {
      $('boot').classList.add('hidden');
      $('login').classList.remove('hidden');
      showErr('Gagal memuat data: ' + e.message);
    });
  } else {
    // Belum login: tampilkan kamar kosong dulu, login lewat ikon kecil
    $('login').classList.add('hidden');
    $('publik').classList.remove('hidden');
    muatPublik();
  }
}

// Dari tampilan publik, ikon kecil membuka form login
function bukaLogin() {
  $('publik').classList.add('hidden');
  $('login').classList.remove('hidden');
}

init();
