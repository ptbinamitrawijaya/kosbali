/* ===== HALAMAN: DATA KAMAR (kode 'k') ===== */
PAGES.k = {
  html: `
    <h2 class="text-xl lg:text-2xl font-black">Data Kamar</h2>
    <div class="grid lg:grid-cols-3 gap-4 mt-4 items-start">
      <div class="card lg:sticky lg:top-6">
        <b>Tambah kamar</b>
        <label class="lbl">Kos</label><select id="nk" class="inp"></select>
        <label class="lbl">No kamar awal</label><input id="n1" class="inp" />
        <label class="lbl">Jumlah kamar (kosongkan jika 1)</label><input id="n_jml" type="number" min="1" max="100" class="inp" />
        <label class="lbl">Harga per bulan</label><input id="n2" inputmode="numeric" oninput="formatNominal(this)" class="inp" />
        <label class="lbl">Harga per jam (kosongkan jika tidak melayani)</label><input id="n_hj" inputmode="numeric" oninput="formatNominal(this)" class="inp" />
        <label class="lbl">Harga per hari (kosongkan jika tidak melayani)</label><input id="n_hh" inputmode="numeric" oninput="formatNominal(this)" class="inp" />
        <label class="lbl">Foto kamar (maks 5)</label><input id="n_f1" type="file" accept="image/*" class="inp" /><input id="n_f2" type="file" accept="image/*" class="inp mt-2" /><input id="n_f3" type="file" accept="image/*" class="inp mt-2" /><input id="n_f4" type="file" accept="image/*" class="inp mt-2" /><input id="n_f5" type="file" accept="image/*" class="inp mt-2" /><label class="lbl">Fasilitas bawaan kamar</label><div id="nfc" class="mt-1 space-y-1"></div><p class="text-xs text-slate-400 mt-1">Daftar fasilitas diatur di menu Fasilitas.</p>
        <button onclick="TK()" class="btn w-full bg-green-600 text-white mt-4">+ Tambah Kamar</button>
      </div>
      <div class="lg:col-span-2 min-w-0">
        ${dfBar('k', () => rKamar(), [{ k: 'kos', semua: 'Semua kos', opsi: [] }, { k: 'st', semua: 'Semua status', opsi: ['Terisi', 'Kosong'] }])}
        <div id="lk" class="mt-3"></div>
      </div>
    </div>
  `,
  render: rKamar
};

/* ----- Daftar fasilitas (disimpan di INFO.fasilitasList sebagai teks JSON) ----- */
function pecahFas(t) { return String(t || '').split(',').map(s => s.trim()).filter(Boolean); }

function fasList() {
  try {
    const a = JSON.parse(INFO.fasilitasList || '[]');
    return Array.isArray(a) ? a.filter(f => f && f.n).map(f => ({ n: String(f.n), h: Number(f.h) || 0 })) : [];
  } catch (e) { return []; }
}

function setFasList(a) { INFO.fasilitasList = JSON.stringify(a); }

function cbFas(cls, terpilih) {
  const list = fasList();
  const nama = list.map(f => f.n);
  const semua = list.concat(terpilih.filter(t => nama.indexOf(t) < 0).map(n => ({ n: n, h: 0 })));
  if (!semua.length) return `<p class='text-xs text-slate-400'>Belum ada daftar fasilitas. Tambah dulu di menu Fasilitas.</p>`;
  return semua.map(f => `<label class='flex items-center gap-2 text-sm'><input type='checkbox' class='${cls}' value='${esc(f.n)}' ${terpilih.indexOf(f.n) >= 0 ? 'checked' : ''}><span>${esc(f.n)}</span></label>`).join('');
}

function ambilFas(cls) {
  return Array.from(document.querySelectorAll('.' + cls)).filter(c => c.checked).map(c => c.value).join(', ');
}

function rFasilitas(terpilih) {
  $('nfc').innerHTML = cbFas('fc_n', terpilih || []);
}

function rKamar() {
  const nkEl = $('nk');
  if (nkEl) {
    const lamaKos = nkEl.value;
    nkEl.innerHTML = DAFTAR_KOS_DATA.map(k => `<option value='${esc(k.nm)}'>${esc(k.nm)}</option>`).join('');
    if (lamaKos && DAFTAR_KOS_DATA.find(k => k.nm == lamaKos)) nkEl.value = lamaKos;
  }
  rFasilitas(Array.from(document.querySelectorAll('.fc_n')).filter(c => c.checked).map(c => c.value));
  // Pilihan filter kos di toolbar diisi di sini, karena daftar kos baru ada setelah data dimuat
  const selKos = document.querySelector("select[onchange*=\"dfFilter('k','kos'\"]");
  if (selKos) {
    const pilihLama = (DF['k'] && DF['k'].f.kos) || '';
    selKos.innerHTML = `<option value=''>Semua kos</option>` + DAFTAR_KOS_DATA.map(k => `<option value='${esc(k.nm)}'>${esc(k.nm)}</option>`).join('');
    selKos.value = pilihLama;
  }
  const lk = $('lk');
  if (!K.length) {
    lk.innerHTML = `<div class='card text-center text-sm text-slate-500 sm:col-span-2'>Belum ada kamar.</div>`;
  } else {
    const isiK = k => P.filter(p => p.km == k.nm && (p.kos || 'Bina Asri') == (k.kos || 'Bina Asri') && p.st == 'Aktif').map(p => p.n);
    const r = dfPakai('k', K.map((k, i) => ({ k: k, i: i })).sort((a, b) => (a.k.kos || 'Bina Asri').localeCompare(b.k.kos || 'Bina Asri', 'id') || String(a.k.nm).localeCompare(String(b.k.nm), 'id', { numeric: true })),
      o => o.k.nm + ' ' + (o.k.kos || 'Bina Asri') + ' ' + isiK(o.k).join(' '),
      (o, f) => f == 'kos' ? (o.k.kos || 'Bina Asri') : (isiK(o.k).length ? 'Terisi' : 'Kosong'));
    const kartu = r.l.map(({ k, i }) => {
      const isi = isiK(k);
      return `<div class='card'>${fotoSlide([k.foto1, k.foto2, k.foto3, k.foto4, k.foto5])}<div class='flex items-start justify-between gap-2'><div><p class='text-sm font-bold text-slate-700'>${esc(k.kos || 'Bina Asri')}</p><p class='text-sm font-bold text-slate-700'>Kamar</p><b class='block text-3xl font-bold'>${esc(k.nm)}</b></div><div class='text-right'><span class='text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full'>${rp(k.h)} / bulan</span><div class='flex flex-col items-end gap-1 mt-1'>${k.hj ? `<span class='text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full'>${rp(k.hj)} / jam</span>` : ''}${k.hh ? `<span class='text-xs font-semibold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full'>${rp(k.hh)} / hari</span>` : ''}</div></div></div><p class='text-sm mt-2'><span class='inline-block text-[11px] font-bold px-2 py-0.5 rounded-full ${isi.length ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}'>${isi.length ? 'TERISI' : 'KOSONG'}</span> ${esc(isi.join(', '))}</p><div class='flex gap-2 mt-3'><button onclick='editKamar(${i})' class='btn flex-1 bg-amber-100 text-amber-800'>Edit</button><button onclick='hapusKamar(${i})' class='btn flex-1 bg-red-50 text-red-600'>Hapus</button></div></div>`;
    }).join('');
    const tabel = dfTabel(['Kamar', 'Kos', 'Harga/bln', 'Status', 'Penghuni', 'Aksi'], r.l.map(({ k, i }) => {
      const isi = isiK(k);
      return [esc(k.nm), esc(k.kos || 'Bina Asri'), rp(k.h), k.nonaktif == '1' ? `<span class='text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700'>NONAKTIF</span>` : `<span class='text-[11px] font-bold px-2 py-0.5 rounded-full ${isi.length ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}'>${isi.length ? 'TERISI' : 'KOSONG'}</span>`, esc(isi.join(', ') || '-'), `<button onclick='editKamar(${i})' class='text-xs font-semibold text-amber-700 mr-3'>Edit</button><button onclick='hapusKamar(${i})' class='text-xs font-semibold text-red-600'>Hapus</button>`];
    }));
    lk.innerHTML = (r.kosong ? `<div class='card text-center text-sm text-slate-500'>Tidak ada kamar yang cocok.</div>` : (r.tabel ? tabel : `<div class='grid sm:grid-cols-2 gap-3'>${kartu}</div>`)) + r.lagi;
  }
  // Pilihan kamar di form penyewa ikut diperbarui, kecuali jika sudah ada isian yang belum disimpan
  const adaIsianBelumSimpan = pkDiubahUser || ($('pn') && $('pn').value.trim()) || ($('ph') && $('ph').value.trim());
  if (!adaIsianBelumSimpan) isiPilihanKamar();
}

async function TK() {
  const a = $('n1').value.trim(), h = bacaNominal($('n2').value), kos = $('nk').value, fasilitas = ambilFas('fc_n');
  const jml = Math.floor(+$('n_jml').value) || 1;
  if (!a || !h) return toast('Isi No dan Harga', true);
  if (jml < 1 || jml > 100) return toast('Jumlah kamar 1 sampai 100', true);
  const awal = parseInt(a, 10);
  const daftarNo = [];
  for (let i = 0; i < jml; i++) {
    // Nomor berurutan jika nomor awal berupa angka (1, 2, 3, ...), selain itu nomor sama dengan awal
    daftarNo.push(isNaN(awal) || String(awal) !== a ? (i === 0 ? a : a + '-' + (i + 1)) : String(awal + i));
  }
  const foto = [];
  for (const i of [1, 2, 3, 4, 5]) foto.push(await fileFotoKos($('n_f' + i).files[0]));
  const bentrok = daftarNo.filter(no => K.find(k => k.nm == no && (k.kos || '') == kos));
  if (bentrok.length) return toast('Kamar ' + bentrok.join(', ') + ' di ' + kos + ' sudah ada', true);
  daftarNo.forEach(no => K.push({ nm: no, h: h, kos: kos, fasilitas: fasilitas, hj: bacaNominal($('n_hj').value), hh: bacaNominal($('n_hh').value), foto1: foto[0], foto2: foto[1], foto3: foto[2], foto4: foto[3], foto5: foto[4] }));
  for (const i of [1, 2, 3, 4, 5]) $('n_f' + i).value = '';
  $('n_jml').value = '';
  $('n1').value = '';
  $('n2').value = '';
  $('n_hj').value = '';
  $('n_hh').value = '';
  document.querySelectorAll('.fc_n').forEach(c => { c.checked = false; });
  commit();
  toast('Kamar ' + a + ' tersimpan');
}

function editKamar(i) {
  eid = i;
  const k = K[i];
  const pilihKos = DAFTAR_KOS_DATA.map(o => `<option value='${esc(o.nm)}' ${(k.kos || 'Bina Asri') == o.nm ? 'selected' : ''}>${esc(o.nm)}</option>`).join('');
  modal(`<h3 class='font-bold text-lg'>Edit Kamar</h3><label class='lbl'>No kamar</label><input id='e1' class='inp' value='${esc(k.nm)}'><label class='lbl'>Kos</label><select id='e4' class='inp'>${pilihKos}</select><label class='lbl'>Harga per bulan</label><input id='e3' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(k.h)}'><label class='lbl'>Harga per jam (kosong = tidak melayani)</label><input id='e_hj' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(k.hj || '')}'><label class='lbl'>Harga per hari (kosong = tidak melayani)</label><input id='e_hh' inputmode='numeric' oninput='formatNominal(this)' class='inp' value='${fmtNominal(k.hh || '')}'><label class='lbl'>Fasilitas</label><div class='mt-1 space-y-1'>${cbFas('fc_e', pecahFas(k.fasilitas))}</div><label class='lbl'>Foto kamar (maks 5, pilih file hanya jika ingin mengganti)</label>${[1, 2, 3, 4, 5].map(i => `<div class='mt-3 pt-3 border-t border-slate-200'><p class='text-xs font-semibold text-slate-500'>Foto ${i}</p>${k['foto' + i] ? `<div id='ek_kpv${i}' class='flex items-center gap-3 mt-2'><img src='${esc(k['foto' + i])}' class='w-20 h-20 object-cover rounded-lg border'><button type='button' onclick='ekKHapusFoto(${i})' class='text-xs font-bold bg-red-600 text-white px-3 py-2 rounded-lg'>Hapus foto</button></div>` : ''}<input id='ek_kf${i}' type='file' accept='image/*' class='inp mt-2'><input type='checkbox' id='ek_khapus${i}' class='hidden'></div>`).join('')}<label class='flex items-center gap-2 text-sm mt-4'><input id='e_nonaktif' type='checkbox' ${k.nonaktif == '1' ? 'checked' : ''}><span>Nonaktifkan kamar (tidak bisa dibooking sementara)</span></label><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='SE()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`);
}

// Tandai foto kamar untuk dihapus saat Simpan, dan sembunyikan preview-nya
function ekKHapusFoto(n) {
  const cb = $('ek_khapus' + n);
  if (cb) cb.checked = true;
  const pv = $('ek_kpv' + n);
  if (pv) pv.classList.add('hidden');
}

async function SE() {
  const a = $('e1').value.trim(), h = bacaNominal($('e3').value), kos = $('e4').value, fasilitas = ambilFas('fc_e');
  if (!a || !h) return toast('Isi No dan Harga', true);
  const kf = [];
  for (const i of [1, 2, 3, 4, 5]) {
    const file = $('ek_kf' + i).files[0];
    const hapus = $('ek_khapus' + i) && $('ek_khapus' + i).checked;
    kf.push(file ? await fileFotoKos(file) : (hapus ? '' : (K[eid]['foto' + i] || '')));
  }
  const lama = K[eid].nm, kosLama = K[eid].kos || 'Bina Asri';
  const namaP = P.filter(p => p.km == lama && (!p.kos || p.kos == kosLama)).map(p => p.n);
  if (K.find((k, i) => i != eid && k.nm == a && (k.kos || '') == kos)) return toast('Kamar ' + a + ' di ' + kos + ' sudah ada', true);
  K[eid] = { nm: a, h: h, kos: kos, fasilitas: fasilitas, hj: bacaNominal($('e_hj').value), hh: bacaNominal($('e_hh').value), foto1: kf[0], foto2: kf[1], foto3: kf[2], foto4: kf[3], foto5: kf[4], nonaktif: $('e_nonaktif') && $('e_nonaktif').checked ? '1' : '' };
  P.forEach(p => { if (namaP.indexOf(p.n) >= 0) { p.km = a; p.kos = kos; } });
  G.forEach(g => { if (g.km == lama && namaP.indexOf(g.n) >= 0) g.km = a; });
  tutup();
  commit();
  toast('Kamar diperbarui');
}

async function hapusKamar(i) {
  const k = K[i];
  if (!k) return;
  if (!(await konfirmasi('Hapus Kamar ' + k.nm + '? Penyewa di kamar ini ikut terhapus dari daftar.', 'Hapus', true))) return;
  P = P.filter(p => !(p.km == k.nm && (!p.kos || p.kos == (k.kos || 'Bina Asri'))));
  K.splice(i, 1);
  commit();
}
