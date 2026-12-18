/* ===== HALAMAN: BERANDA / RINGKASAN (kode 'h') ===== */
let KOS_BERANDA = 'Semua'; // filter kos di Beranda: Semua, Bina Asri, atau Bina Lestari

PAGES.h = {
  html: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl lg:text-2xl font-black">Ringkasan</h2>
        <p class="text-xs text-slate-500">Uang masuk dihitung dari TANGGAL BAYAR, bukan bulan tagihan.</p>
      </div>
      <div class="flex gap-2">
        <select id="pb" class="inp !mt-0 !w-auto" onchange="rDash()"></select><select id="pt" class="inp !mt-0 !w-auto" onchange="rDash()"></select>
      </div>
    </div>
    <div id="bkos" class="flex flex-wrap gap-2 mt-4"></div>
    <div id="stat" class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mt-4"></div>
    <div class="grid lg:grid-cols-3 gap-3 mt-3">
      <div id="bars" class="card lg:col-span-2"></div>
      <div id="hunian" class="card"></div>
    </div>
    <div id="kosong" class="card mt-3"></div>
    <div class="flex items-center justify-between mt-6">
      <h3 class="font-bold text-lg">Rincian per tahun</h3>
      <select id="ptTahun" class="inp !mt-0 !w-auto" onchange="rDash()"></select>
    </div>
    <div id="thn" class="card mt-2"></div>
    <div id="bln" class="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mt-3"></div>
  `,
  render: rDash
};

// Kos dari penyewa (pakai kolom kos, atau dari kamar bila kosong)
function kosPenyewa(p) {
  return p.kos || (K.find(k => k.nm == p.km) || {}).kos || 'Bina Asri';
}

// Apakah pembayaran / tagihan masuk filter kos Beranda
function cocokBeranda(x) {
  return KOS_BERANDA == 'Semua' || kosTagihan(x) == KOS_BERANDA;
}

// Pengeluaran tanpa kos atau berkode 'Umum' ikut di kedua kos
function cocokKeluarBeranda(x) {
  return KOS_BERANDA == 'Semua' || !x.kos || x.kos == 'Umum' || x.kos == KOS_BERANDA;
}

function setKosBeranda(v) {
  KOS_BERANDA = v;
  rDash();
}

function rKosBeranda() {
  const daftar = ['Semua'].concat(DAFTAR_KOS_DATA.map(k => k.nm));
  $('bkos').innerHTML = daftar.map(ks => `<button onclick="setKosBeranda('${ks}')" class='btn !py-1.5 text-xs ${KOS_BERANDA == ks ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'}'>${ks}</button>`).join('');
}

function rDash() {
  rKosBeranda();
  const b = +$('pb').value, y = +$('pt').value, yt = +$('ptTahun').value;
  let masuk = 0;
  B.forEach(bb => {
    if (!sah(bb) || !cocokBeranda(bb)) return;
    const t = tb(bb);
    if (t.m == b && t.y == y) masuk += bb.j;
  });
  const keluar = E.filter(x => x.b == b && x.y == y && cocokKeluarBeranda(x)).reduce((a, x) => a + x.j, 0);
  const sisa = G.filter(x => ada(x.n) && x.s == 'K' && cocokBeranda(x)).reduce((a, x) => a + (x.j - x.u), 0);
  const lain = M.filter(x => x.b == b && x.y == y && cocokKeluarBeranda(x)).reduce((a, x) => a + x.j, 0);
  masuk += lain;
  const masukSewa = masuk - lain;
  const saldo = masuk - keluar;
  const st = (l, v, c, bd) => `<div class='card border-l-4 ${bd}'><p class='text-xs font-semibold text-slate-500'>${l}</p><b class='block text-lg lg:text-2xl mt-1 ${c}'>${rp(v)}</b></div>`;
  $('stat').innerHTML =
    st('Pemasukan Sewa', masukSewa, 'text-green-600', 'border-l-green-500') +
    st('Pendapatan', lain, 'text-amber-600', 'border-l-amber-500') +
    st('Total Pemasukan', masuk, 'text-teal-600', 'border-l-teal-500') +
    st('Pengeluaran', keluar, 'text-purple-600', 'border-l-purple-500') +
    st('Sisa Tagihan', sisa, 'text-red-600', 'border-l-red-500') +
    st('Sisa Bersih', saldo, 'text-blue-600', 'border-l-blue-500');
  const mx = Math.max(masukSewa, lain, keluar, Math.abs(saldo), sisa, 1);
  const bar = (l, v, c) => `<div class='mb-3'><div class='flex justify-between text-sm'><span class='font-semibold'>${l}</span><span>${rp(v)}</span></div><div class='bg-slate-100 rounded-full h-2.5 mt-1'><div class='${c} h-2.5 rounded-full' style='width:${(Math.abs(v) / mx) * 100}%'></div></div></div>`;
  $('bars').innerHTML =
    `<h3 class='font-bold mb-3'>${BLN[b]} ${y} <span class='text-xs font-normal text-slate-500'>&bull; ${KOS_BERANDA}</span></h3>` +
    bar('Pemasukan Sewa', masukSewa, 'bg-green-500') +
    bar('Pendapatan', lain, 'bg-amber-400') +
    bar('Pengeluaran', keluar, 'bg-purple-500') +
    bar('Sisa Bersih', saldo, 'bg-blue-500') +
    bar('Sisa Tagihan', sisa, 'bg-red-500');

  const kamarFilter = K.filter(k => KOS_BERANDA == 'Semua' || (k.kos || 'Bina Asri') == KOS_BERANDA);
  const aktifKamar = k => P.some(p => p.km == k.nm && p.st == 'Aktif' && kosPenyewa(p) == (k.kos || 'Bina Asri'));
  const aktif = kamarFilter.filter(aktifKamar).length;
  const tot = kamarFilter.length, kosong = Math.max(tot - aktif, 0), pct = tot ? Math.min(100, (aktif / tot) * 100) : 0;
  $('hunian').innerHTML =
    `<h3 class='font-bold mb-3'>Hunian</h3><div class='grid grid-cols-3 text-center gap-2'><div><b class='text-2xl'>${tot}</b><p class='text-xs text-slate-500'>Kamar</p></div><div><b class='text-2xl text-blue-600'>${aktif}</b><p class='text-xs text-slate-500'>Terisi</p></div><div><b class='text-2xl text-slate-400'>${kosong}</b><p class='text-xs text-slate-500'>Kosong</p></div></div><div class='bg-slate-100 rounded-full h-2.5 mt-4'><div class='bg-blue-500 h-2.5 rounded-full' style='width:${pct}%'></div></div><p class='text-xs text-slate-500 mt-1'>${Math.round(pct)}% terisi</p>`;

  let mS = 0, mL = 0;
  B.forEach(bb => { if (sah(bb) && cocokBeranda(bb) && tb(bb).y == yt) mS += bb.j; });
  M.forEach(x => { if (x.y == yt && cocokKeluarBeranda(x)) mL += x.j; });
  const kT = E.filter(x => x.y == yt && cocokKeluarBeranda(x)).reduce((a, x) => a + x.j, 0);
  // Ringkasan tahunan: satu-satunya tempat angka tahun tampil, warna menyesuaikan grafik
  const stThn = (l, v, c, bd) => `<div class='card border-l-4 ${bd} text-center'><p class='text-xs font-semibold text-slate-500'>${l}</p><b class='block text-lg mt-1 ${c}'>${rp(v)}</b></div>`;
  $('thn').innerHTML =
    `<div class='grid grid-cols-2 sm:grid-cols-4 gap-3'>` +
    stThn('Pemasukan Sewa', mS, 'text-green-600', 'border-l-green-500') +
    stThn('Pendapatan', mL, 'text-amber-600', 'border-l-amber-500') +
    stThn('Pengeluaran', kT, 'text-purple-600', 'border-l-purple-500') +
    stThn('Sisa Bersih', mS + mL - kT, 'text-blue-600', 'border-l-blue-500') +
    `</div>`;

  $('bln').innerHTML = grafikTahun(yt);
  rKosong();
}

/* ===== GRAFIK PER TAHUN ===== */
function grafikTahun(yt) {
  const now = new Date();
  const data = [];
  for (let mm = 1; mm <= 12; mm++) {
    let sewa = 0;
    B.forEach(bb => { if (sah(bb) && cocokBeranda(bb) && tb(bb).y == yt && tb(bb).m == mm) sewa += bb.j; });
    const lain = M.filter(x => x.y == yt && x.b == mm && cocokKeluarBeranda(x)).reduce((a, x) => a + x.j, 0);
    const keluar = E.filter(x => x.y == yt && x.b == mm && cocokKeluarBeranda(x)).reduce((a, x) => a + x.j, 0);
    data.push({ m: mm, sewa: sewa, lain: lain, keluar: keluar, ini: mm == now.getMonth() + 1 && yt == now.getFullYear() });
  }
  const maks = Math.max(1, ...data.map(d => Math.max(d.sewa + d.lain, d.keluar)));
  const tinggi = 210;
  // Nominal ringkas di bawah nama bulan: 1500000 -> 1,5jt, 500000 -> 500rb
  const ringkasRp = v => (v ? rp(v) : '-');
  const baris = (v, bg, tx) => `<span class='flex items-center gap-1 text-[10px] font-bold whitespace-nowrap ${tx}'><i class='w-1.5 h-1.5 rounded-full inline-block ${bg}'></i>${ringkasRp(v)}</span>`;
  const batang = data.map(d => {
    const hS = Math.round((d.sewa / maks) * tinggi);
    const hL = Math.round((d.lain / maks) * tinggi);
    const hK = Math.round((d.keluar / maks) * tinggi);
    return `<div class='flex flex-col items-center gap-1 min-w-0 ${d.ini ? 'bg-green-50 rounded-xl px-1' : ''}' title='${BLN[d.m]}: pemasukan sewa ${rp(d.sewa)}, pendapatan ${rp(d.lain)}, keluar ${rp(d.keluar)}'>` +
      `<div class='flex items-end gap-0.5 h-[210px]'>` +
      `<div class='w-2 sm:w-2.5 rounded-t bg-green-500' style='height:${hS}px'></div>` +
      `<div class='w-2 sm:w-2.5 rounded-t bg-amber-400' style='height:${hL}px'></div>` +
      `<div class='w-2 sm:w-2.5 rounded-t bg-purple-500' style='height:${hK}px'></div>` +
      `</div>` +
      `<span class='text-[11px] font-semibold whitespace-nowrap ${d.ini ? 'text-green-700' : 'text-slate-500'}'>${BLN[d.m]}</span>` +
      `<div class='flex flex-col items-start gap-0.5 leading-tight'>` +
      baris(d.sewa, 'bg-green-500', 'text-green-700') +
      baris(d.lain, 'bg-amber-400', 'text-amber-600') +
      baris(d.keluar, 'bg-purple-500', 'text-purple-700') +
      `</div>` +
      `</div>`;
  }).join('');
  return `<div class='col-span-full card min-w-0'>` +
    `<div class='flex flex-wrap items-center gap-4 text-xs text-slate-500'><span class='inline-flex items-center gap-1'><i class='w-2.5 h-2.5 rounded bg-green-500 inline-block'></i>Pemasukan sewa</span><span class='inline-flex items-center gap-1'><i class='w-2.5 h-2.5 rounded bg-amber-400 inline-block'></i>Pendapatan</span><span class='inline-flex items-center gap-1'><i class='w-2.5 h-2.5 rounded bg-purple-500 inline-block'></i>Pengeluaran</span></div>` +
    `<div class='overflow-x-auto mt-4 pb-1'>` +
    `<div class='grid grid-cols-12 gap-2 items-end min-w-[840px]'>${batang}</div>` +
    `</div>` +
    `<p class='text-[11px] text-slate-400 mt-2 lg:hidden'>Geser ke kanan atau kiri untuk melihat semua bulan.</p>` +
    `</div>`;
}

/* ===== KAMAR KOSONG ===== */
function rKosong() {
  const el = $('kosong');
  if (!el) return;
  if (!K.length) { el.innerHTML = ''; return; }
  const daftar = K.filter(k => KOS_BERANDA == 'Semua' || (k.kos || 'Bina Asri') == KOS_BERANDA);
  const kos = daftar.filter(k => !P.some(p => p.km == k.nm && p.st == 'Aktif' && kosPenyewa(p) == (k.kos || 'Bina Asri'))).sort((a, b) => (a.kos || 'Bina Asri').localeCompare(b.kos || 'Bina Asri', 'id') || String(a.nm).localeCompare(String(b.nm), 'id', { numeric: true }));
  el.innerHTML =
    `<div class='flex items-center justify-between'><h3 class='font-bold'>Kamar Kosong</h3>` +
    `<span class='text-sm font-semibold ${kos.length ? 'text-slate-600' : 'text-green-600'}'>${kos.length} kamar</span></div>` +
    (kos.length
      ? `<div class='grid grid-cols-3 sm:grid-cols-4 gap-2 mt-3'>` +
        kos.map(k => `<button onclick='detailKamar(${K.indexOf(k)})' class='btn bg-slate-100 text-slate-700 flex flex-col items-center leading-tight py-3 font-bold'><span class='text-xs'>${esc(k.kos || 'Bina Asri')}</span><span class='text-2xl'>${esc(k.nm)}</span></button>`).join('') +
        `</div>`
      : `<p class='text-sm text-slate-500 mt-2'>Semua kamar terisi.</p>`);
}

function detailKamar(i) {
  const k = K[i];
  if (!k) return;
  const kosK = k.kos || 'Bina Asri';
  const aktif = P.filter(p => p.km == k.nm && kosPenyewa(p) == kosK && p.st == 'Aktif');
  const lalu = P.filter(p => p.km == k.nm && kosPenyewa(p) == kosK && p.st == 'Keluar');
  const daftarAktif = aktif.length
    ? aktif.map(p => `<li class='text-sm'>${esc(p.n)} &bull; mulai ${fTgl(p.mulai)}</li>`).join('')
    : `<li class='text-sm text-slate-400'>Tidak ada penyewa aktif.</li>`;
  const daftarLalu = lalu.length
    ? lalu.map(p => `<li class='text-sm'>${esc(p.n)} &bull; ${fTgl(p.mulai)} s/d ${fTgl(p.tglKeluar)}</li>`).join('')
    : `<li class='text-sm text-slate-400'>Belum ada riwayat penyewa.</li>`;
  modal(
    `<p class='text-xs text-slate-500'>${esc(kosK)}</p>` +
    `<h3 class='font-bold text-lg'>Kamar ${esc(k.nm)}</h3>` +
    `<p class='text-sm text-slate-600 mt-1'>Harga per bulan: <b>${rp(k.h)}</b></p>` +
    `<span class='inline-block mt-3 text-[11px] font-bold px-2 py-0.5 rounded-full ${aktif.length ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}'>${aktif.length ? 'TERISI' : 'KOSONG'}</span>` +
    `<h4 class='font-bold mt-4 text-sm'>Penyewa aktif</h4><ul class='list-disc ml-5'>${daftarAktif}</ul>` +
    `<h4 class='font-bold mt-4 text-sm'>Riwayat penyewa</h4><ul class='list-disc ml-5'>${daftarLalu}</ul>` +
    `<div class='flex gap-2 mt-5'>` +
    `<button onclick='tutup()' class='btn flex-1 bg-slate-100'>Tutup</button>` +
    `<button onclick="tutup();T('p');pilihKamar('${esc(kosK + '|' + k.nm)}')" class='btn flex-1 bg-green-600 text-white'>+ Tambah penyewa</button>` +
    `</div>`
  );
}
