/* ===== HALAMAN: DAFTAR FASILITAS (kode 'f') ===== */
// Fungsi bantu (fasList, setFasList, pecahFas, cbFas, ambilFas) ada di page-kamar.js
PAGES.f = {
  html: `
    <div>
      <h2 class="text-xl lg:text-2xl font-black">Fasilitas</h2>
      <p class="text-xs text-slate-500">Fasilitas yang tersedia di kos. Calon penyewa bisa memilih dari daftar ini di halaman index.</p>
    </div>
    <div class="grid lg:grid-cols-3 gap-4 mt-4 items-start">
      <div class="card lg:sticky lg:top-6">
        <b>Tambah fasilitas</b>
        <label class="lbl">Nama fasilitas</label><input id="ff_n" class="inp" />
        <button onclick="TF()" class="btn w-full bg-green-600 text-white mt-4">+ Tambah Fasilitas</button>
      </div>
      <div class="lg:col-span-2 min-w-0">
        ${dfBar('f', () => rDaftarFas(), [])}
        <div id="lf" class="mt-3"></div>
      </div>
    </div>
  `,
  render: rDaftarFas
};

function rDaftarFas() {
  const list = fasList();
  if (!list.length) {
    $('lf').innerHTML = `<div class='card text-center text-sm text-slate-500'>Belum ada fasilitas.</div>`;
    return;
  }
  const pakai = f => K.filter(k => pecahFas(k.fasilitas).indexOf(f.n) >= 0).length;
  const r = dfPakai('f', list.map((f, i) => ({ f: f, i: i })), o => o.f.n, () => '');
  const tabel = dfTabel(['Fasilitas', 'Dipakai', 'Aksi'], r.l.map(({ f, i }) => [
    esc(f.n), pakai(f) + ' kamar',
    `<button onclick='editFas(${i})' class='text-xs font-semibold text-amber-700 mr-3'>Edit</button><button onclick='hapusFas(${i})' class='text-xs font-semibold text-red-600'>Hapus</button>`
  ]));
  const kartu = r.l.map(({ f, i }) => {
    const dipakai = pakai(f);
    return `<div class='card'><b class='truncate block'>${esc(f.n)}</b><p class='text-xs text-slate-500 mt-1'>Dipakai di ${dipakai} kamar</p><div class='flex gap-2 mt-3'><button onclick='editFas(${i})' class='btn flex-1 bg-amber-100 text-amber-800'>Edit</button><button onclick='hapusFas(${i})' class='btn flex-1 bg-red-50 text-red-600'>Hapus</button></div></div>`;
  }).join('');
  $('lf').innerHTML = (r.kosong ? `<div class='card text-center text-sm text-slate-500'>Tidak ada fasilitas yang cocok.</div>` : (r.tabel ? tabel : `<div class='grid sm:grid-cols-2 gap-3'>${kartu}</div>`)) + r.lagi;
}

function TF() {
  const n = $('ff_n').value.trim();
  if (!n) return toast('Isi nama fasilitas', true);
  if (n.indexOf(',') >= 0) return toast('Nama fasilitas tidak boleh memakai koma', true);
  const l = fasList();
  if (l.find(f => f.n.toLowerCase() == n.toLowerCase())) return toast('Fasilitas ' + n + ' sudah ada', true);
  l.push({ n: n, h: 0 });
  setFasList(l);
  $('ff_n').value = '';
  commit();
  toast('Fasilitas ' + n + ' tersimpan');
}

function editFas(i) {
  const f = fasList()[i];
  if (!f) return;
  eid = i;
  modal(`<h3 class='font-bold text-lg'>Edit Fasilitas</h3><label class='lbl'>Nama fasilitas</label><input id='ef_n' class='inp' value='${esc(f.n)}'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='simpanFas()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

function simpanFas() {
  const l = fasList(), f = l[eid];
  if (!f) return;
  const n = $('ef_n').value.trim();
  if (!n) return toast('Isi nama fasilitas', true);
  if (n.indexOf(',') >= 0) return toast('Nama fasilitas tidak boleh memakai koma', true);
  if (l.find((x, j) => j != eid && x.n.toLowerCase() == n.toLowerCase())) return toast('Fasilitas ' + n + ' sudah ada', true);
  const lama = f.n;
  l[eid] = { n: n, h: f.h || 0 };
  setFasList(l);
  if (n != lama) {
    K.forEach(k => {
      const a = pecahFas(k.fasilitas);
      if (a.indexOf(lama) >= 0) k.fasilitas = a.map(x => x == lama ? n : x).join(', ');
    });
  }
  tutup();
  commit();
  toast('Fasilitas diperbarui');
}

async function hapusFas(i) {
  const l = fasList(), f = l[i];
  if (!f) return;
  if (!(await konfirmasi('Hapus fasilitas ' + f.n + ' dari daftar? Kamar yang sudah memakainya tetap menampilkan fasilitas ini.', 'Hapus', true))) return;
  l.splice(i, 1);
  setFasList(l);
  commit();
  toast('Fasilitas dihapus');
}
