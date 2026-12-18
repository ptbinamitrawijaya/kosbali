/* ===== HALAMAN: TAGIHAN (kode 't') ===== */
PAGES.t = {
  html: `
    <div>
      <h2 class="text-xl lg:text-2xl font-black">Tagihan</h2>
      <p class="text-xs text-slate-500">Pantau pembayaran sewa tiap penyewa, urut dari bulan terlama.</p>
    </div>
    <div class="grid lg:grid-cols-3 gap-3 mt-4 items-stretch">
      <div id="rtg" class="card border-l-4 border-l-red-500 text-sm"></div>
      <div class="card lg:col-span-2 flex flex-col justify-center gap-3">
        <div>
          <p class="text-xs font-semibold text-slate-500">Filter kos</p>
          <div id="fkos" class="flex flex-wrap gap-2 mt-2"></div>
        </div>
      </div>
    </div>
    ${dfBar('t', () => rTagihan(), [])}
    <div id="lt" class="mt-3"></div>
  `,
  render: rTagihan
};

let FKOS = 'Semua';

function kosTagihan(x) {
  const p = ada(x.n);
  if (!p) return '';
  if (p.kos) return p.kos;
  const k = K.find(z => z.nm == p.km);
  return k ? (k.kos || 'Bina Asri') : '';
}

function setKos(v) {
  FKOS = v;
  rTagihan();
}

function cocokKos(x) {
  return FKOS == 'Semua' || kosTagihan(x) == FKOS;
}

function rKosTagihan() {
  const daftar = ['Semua'].concat(DAFTAR_KOS_DATA.map(k => k.nm));
  $('fkos').innerHTML = daftar.map(ks => `<button onclick="setKos('${ks}')" class='btn !py-1.5 text-xs ${FKOS == ks ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 border border-slate-200'}'>${ks}</button>`).join('');
  const kr = G.filter(x => x.s == 'K' && ada(x.n) && cocokKos(x));
  const sisa = kr.reduce((a, x) => a + (x.j - x.u), 0);
  $('rtg').innerHTML = `<p class='text-xs font-semibold text-slate-500'>Sisa tagihan ${FKOS == 'Semua' ? 'semua kos' : esc(FKOS)}</p><b class='block text-red-600 text-2xl mt-1'>${rp(sisa)}</b><p class='text-xs text-slate-500 mt-1'>dari ${kr.length} tagihan belum lunas</p>`;
}

function riwayat(x) {
  const l = B.filter(b => b.n == x.n && b.b == x.b && b.y == x.y && tagihanDariBayar_(b) === x);
  if (!l.length) return `<p class='text-xs text-slate-400 mt-1'>Belum ada pembayaran.</p>`;
  return l.map(b => `<div class='flex items-center justify-between gap-2 bg-slate-50 rounded-lg p-2 mt-1'><span class='text-xs'>${rp(b.j)} &bull; ${fTgl(b.tgl)}</span><span class='flex gap-3 shrink-0'><button onclick='editBayar(${B.indexOf(b)})' class='text-xs font-semibold text-amber-700'>Edit</button><button onclick='hapusBayar(${B.indexOf(b)})' class='text-xs font-semibold text-red-600'>Hapus</button></span></div>`).join('');
}

function jmlRiwayat(x) {
  return B.filter(b => b.n == x.n && b.b == x.b && b.y == x.y && tagihanDariBayar_(b) === x).length;
}

function kotakAngka(label, nilai, warna) {
  return `<div class='bg-slate-50 rounded-xl p-2 text-center min-w-0'><p class='text-[10px] font-semibold text-slate-500'>${label}</p><b class='block text-sm truncate ${warna}'>${rp(nilai)}</b></div>`;
}

// Teks periode yang ditanggung satu tagihan bulanan (logika ada di periodeSewaBulan, js/state.js)
function periodeTagihan(x) {
  const p = ada(x.n);
  if (!p || tipeSewa(p) != 'bulan') return '';
  return periodeSewaBulan(p, x.b, x.y);
}

function rTagihan() {
  const lt = $('lt');
  rKosTagihan();
  const l0 = G.slice().sort((a, b) => (a.y * 12 + a.b) - (b.y * 12 + b.b)).filter(x => ada(x.n) && x.s == 'K' && cocokKos(x));
  if (!l0.length) {
    lt.innerHTML = `<div class='card text-center text-sm text-slate-500 md:col-span-2 xl:col-span-3'>Tidak ada tagihan yang belum lunas.</div>`;
    return;
  }
  const r = dfPakai('t', l0, x => x.n + ' ' + x.km + ' ' + BLN[x.b] + ' ' + x.y + ' ' + kosTagihan(x), () => '');
  const l = r.l;
  const perBulan = {};
  l.forEach(x => { const k = x.y + '-' + x.b; perBulan[k] = (perBulan[k] || 0) + 1; });
  let kunciSkrg = '';
  const kartu = l.map(x => {
    const s = x.j - x.u, pr = x.j ? Math.round((x.u / x.j) * 100) : 0, o = ada(x.n);
    // Peringatan merah: waktu sewa jam/hari penyewa ini sudah habis, cek out manual di menu Penyewa
    const oA = P.find(q => q.n == x.n && q.st == 'Aktif' && tipeSewa(q) != 'bulan' && bulanMulai_(q) == x.y + '-' + x.b);
    const habis = oA ? waktuHabis(oA) : false;
    const warnHabis = habis ? `<div class='flex items-center gap-2 bg-red-50 border border-red-300 text-red-700 rounded-xl p-2 mt-3 text-xs font-bold'><span class='w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0'></span>Waktu sewa habis &mdash; cek out &amp; kembalikan kunci, tandai Keluar di menu Penyewa.</div>` : '';
    const kunci = x.y + '-' + x.b;
    let judul = '';
    if (kunci != kunciSkrg) {
      kunciSkrg = kunci;
      judul = `<div class='col-span-full flex items-center gap-2 mt-2 first:mt-0'><h3 class='font-bold text-sm text-slate-700'>${BLN[x.b]} ${x.y}</h3><span class='text-[11px] font-semibold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full'>${perBulan[kunci]} tagihan</span><div class='flex-1 h-px bg-slate-200'></div></div>`;
    }
    const klr = (o && o.st == 'Keluar') ? ` <span class='text-[10px] font-bold bg-slate-700 text-white px-2 py-0.5 rounded-full'>KELUAR</span>` : '';
    const tm = o ? tglMuncul(o, x.b, x.y) : null;
    const pad = n => String(n).padStart(2, '0');
    const tmStr = tm ? tm.getFullYear() + '-' + pad(tm.getMonth() + 1) + '-' + pad(tm.getDate()) : '';
    const hariLalu = tm ? Math.floor((new Date() - tm) / 86400000) : 99;
    const baru = FIL == 'K' && tm && hariLalu >= 0 && hariLalu <= 3;
    const notif = baru ? `<div class='flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-2 mt-3 text-xs font-semibold'><span class='w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0'></span>Tagihan baru muncul ${hariLalu <= 0 ? 'hari ini' : hariLalu + ' hari lalu'}, segera tagih penyewa.</div>` : '';
    const per = periodeTagihan(x);
    const infoBaris = [];
    if (tmStr) infoBaris.push('Tagihan muncul: ' + fTgl(tmStr));
    if (per) infoBaris.push('Periode: ' + per);
    const info = infoBaris.length ? `<p class='text-[11px] text-slate-400 mt-2'>${infoBaris.join(' &bull; ')}</p>` : '';
    const kosNama = kosTagihan(x);
    const head = bd => `<div class='flex items-start justify-between gap-2'><div class='min-w-0'><b class='block truncate text-base'>${esc(x.n)}</b><span class='text-xs text-slate-500'>${kosNama ? esc(kosNama) + ' &bull; ' : ''}Kamar ${esc(x.km)}</span>${klr}</div>${bd}</div>${notif}${info}`;
    const nRw = jmlRiwayat(x);
    const rw = `<details class='mt-3'><summary class='text-xs font-bold text-slate-600 cursor-pointer select-none'>Riwayat bayar (${nRw})</summary><div class='mt-1'>${riwayat(x)}</div></details>`;
    if (FIL == 'K') {
      return judul + `<div class='card border-l-4 border-l-red-500'>${head(`<span class='text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full shrink-0'>BELUM LUNAS</span>`)}` +
        warnHabis +
        `<div class='grid grid-cols-3 gap-2 mt-3'>${kotakAngka('Total', x.j, 'text-slate-800')}${kotakAngka('Dibayar', x.u, 'text-green-600')}${kotakAngka('Sisa', s, 'text-red-600')}</div>` +
        `<div class='bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden'><div class='h-2.5 bg-amber-400' style='width:${pr}%'></div></div><p class='text-xs text-right text-slate-500 mt-1'>${pr}% dibayar</p>` +
        rw +
        `<details class='mt-3'><summary class='text-xs font-bold text-green-700 cursor-pointer select-none'>Bayar / Edit</summary><div class='bg-slate-50 rounded-xl p-3 mt-2'><b class='text-xs text-slate-700'>Catat pembayaran</b>` +
        `<label class='lbl !mt-2'>Tanggal bayar</label><input id='tglT${x.id}' type='date' value='${hariIni()}' class='inp'>` +
        `<label class='lbl'>Nominal</label><div class='flex gap-2'><input id='bayT${x.id}' inputmode='numeric' oninput='formatNominal(this)' class='inp !mt-1'><button onclick='bayarSebagian(${x.id})' class='btn mt-1 bg-green-600 text-white shrink-0'>Bayar</button></div></div>` +
        `<button onclick='BG(${x.id})' class='btn w-full bg-green-600 text-white mt-3'>Bayar lunas sisa ${rp(s)}</button>` +
        `<button onclick='editTagihan(${x.id})' class='btn w-full bg-amber-100 text-amber-800 mt-2'>Edit total tagihan</button></details></div>`;
    }
    return judul + `<div class='card border-l-4 border-l-green-500'>${head(`<span class='text-[11px] font-bold bg-green-600 text-white px-2 py-0.5 rounded-full shrink-0'>LUNAS</span>`)}` +
      warnHabis +
      `<div class='grid grid-cols-2 gap-2 mt-3'>${kotakAngka('Total', x.j, 'text-slate-800')}${kotakAngka('Dibayar', x.u, 'text-green-600')}</div>` +
      rw +
      `<p class='text-xs font-semibold bg-green-50 text-green-700 p-2 rounded-xl mt-3'>Tanggal pelunasan: ${fTgl(x.tglLunas)}</p></div>`;
  }).join('');
  const tabel = dfTabel(['Penyewa', 'Kos', 'Kamar', 'Bulan', 'Total', 'Dibayar', 'Sisa', 'Status', 'Aksi'], r.l.map(x => {
    const s = x.j - x.u;
    return [esc(x.n), esc(kosTagihan(x) || '-'), esc(x.km), BLN[x.b] + ' ' + x.y, rp(x.j), `<span class='text-green-600'>${rp(x.u)}</span>`, `<b class='${s > 0 ? 'text-red-600' : 'text-green-600'}'>${rp(s)}</b>`, `<span class='text-[11px] font-bold px-2 py-0.5 rounded-full ${x.s == 'L' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}'>${x.s == 'L' ? 'LUNAS' : 'BELUM'}</span>`, x.s == 'K' ? `<button onclick='bayarTabel(${x.id})' class='text-xs font-semibold text-green-700 mr-3'>Bayar</button><button onclick='editTagihan(${x.id})' class='text-xs font-semibold text-amber-700'>Edit total</button>` : '-'];
  }));
  lt.innerHTML = (r.kosong ? `<div class='card text-center text-sm text-slate-500'>Tidak ada tagihan yang cocok.</div>` : (r.tabel ? tabel : `<div class='grid md:grid-cols-2 xl:grid-cols-3 gap-3 items-start'>${kartu}</div>`)) + r.lagi;
}

function bayarTabel(id) {
  const x = G.find(g => g.id == id);
  if (!x) return;
  eid = id;
  modal(`<h3 class='font-bold text-lg'>Catat Pembayaran</h3><p class='text-sm text-slate-500'>${esc(x.n)} - ${BLN[x.b]} ${x.y}. Sisa ${rp(x.j - x.u)}.</p><label class='lbl'>Tanggal bayar</label><input id='bt_tgl' type='date' class='inp' value='${hariIni()}'><label class='lbl'>Nominal</label><input id='bt_j' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(x.j - x.u)}'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='simpanBayarTabel()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

function simpanBayarTabel() {
  const x = G.find(g => g.id == eid);
  if (!x) return;
  const j = bacaNominal($('bt_j').value), tgl = $('bt_tgl').value || hariIni(), s = x.j - x.u;
  if (j <= 0) return toast('Isi nominal yang benar', true);
  if (j > s) return toast('Kebesaran, sisanya cuma ' + rp(s), true);
  B.push({ n: x.n, km: x.km, j: j, b: x.b, y: x.y, tgl: tgl });
  x.u += j;
  if (x.u >= x.j) {
    x.s = 'L';
    x.tglLunas = tgl;
  }
  tutup();
  commit();
  toast(x.s == 'L' ? 'Lunas' : 'Tercatat, sisa ' + rp(x.j - x.u));
}

function editTagihan(id) {
  const x = G.find(g => g.id == id);
  if (!x) return;
  eid = id;
  modal(`<h3 class='font-bold text-lg'>Edit Tagihan</h3><p class='text-sm text-slate-500'>${esc(x.n)} - ${BLN[x.b]} ${x.y}. Sudah dibayar ${rp(x.u)}.</p><label class='lbl'>Total tagihan</label><input id='e_tot' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(x.j)}'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='simpanTagihan()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

function simpanTagihan() {
  const x = G.find(g => g.id == eid);
  if (!x) return;
  const raw = $('e_tot').value.trim();
  const v = bacaNominal(raw);
  if (!raw || v < 0) return toast('Isi angka yang benar', true);
  if (v < x.u) return toast('Total tidak boleh lebih kecil dari yang sudah dibayar', true);
  x.j = v;
  if (x.u >= x.j) {
    x.s = 'L';
    x.tglLunas = x.tglLunas || hariIni();
  } else if (x.s == 'L') {
    x.s = 'K';
    x.tglLunas = '';
  }
  tutup();
  commit();
  toast('Tagihan diubah');
}

async function BG(id) {
  const x = G.find(g => g.id == id);
  if (!x) return;
  const s = x.j - x.u, tgl = $('tglT' + id).value || hariIni();
  if (!(await konfirmasi(x.n + ' bayar LUNAS sisa ' + rp(s) + ' untuk ' + BLN[x.b] + ' ' + x.y + ', tanggal ' + fTgl(tgl) + '?', 'Bayar Lunas'))) return;
  B.push({ n: x.n, km: x.km, j: s, b: x.b, y: x.y, tgl: tgl });
  x.u = x.j;
  x.s = 'L';
  x.tglLunas = tgl;
  commit();
  toast('Lunas');
}

async function bayarSebagian(id) {
  const x = G.find(g => g.id == id);
  if (!x) return;
  const j = bacaNominal($('bayT' + id).value), tgl = $('tglT' + id).value || hariIni(), s = x.j - x.u;
  if (j <= 0) return toast('Isi bayar berapa dulu', true);
  if (j > s) return toast('Kebesaran, sisanya cuma ' + rp(s), true);
  if (!(await konfirmasi(x.n + ' bayar ' + rp(j) + ' untuk ' + BLN[x.b] + ' ' + x.y + ', tanggal ' + fTgl(tgl) + '. Sisa jadi ' + rp(s - j) + '.', 'Catat Bayar'))) return;
  B.push({ n: x.n, km: x.km, j: j, b: x.b, y: x.y, tgl: tgl });
  x.u += j;
  if (x.u >= x.j) {
    x.s = 'L';
    x.tglLunas = tgl;
  }
  commit();
  toast(x.s == 'L' ? 'Lunas' : 'Tercatat, sisa ' + rp(x.j - x.u));
}

function editBayar(i) {
  const x = B[i];
  if (!x) return;
  eid = i;
  modal(`<h3 class='font-bold text-lg'>Edit Riwayat Bayar</h3><p class='text-sm text-slate-500'>${esc(x.n)} - ${BLN[x.b]} ${x.y}</p><label class='lbl'>Tanggal bayar</label><input id='eb_tgl' type='date' class='inp' value='${esc(x.tgl || '')}'><label class='lbl'>Nominal</label><input id='eb_j' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(x.j)}'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='simpanBayar()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

function simpanBayar() {
  const x = B[eid];
  if (!x) return;
  const j = bacaNominal($('eb_j').value), tgl = $('eb_tgl').value;
  if (!j || j <= 0) return toast('Isi nominal yang benar', true);
  if (!tgl) return toast('Isi tanggal bayar', true);
  const g = tagihanDariBayar_(x);
  if (g) {
    const lain = g.u - x.j;
    if (lain + j > g.j) return toast('Kebesaran, maksimal ' + rp(g.j - lain), true);
    g.u = lain + j;
  }
  x.j = j;
  x.tgl = tgl;
  if (g) {
    if (g.u >= g.j) {
      const tglTerakhir = B.filter(b => b.n == g.n && b.b == g.b && b.y == g.y).map(b => String(b.tgl)).sort().pop();
      g.s = 'L';
      g.tglLunas = tglTerakhir || tgl;
    } else if (g.s == 'L') {
      g.s = 'K';
      g.tglLunas = '';
    }
  }
  tutup();
  commit();
  toast('Riwayat bayar diubah');
}

async function hapusBayar(i) {
  const x = B[i];
  if (!x) return;
  if (!(await konfirmasi('Hapus riwayat bayar ' + x.n + ' ' + rp(x.j) + ' tanggal ' + fTgl(x.tgl) + '? Tagihannya kembali belum lunas sebesar itu.', 'Hapus', true))) return;
  const g = tagihanDariBayar_(x);
  if (g) {
    g.u = Math.max(0, g.u - x.j);
    if (g.s == 'L') {
      g.s = 'K';
      g.tglLunas = '';
    }
  }
  B.splice(i, 1);
  commit();
  toast('Riwayat dihapus');
}
