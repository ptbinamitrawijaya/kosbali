/* ===== BANTUAN DAFTAR: cari, filter, kartu/tabel, tampilkan lebih banyak ===== */
// Dipakai halaman Kamar, Penyewa, Tagihan, dan Keluar.
const DF = {}, DFR = {};
const DF_LANGKAH = 12;

function dfS(id) { return DF[id] || (DF[id] = { q: '', mode: 'kartu', hal: 1, f: {} }); }

// Toolbar. Dipasang sekali di HTML halaman. filters = [{ k: 'kos', semua: 'Semua kos', opsi: ['Bina Asri', 'Bina Lestari'] }]
function dfBar(id, render, filters) {
  DFR[id] = render;
  const sel = (filters || []).map(f => `<select class='inp !mt-0 !w-auto' onchange="dfFilter('${id}','${f.k}',this.value)"><option value=''>${f.semua}</option>${f.opsi.map(o => `<option value='${o}'>${o}</option>`).join('')}</select>`).join('');
  return `<div class='flex flex-wrap gap-2 mt-4 items-center'><input id='dfq_${id}' class='inp !mt-0 flex-1 min-w-[10rem]' placeholder='Cari...' oninput="dfCari('${id}',this.value)">${sel}<div class='flex rounded-xl overflow-hidden border border-slate-200 shrink-0'><button id='dfk_${id}' onclick="dfMode('${id}','kartu')" class='px-3 py-2 text-xs font-semibold'>Kartu</button><button id='dft_${id}' onclick="dfMode('${id}','tabel')" class='px-3 py-2 text-xs font-semibold'>Tabel</button></div></div><p id='dfi_${id}' class='text-xs text-slate-500 mt-2'></p>`;
}

function dfCari(id, v) { const s = dfS(id); s.q = String(v || '').trim().toLowerCase(); s.hal = 1; DFR[id](); }
function dfFilter(id, k, v) { const s = dfS(id); s.f[k] = v; s.hal = 1; DFR[id](); }
function dfMode(id, m) { dfS(id).mode = m; DFR[id](); }
function dfHal(id, n) { dfS(id).hal = n; DFR[id](); }

// Saring dan potong data. teks(x) = teks yang dicari, nilai(x, k) = nilai untuk filter k.
// Hasil: { l: item yang tampil, tabel: true/false, lagi: html tombol, kosong: true/false }
function dfPakai(id, arr, teks, nilai) {
  const s = dfS(id);
  const l = arr.filter(x => (!s.q || String(teks(x)).toLowerCase().indexOf(s.q) >= 0) && Object.keys(s.f).every(k => !s.f[k] || nilai(x, k) == s.f[k]));
  const total = Math.max(1, Math.ceil(l.length / DF_LANGKAH));
  s.hal = Math.min(Math.max(1, s.hal), total);
  const tampil = l.slice((s.hal - 1) * DF_LANGKAH, s.hal * DF_LANGKAH);
  const tabel = s.mode == 'tabel';
  const on = 'bg-slate-800 text-white', off = 'bg-white text-slate-600';
  const bk = $('dfk_' + id), bt = $('dft_' + id), inf = $('dfi_' + id);
  if (bk) bk.className = 'px-3 py-2 text-xs font-semibold ' + (tabel ? off : on);
  if (bt) bt.className = 'px-3 py-2 text-xs font-semibold ' + (tabel ? on : off);
  if (inf) inf.textContent = 'Menampilkan ' + tampil.length + ' dari ' + l.length + ' data' + (l.length < arr.length ? ' (disaring dari ' + arr.length + ')' : '') + (total > 1 ? ' \u00b7 halaman ' + s.hal + ' dari ' + total : '');
  const lagi = total > 1 ? `<div class='flex items-center justify-center gap-2 mt-4'><button onclick="dfHal('${id}',${s.hal - 1})" ${s.hal <= 1 ? 'disabled' : ''} class='btn bg-white border border-slate-200 text-slate-600 disabled:opacity-40'>&larr; Sebelumnya</button><span class='text-sm text-slate-500 px-2'>Hal ${s.hal} / ${total}</span><button onclick="dfHal('${id}',${s.hal + 1})" ${s.hal >= total ? 'disabled' : ''} class='btn bg-white border border-slate-200 text-slate-600 disabled:opacity-40'>Berikutnya &rarr;</button></div>` : '';
  return { l: tampil, semua: l, tabel: tabel, lagi: lagi, kosong: !l.length };
}

// Tabel padat. kepala = ['Kamar', ...], baris = [[sel, sel, ...], ...] (sel berupa HTML)
function dfTabel(kepala, baris) {
  return `<div class='card !p-0 overflow-x-auto'><table class='w-full text-sm'><thead class='bg-slate-50 text-xs text-slate-500'><tr>${kepala.map(h => `<th class='text-left font-semibold px-3 py-2 whitespace-nowrap'>${h}</th>`).join('')}</tr></thead><tbody>${baris.map(r => `<tr class='border-t border-slate-100'>${r.map(c => `<td class='px-3 py-2 whitespace-nowrap'>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
