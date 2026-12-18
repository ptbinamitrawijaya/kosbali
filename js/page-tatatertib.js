/* ===== HALAMAN: TATA TERTIB (kode 'r') ===== */
PAGES.r = {
  html: `
    <h2 class="text-xl lg:text-2xl font-black">Tata Tertib</h2>
    <p class="text-xs text-slate-500">Atur aturan kos satu per satu. Setiap perubahan langsung tersimpan.</p>
    <div class="card mt-4 max-w-3xl">
      <label class="lbl">Tambah aturan baru</label>
      <div class="flex gap-2 mt-1">
        <input id="tt_baru" class="inp !mt-0 flex-1" maxlength="300" placeholder="Contoh: Jam malam pukul 22.00" onkeydown="if(event.key==='Enter')TT_TAMBAH()" />
        <button onclick="TT_TAMBAH()" class="btn bg-green-600 text-white">+ Tambah</button>
      </div>
    </div>
    <div id="tt_daftar" class="card mt-4 max-w-3xl"></div>
  `,
  render: rTataTertib
};

// Aturan yang sedang diedit (-1 = tidak ada)
let TT_EDIT = -1;

function ttList() {
  return Array.isArray(INFO.tataTertib) ? INFO.tataTertib : [];
}

function rTataTertib() {
  const el = $('tt_daftar');
  if (!el) return;
  const list = ttList();
  if (!list.length) {
    el.innerHTML = `<p class='text-sm text-slate-500 text-center'>Belum ada tata tertib.</p>`;
    return;
  }
  el.innerHTML = `<ol class='space-y-2'>` + list.map((t, i) => {
    if (i === TT_EDIT) {
      return `<li class='flex gap-2 items-start'><span class='text-sm font-bold w-6 pt-2.5'>${i + 1}.</span><input id='tt_edit_val' class='inp !mt-0 flex-1' maxlength='300' value='${esc(t)}' onkeydown="if(event.key==='Enter')TT_SIMPAN_EDIT(${i})"><button onclick='TT_SIMPAN_EDIT(${i})' class='btn bg-green-600 text-white'>Simpan</button><button onclick='TT_BATAL()' class='btn bg-slate-100'>Batal</button></li>`;
    }
    return `<li class='flex gap-2 items-start border-b border-slate-100 pb-2'><span class='text-sm font-bold w-6'>${i + 1}.</span><span class='flex-1 text-sm'>${esc(t)}</span><button onclick='TT_EDIT_MULAI(${i})' class='text-xs font-semibold text-amber-700'>Edit</button><button onclick='TT_HAPUS(${i})' class='text-xs font-semibold text-red-600'>Hapus</button></li>`;
  }).join('') + `</ol>`;
  if (TT_EDIT >= 0) {
    const inp = $('tt_edit_val');
    if (inp) inp.focus();
  }
}

// Create
function TT_TAMBAH() {
  const el = $('tt_baru');
  const t = (el.value || '').trim();
  if (!t) return toast('Isi aturan dulu', true);
  INFO.tataTertib = [...ttList(), t];
  el.value = '';
  commit();
  toast('Aturan ditambahkan');
}

// Update
function TT_EDIT_MULAI(i) {
  TT_EDIT = i;
  rTataTertib();
}

function TT_BATAL() {
  TT_EDIT = -1;
  rTataTertib();
}

function TT_SIMPAN_EDIT(i) {
  const t = ($('tt_edit_val').value || '').trim();
  if (!t) return toast('Aturan tidak boleh kosong', true);
  const list = [...ttList()];
  list[i] = t;
  INFO.tataTertib = list;
  TT_EDIT = -1;
  commit();
  toast('Aturan diperbarui');
}

// Delete
async function TT_HAPUS(i) {
  const t = ttList()[i];
  if (!t) return;
  if (!(await konfirmasi('Hapus aturan ini? ' + t, 'Hapus', true))) return;
  INFO.tataTertib = ttList().filter((_, j) => j !== i);
  if (TT_EDIT === i) TT_EDIT = -1;
  else if (TT_EDIT > i) TT_EDIT--;
  commit();
  toast('Aturan dihapus');
}
