/* ===== HELPER UMUM ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;');
const rp = n => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');

// Input nominal: tampil dengan titik ribuan (1.535.000), dibaca sebagai angka biasa
const fmtNominal = s => { const d = String(s == null ? '' : s).replace(/\D/g, ''); return d ? Number(d).toLocaleString('id-ID') : ''; };
const bacaNominal = s => Number(String(s == null ? '' : s).replace(/\D/g, '')) || 0;
// Foto bergantian otomatis (kartu kos & kamar). Satu timer untuk semua kartu.
// hapusFn (opsional): nama fungsi yang dipanggil tombol Hapus, dengan argumen nomor foto (1-5)
function fotoSlide(list, hapusFn) {
  const f = (list || []).map((u, i) => ({ u: u, s: i + 1 })).filter(x => x.u);
  if (!f.length) return '';
  const tombol = (x, i) => hapusFn ? `<button type='button' onclick="${hapusFn}, ${x.s})" class='tb-slide absolute top-2 right-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-lg shadow ${i ? 'hidden' : ''}'>Hapus foto</button>` : '';
  if (f.length == 1) return `<div class='relative mb-3'><img src='${esc(f[0].u)}' class='w-full h-32 object-cover rounded-xl' loading='lazy'>${tombol(f[0], 0)}</div>`;
  return `<div data-slides='${f.length}' data-i='0' class='relative mb-3'>` + f.map((x, i) => `<img src='${esc(x.u)}' class='w-full h-32 object-cover rounded-xl ${i ? 'hidden' : ''}' loading='lazy'>${tombol(x, i)}`).join('') + `</div>`;
}
setInterval(() => {
  document.querySelectorAll('[data-slides]').forEach(el => {
    const n = +el.dataset.slides, i = (+el.dataset.i + 1) % n;
    el.dataset.i = i;
    el.querySelectorAll('img').forEach((im, j) => im.classList.toggle('hidden', j !== i));
    el.querySelectorAll('.tb-slide').forEach((b, j) => b.classList.toggle('hidden', j !== i));
  });
}, 3000);

function formatNominal(el) {
  const sisa = el.value.length - el.selectionStart;
  el.value = fmtNominal(el.value);
  const pos = Math.max(0, el.value.length - sisa);
  el.setSelectionRange(pos, pos);
}

function hariIni() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fTgl(s) {
  if (!s) return '-';
  const p = String(s).split('-');
  if (p.length == 3) return p[2] + '/' + p[1] + '/' + p[0];
  return s;
}
let _idSeq = 0;
function newId() { _idSeq = (_idSeq + 1) % 1000; return Date.now() * 1000 + _idSeq; }

// Ambil tahun & bulan dari tanggal bayar (mendukung yyyy-mm-dd dan dd/mm/yyyy lama)
function tb(bb) {
  const t = String(bb.tgl || '');
  if (t.includes('-')) { const p = t.split('-'); return { y: +p[0], m: +p[1] }; }
  if (t.includes('/')) { const p = t.split('/'); if (p.length == 3) return { y: +p[2], m: +p[1] }; }
  return { y: bb.y, m: bb.b };
}

/* ===== IKON ===== */
const ICON = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  bed: 'M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 15h18M3 18v2M21 18v2M7 9V6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  receipt: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4',
  database: 'M4 6c0-1.66 3.58-3 8-3s8 1.34 8 3-3.58 3-8 3-8-1.34-8-3zM4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6',
  wallet: 'M3 7h18v13H3zM3 7l3-4h12l3 4M16 13.5h2',
  building: 'M4 21V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16M16 9h3a1 1 0 0 1 1 1v11M4 21h16M8 8h2M8 12h2M8 16h2',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  check: 'M4 12l5 5L20 6',
  inbox: 'M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 2h6l1-2h5',
  check: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  inbox: 'M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'
};
const ic = (n, c) => `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' class='${c || 'w-5 h-5'}'><path d='${ICON[n]}'/></svg>`;

/* ===== NOTIFIKASI & MODAL ===== */
let _res = null;

function toast(t, err) {
  const d = document.createElement('div');
  d.className = 'px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg text-white ' + (err ? 'bg-red-600' : 'bg-slate-800');
  d.textContent = t;
  $('toast').appendChild(d);
  setTimeout(() => d.remove(), 3200);
}

function modal(html) {
  const m = $('modal');
  m.innerHTML = `<div class='absolute inset-0 bg-slate-900/50' onclick='tutup()'></div><div class='relative w-full lg:max-w-md bg-white rounded-t-3xl lg:rounded-3xl p-5 max-h-[90vh] overflow-y-auto shadow-xl'>${html}</div>`;
  m.classList.remove('hidden');
  m.classList.add('flex');
}

function tutup() {
  const m = $('modal');
  m.classList.add('hidden');
  m.classList.remove('flex');
  m.innerHTML = '';
  if (_res) { const r = _res; _res = null; r(false); }
}

function konfirmasi(t, label, bahaya) {
  return new Promise(res => {
    _res = res;
    modal(`<p class='font-semibold mb-4'>${esc(t)}</p><div class='flex gap-2'><button onclick='jawab(false)' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='jawab(true)' class='btn flex-1 text-white ${bahaya ? 'bg-red-600' : 'bg-green-600'}'>${esc(label || 'Ya')}</button></div>`);
  });
}

function jawab(v) {
  const r = _res;
  _res = null;
  tutup();
  if (r) r(v);
}
