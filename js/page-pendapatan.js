/* ===== HALAMAN: PENDAPATAN (kode 'm') ===== */
PAGES.m = {
  html: `
    <h2 class="text-xl lg:text-2xl font-black">Pendapatan</h2>
    <div class="grid lg:grid-cols-3 gap-4 mt-4 items-start">
      <div class="card lg:sticky lg:top-6">
        <b>Tambah pendapatan</b>
        <label class="lbl">Pendapatan apa? - Lain-lain, dll</label><input id="pd_n" class="inp" />
        <label class="lbl">Untuk kos mana?</label><select id="pd_k" class="inp"></select>
        <label class="lbl">Berapa rupiah?</label><input id="pd_j" inputmode="numeric" oninput="formatNominal(this)" class="inp" />
        <label class="lbl">Tanggal</label><input id="pd_t" type="date" class="inp" />
        <button onclick="TM()" class="btn w-full bg-purple-600 text-white mt-4">+ Tambah Pendapatan</button>
      </div>
      <div class="lg:col-span-2 min-w-0">
        ${dfBar('m', () => rPendapatan(), [{ k: 'kos', semua: 'Semua kos', opsi: [] }, { k: 'bln', semua: 'Semua bulan', opsi: [] }, { k: 'thn', semua: 'Semua tahun', opsi: [] }])}
        <div id="lm" class="mt-3"></div>
      </div>
    </div>
  `,
  render: rPendapatan
};

function rPendapatan() {
  const selForm = $('pd_k');
  if (selForm) {
    const pilihLama = selForm.value;
    selForm.innerHTML = DAFTAR_KOS_DATA.map(k => `<option value='${esc(k.nm)}'>${esc(k.nm)}</option>`).join('') + `<option value='Umum'>Umum (kedua kos)</option>`;
    if (pilihLama) selForm.value = pilihLama;
  }
  const selFilter = document.querySelector("select[onchange*=\"dfFilter('m','kos'\"]");
  if (selFilter) {
    const pilihFilter = (DF['m'] && DF['m'].f.kos) || '';
    selFilter.innerHTML = `<option value=''>Semua kos</option>` + DAFTAR_KOS_DATA.map(k => `<option value='${esc(k.nm)}'>${esc(k.nm)}</option>`).join('') + `<option value='Umum'>Umum</option>`;
    selFilter.value = pilihFilter;
  }
  const selBln = document.querySelector("select[onchange*=\"dfFilter('m','bln'\"]");
  if (selBln) {
    const pilihBln = (DF['m'] && DF['m'].f.bln) || '';
    selBln.innerHTML = "<option value=''>Semua bulan</option>" + BLN.slice(1).map((b, i) => `<option value='${i + 1}'>${b}</option>`).join('');
    selBln.value = pilihBln;
  }
  const selThn = document.querySelector("select[onchange*=\"dfFilter('m','thn'\"]");
  if (selThn) {
    const pilihThn = (DF['m'] && DF['m'].f.thn) || '';
    const daftarThn = [...new Set(M.map(x => String(x.y)))].sort().reverse();
    selThn.innerHTML = "<option value=''>Semua tahun</option>" + daftarThn.map(t => `<option value='${t}'>${t}</option>`).join('');
    selThn.value = pilihThn;
  }
  const lm = $('lm');
  if (!lm) return;
  if (!M.length) {
    lm.innerHTML = `<div class='card text-center text-sm text-slate-500'>Belum ada pendapatan.</div>`;
    return;
  }
  const l0 = M.map((x, i) => ({ x: x, i: i })).sort((a, b) => String(b.x.tgl || '').localeCompare(String(a.x.tgl || '')));
  const r = dfPakai('m', l0,
    o => o.x.n + ' ' + (o.x.kos || 'Umum') + ' ' + BLN[o.x.b] + ' ' + o.x.y,
    (o, k) => k == 'bln' ? String(o.x.b) : k == 'thn' ? String(o.x.y) : (o.x.kos || 'Umum'));
  const total = r.semua.reduce((a, o) => a + o.x.j, 0);
  const tabel = dfTabel(['Tanggal', 'Pendapatan', 'Kos', 'Jumlah', 'Aksi'], r.l.map(o => [
    fTgl(o.x.tgl), esc(o.x.n), esc(o.x.kos || 'Umum'), `<b class='text-purple-600'>${rp(o.x.j)}</b>`,
    `<button onclick='hapusPendapatan(${o.i})' class='text-xs font-semibold text-red-600'>Hapus</button>`
  ]));
  const kartu = r.l.map(o => `<div class='card'><div class='flex justify-between items-start gap-2'><div class='min-w-0'><b class='truncate block'>${esc(o.x.n)}</b><span class='text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full'>${esc(o.x.kos || 'Umum')}</span></div><span class='text-xs font-semibold bg-purple-50 text-purple-700 px-2 py-1 rounded-full'>${fTgl(o.x.tgl)}</span></div><p class='text-sm mt-2'><b class='text-purple-600'>${rp(o.x.j)}</b> &bull; ${BLN[o.x.b]} ${o.x.y}</p><button onclick='hapusPendapatan(${o.i})' class='btn w-full bg-red-50 text-red-600 mt-2'>Hapus</button></div>`).join('');
  const ringkas = r.kosong ? '' : `<div class='flex items-center justify-between bg-purple-50 rounded-xl px-3 py-2 mb-3'><span class='text-xs font-semibold text-slate-600'>Total pendapatan yang cocok</span><b class='text-purple-700'>${rp(total)}</b></div>`;
  lm.innerHTML = ringkas + (r.kosong ? `<div class='card text-center text-sm text-slate-500'>Tidak ada pendapatan yang cocok.</div>` : (r.tabel ? tabel : `<div class='grid sm:grid-cols-2 gap-3'>${kartu}</div>`)) + r.lagi;
}

function TM() {
  const n = $('pd_n').value.trim(), j = bacaNominal($('pd_j').value), tgl = $('pd_t').value;
  if (!n) return toast('Isi pendapatan apa dulu', true);
  if (!j) return toast('Isi berapa rupiah', true);
  if (!tgl) return toast('Isi tanggalnya', true);
  const p = tgl.split('-');
  M.push({ n: n, j: j, b: +p[1], y: +p[0], tgl: tgl, kos: $('pd_k').value });
  $('pd_n').value = '';
  $('pd_j').value = '';
  $('pd_t').value = hariIni();
  commit();
  toast('Pendapatan ' + n + ' tersimpan');
}

async function hapusPendapatan(i) {
  const x = M[i];
  if (!x) return;
  if (!(await konfirmasi('Hapus pendapatan ' + x.n + ' ' + rp(x.j) + '?', 'Hapus', true))) return;
  M.splice(i, 1);
  commit();
}
