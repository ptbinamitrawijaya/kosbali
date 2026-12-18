/* ===== HALAMAN: DATA KOS (kode 'o') ===== */
// Daftar kos di sheet Kos. Disimpan lewat aksi kosSimpan (perlu login).

PAGES.o = {
  html: `
    <div>
      <h2 class="text-xl lg:text-2xl font-black">Data Kos</h2>
      <p class="text-xs text-slate-500">Kos yang dikelola. Nama, alamat, dan no HP tampil di halaman index. Pemilik hanya untuk admin.</p>
    </div>
    <div class="grid lg:grid-cols-3 gap-4 mt-4 items-start">
      <div class="card lg:sticky lg:top-6">
        <b>Tambah kos</b>
        <label class="lbl">Nama kos</label><input id="ko_nm" class="inp" />
        <label class="lbl">Pemilik</label><input id="ko_pm" class="inp" />
        <label class="lbl">Alamat</label><textarea id="ko_al" rows="2" class="inp"></textarea>
        <label class="lbl">No HP / WhatsApp kos</label><input id="ko_hp" type="tel" class="inp" />
        <label class="lbl">Kota</label><input id="ko_kt" class="inp" />
        <label class="lbl">Foto kos (maks 5, diunggah ke Drive)</label>
        <input id="ko_f1" type="file" accept="image/*" class="inp" />
        <input id="ko_f2" type="file" accept="image/*" class="inp mt-2" />
        <input id="ko_f3" type="file" accept="image/*" class="inp mt-2" />
        <input id="ko_f4" type="file" accept="image/*" class="inp mt-2" />
        <input id="ko_f5" type="file" accept="image/*" class="inp mt-2" />
        <button onclick="TKos()" class="btn w-full bg-green-600 text-white mt-4">+ Tambah Kos</button>
      </div>
      <div class="lg:col-span-2 min-w-0">
        <div id="lko" class="grid sm:grid-cols-2 gap-3"></div>
      </div>
    </div>
  `,
  render: rKos
};

function rKos() {
  const el = $('lko');
  if (!el) return;
  if (!DAFTAR_KOS_DATA.length) {
    el.innerHTML = `<div class='card text-center text-sm text-slate-500 sm:col-span-2'>Belum ada data kos.</div>`;
    return;
  }
  el.innerHTML = DAFTAR_KOS_DATA.map((k, i) => {
    const jmlKamar = K.filter(x => (x.kos || 'Bina Asri') == k.nm).length;
    return `<div class='card'>${fotoSlide([k.foto1, k.foto2, k.foto3, k.foto4, k.foto5])}<b class='text-lg block truncate'>${esc(k.nm)}</b>` +
      `<p class='text-xs text-slate-500 mt-1'>${jmlKamar} kamar</p>` +
      `<p class='text-sm mt-2'><span class='text-slate-500'>Pemilik:</span> ${esc(k.pemilik || '-')}</p>` +
      `<p class='text-sm'><span class='text-slate-500'>Alamat:</span> ${esc(k.alamat || '-')}</p>` +
      `<p class='text-sm'><span class='text-slate-500'>No HP:</span> ${esc(k.hp || '-')}</p>` +
      `<div class='flex gap-2 mt-3'><button onclick='editKos(${i})' class='btn flex-1 bg-amber-100 text-amber-800'>Edit</button><button onclick='hapusKos(${i})' class='btn flex-1 bg-red-50 text-red-600'>Hapus</button></div></div>`;
  }).join('');
}

// Kirim seluruh daftar kos ke server, lalu muat ulang tampilan
async function simpanDaftarKos(daftarBaru) {
  tampilLoading(true, 'Menyimpan data kos...');
  let r;
  try { r = await api({ action: 'kosSimpan', token: TOKEN, daftar: daftarBaru }); } finally { tampilLoading(false); }
  if (r.auth === false) { keluarLogin('Sesi habis, silakan login lagi.'); return false; }
  if (!r.ok) { toast(r.error || 'Gagal menyimpan kos', true); return false; }
  window.fotoGagalKos = Array.isArray(r.gagal) && r.gagal.length > 0;
  if (window.fotoGagalKos) toast('Kos tersimpan, tapi foto gagal diunggah: ' + r.gagal.join('; '), true);
  DAFTAR_KOS_DATA = daftarBaru;
  rKos();
  return true;
}

// Foto kos: diperkecil dulu (sisi terpanjang maks 1280 px) lalu dikirim sebagai data gambar.
// Server yang mengunggahnya ke Drive, sheet hanya menyimpan link.
function fileFotoKos(file) {
  if (!file) return Promise.resolve('');
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('Gagal membaca foto'));
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => rej(new Error('File bukan gambar'));
      im.onload = () => {
        const sk = Math.min(1, 1280 / Math.max(im.width, im.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(im.width * sk));
        c.height = Math.max(1, Math.round(im.height * sk));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', 0.8));
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

async function TKos() {
  const nm = $('ko_nm').value.trim(), pm = $('ko_pm').value.trim(), al = $('ko_al').value.trim(), hp = $('ko_hp').value.trim();
  if (!nm) return toast('Isi nama kos', true);
  if (DAFTAR_KOS_DATA.find(k => k.nm.toLowerCase() == nm.toLowerCase())) return toast('Kos ' + nm + ' sudah ada', true);
  const f = [];
  for (const i of [1, 2, 3, 4, 5]) f.push(await fileFotoKos($('ko_f' + i).files[0]));
  const kt = $('ko_kt').value.trim();
  const ok = await simpanDaftarKos(DAFTAR_KOS_DATA.concat([{ nm: nm, pemilik: pm, alamat: al, hp: hp, kota: kt, foto1: f[0], foto2: f[1], foto3: f[2], foto4: f[3], foto5: f[4] }]));
  if (ok) {
    $('ko_nm').value = ''; $('ko_pm').value = ''; $('ko_al').value = ''; $('ko_hp').value = ''; $('ko_kt').value = ''; [1, 2, 3, 4, 5].forEach(i => { $('ko_f' + i).value = ''; });
    if (!window.fotoGagalKos) toast('Kos ' + nm + ' tersimpan');
  }
}

function editKos(i) {
  const k = DAFTAR_KOS_DATA[i];
  if (!k) return;
  eid = i;
  modal(`<h3 class='font-bold text-lg'>Edit Kos</h3><label class='lbl'>Nama kos</label><input id='ek_nm' class='inp' value='${esc(k.nm)}'><label class='lbl'>Pemilik</label><input id='ek_pm' class='inp' value='${esc(k.pemilik || '')}'><label class='lbl'>Alamat</label><textarea id='ek_al' rows='2' class='inp'>${esc(k.alamat || '')}</textarea><label class='lbl'>No HP / WhatsApp kos</label><input id='ek_hp' type='tel' class='inp' value='${esc(k.hp || '')}'><label class='lbl'>Kota</label><input id='ek_kt' class='inp' value='${esc(k.kota || '')}'><label class='lbl'>Foto kos (maks 5, pilih file hanya jika ingin mengganti)</label>${[1, 2, 3, 4, 5].map(i => `<div class='mt-3 pt-3 border-t border-slate-200'><p class='text-xs font-semibold text-slate-500'>Foto ${i}</p>${k['foto' + i] ? `<div id='ek_pv${i}' class='flex items-center gap-3 mt-2'><img src='${esc(k['foto' + i])}' class='w-20 h-20 object-cover rounded-lg border'><button type='button' onclick='ekHapusFoto(${i})' class='text-xs font-bold bg-red-600 text-white px-3 py-2 rounded-lg'>Hapus foto</button></div>` : ''}<input id='ek_f${i}' type='file' accept='image/*' class='inp mt-2'><input type='checkbox' id='ek_hapus${i}' class='hidden'></div>`).join('')}<div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='simpanEditKos()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

// Tandai foto untuk dihapus saat Simpan, dan sembunyikan preview-nya
function ekHapusFoto(n) {
  const cb = $('ek_hapus' + n);
  if (cb) cb.checked = true;
  const pv = $('ek_pv' + n);
  if (pv) pv.classList.add('hidden');
}

async function simpanEditKos() {
  const lama = DAFTAR_KOS_DATA[eid];
  if (!lama) return;
  const nm = $('ek_nm').value.trim();
  if (!nm) return toast('Isi nama kos', true);
  if (DAFTAR_KOS_DATA.find((k, j) => j != eid && k.nm.toLowerCase() == nm.toLowerCase())) return toast('Kos ' + nm + ' sudah ada', true);
  const baru = DAFTAR_KOS_DATA.slice();
  const f = [];
  for (const i of [1, 2, 3, 4, 5]) {
    const file = $('ek_f' + i).files[0];
    const hapus = $('ek_hapus' + i) && $('ek_hapus' + i).checked;
    f.push(file ? await fileFotoKos(file) : (hapus ? '' : (lama['foto' + i] || '')));
  }
  baru[eid] = { nm: nm, pemilik: $('ek_pm').value.trim(), alamat: $('ek_al').value.trim(), hp: $('ek_hp').value.trim(), kota: $('ek_kt').value.trim(), foto1: f[0], foto2: f[1], foto3: f[2], foto4: f[3], foto5: f[4] };
  if (nm != lama.nm) {
    // Ganti nama kos: ikut ganti di kamar, penyewa, pengeluaran, dan calon
    K.forEach(k => { if ((k.kos || 'Bina Asri') == lama.nm) k.kos = nm; });
    P.forEach(p => { if (p.kos == lama.nm) p.kos = nm; });
    E.forEach(x => { if (x.kos == lama.nm) x.kos = nm; });
    M.forEach(x => { if (x.kos == lama.nm) x.kos = nm; });
  }
  const ok = await simpanDaftarKos(baru);
  if (ok) { tutup(); commit(); toast('Data kos diperbarui'); }
}

async function hapusKos(i) {
  const k = DAFTAR_KOS_DATA[i];
  if (!k) return;
  const jml = K.filter(x => (x.kos || 'Bina Asri') == k.nm).length;
  if (jml) return toast('Kos ' + k.nm + ' masih punya ' + jml + ' kamar. Pindahkan atau hapus dulu.', true);
  if (!(await konfirmasi('Hapus kos ' + k.nm + '?', 'Hapus', true))) return;
  await simpanDaftarKos(DAFTAR_KOS_DATA.filter((x, j) => j != i));
}
