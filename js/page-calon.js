/* ===== HALAMAN: CALON PENYEWA (kode 'c') ===== */
// Data calon ada di CL (sheet Calon). Tidak ikut disimpan massal, jadi pakai aksi sendiri.
PAGES.c = {
  html: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 class="text-xl lg:text-2xl font-black">Calon Penyewa</h2>
        <p class="text-xs text-slate-500">Data masuk dari tombol Pesan via WhatsApp di halaman index. Setujui untuk memasukkannya ke Penyewa.</p>
      </div>
      <button onclick="muatCalon()" class="btn bg-slate-100">Muat ulang</button>
    </div>
    <div id="lc" class="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 mt-4 items-start"></div>
  `,
  render: rCalon
};

function rCalon() {
  const el = $('lc');
  if (!el) return;
  if (!CL.length) {
    el.innerHTML = `<div class='card text-center text-sm text-slate-500 sm:col-span-2 xl:col-span-3'>Belum ada calon penyewa.</div>`;
    return;
  }
  el.innerHTML = CL.slice().reverse().map(c => {
    const kamar = K.find(k => k.nm == c.km && (k.kos || 'Bina Asri') == c.kos);
    const penuh = P.some(p => p.st == 'Aktif' && p.km == c.km && (!p.kos || p.kos == c.kos));
    const status = penuh
      ? `<span class='text-[11px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full shrink-0'>KAMAR TERISI</span>`
      : `<span class='text-[11px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full shrink-0'>KAMAR KOSONG</span>`;
    return `<div class='card border-l-4 border-l-amber-400'><div class='flex items-start justify-between gap-2'><div class='min-w-0'><b class='block truncate text-base'>${esc(c.n)}</b><span class='text-xs text-slate-500'>${esc(c.kos)} &bull; Kamar ${esc(c.km)}${kamar ? ' &bull; ' + rp({ jam: kamar.hj, hari: kamar.hh, bulan: kamar.h }[infoSewaCalon(c).tipe]) + '/' + { jam: 'jam', hari: 'hari', bulan: 'bln' }[infoSewaCalon(c).tipe] : ''}</span></div>${status}</div>` +
      `<p class='text-xs text-slate-600 mt-2 leading-relaxed'>HP: <b>${esc(c.hp)}</b><br>Masuk: ${esc(c.tgl)}</p>` +
      `<div class='bg-amber-50 rounded-xl p-2 mt-2'><p class='text-[11px] font-semibold text-amber-700'>Sewa ${esc({ jam: 'Per jam', hari: 'Harian', bulan: 'Bulanan' }[infoSewaCalon(c).tipe])}</p><p class='text-sm'>${kamar ? esc(teksSewaCalon(c, kamar)) : '-'}</p></div>` +
      (fasilitasCalon(c) ? `<div class='bg-slate-50 rounded-xl p-2 mt-2'><p class='text-[11px] font-semibold text-slate-500'>Fasilitas tambahan diminta</p><p class='text-sm'>${esc(fasilitasCalon(c))}</p></div>` : '') +
      `<div class='flex gap-2 mt-3'><button onclick='tolakCalon(${c.id})' class='btn flex-1 bg-red-50 text-red-600'>Tolak</button>${hargaCalonKosong(c, kamar) ? `<button disabled class='btn flex-1 bg-slate-200 text-slate-500'>Harga belum diisi</button>` : `<button onclick='setujuiCalon(${c.id})' class='btn flex-1 bg-green-600 text-white'>Setujui</button>`}</div></div>`;
  }).join('');
}

// Harga kamar untuk tipe sewa calon kosong (0): calon tidak bisa disetujui sampai harganya diisi di menu Kamar
function hargaCalonKosong(c, kamar) {
  if (!kamar) return true;
  const s = infoSewaCalon(c);
  const h = s.tipe == 'jam' ? kamar.hj : s.tipe == 'hari' ? kamar.hh : kamar.h;
  return !(h > 0);
}

async function muatCalon() {
  try {
    const r = await api({ action: 'load', token: TOKEN });
    if (r.auth === false) { keluarLogin('Sesi habis, silakan login lagi.'); return; }
    if (!r.ok) throw new Error(r.error || 'Gagal memuat');
    CL = (r.data || {}).C || [];
    rCalon();
    toast('Daftar calon diperbarui');
  } catch (e) {
    toast('Gagal memuat calon: ' + e.message, true);
  }
}

async function hapusCalonServer(id) {
  tampilLoading(true, 'Menghapus calon penyewa...');
  let r;
  try { r = await api({ action: 'calonHapus', token: TOKEN, id: id }); } finally { tampilLoading(false); }
  if (r.auth === false) { keluarLogin('Sesi habis, silakan login lagi.'); return false; }
  if (!r.ok) throw new Error(r.error || 'Gagal menghapus calon');
  CL = CL.filter(c => c.id != id);
  return true;
}

async function tolakCalon(id) {
  const c = CL.find(x => x.id == id);
  if (!c) return;
  if (!(await konfirmasi('Tolak calon ' + c.n + '? Datanya dihapus dari daftar calon.', 'Tolak', true))) return;
  try {
    if (await hapusCalonServer(id)) { rCalon(); toast('Calon ditolak'); }
  } catch (e) {
    toast(e.message, true);
  }
}

// Fasilitas tambahan saja: buang ringkasan sewa ("Sewa ... Rp ...") yang ikut tersimpan di teks extra
function fasilitasCalon(c) {
  return String(c.extra || '').replace(/^Sewa\s.*?Rp\s?[\d.]+(?:,\s*|$)/, '').trim();
}

// Info sewa dari data calon: tipe, durasi, jam, tanggal mulai (dibaca dari teks extra), dan waktu selesai
function infoSewaCalon(c) {
  const tipe = ['jam', 'hari'].indexOf(c.tipe) >= 0 ? c.tipe : 'bulan';
  const dur = tipe == 'bulan' ? 0 : Math.max(1, Math.floor(+c.dur || 1));
  const jam = tipe == 'jam' ? String(c.jamMulai || '') : '';
  const m = String(c.extra || '').match(/mulai (\d{4}-\d{2}-\d{2})/);
  const mulai = tipe != 'bulan' && m ? m[1] : hariIni();
  return { tipe: tipe, dur: dur, jam: jam, mulai: mulai, selesai: hitungSelesai(tipe, mulai, jam, dur) };
}

function teksSewaCalon(c, kamar) {
  const s = infoSewaCalon(c);
  const h = s.tipe == 'jam' ? kamar.hj : s.tipe == 'hari' ? kamar.hh : kamar.h;
  const sat = { jam: 'jam', hari: 'hari', bulan: 'bln' }[s.tipe];
  if (s.tipe == 'bulan') return rp(h) + '/bln. Mulai sewa hari ini dan tagihan akan berjalan';
  return rp(h) + '/' + sat + ' x ' + s.dur + ' ' + sat + ', mulai ' + s.mulai + (s.jam ? ' jam ' + s.jam : '') + ', selesai ' + s.selesai;
}

async function setujuiCalon(id) {
  const c = CL.find(x => x.id == id);
  if (!c) return;
  const kamarCek = K.find(k => k.nm == c.km && (k.kos || 'Bina Asri') == c.kos);
  if (hargaCalonKosong(c, kamarCek)) return toast('Harga kamar untuk tipe sewa ini belum diisi di menu Kamar', true);
  const kamar = K.find(k => k.nm == c.km && (k.kos || 'Bina Asri') == c.kos);
  if (!kamar) return toast('Kamar ' + c.km + ' di ' + c.kos + ' tidak ditemukan', true);
  const terisi = P.some(p => p.st == 'Aktif' && p.km == c.km && (!p.kos || p.kos == c.kos));
  // Centang awal: fasilitas bawaan kamar (gratis, sudah termasuk harga kamar) + tambahan calon yang cocok dengan daftar
  const bawaan = pecahFas(kamar.fasilitas).map(n => ({ n: n, h: 0 }));
  const daftar = fasList();
  const awal = bawaan.slice();
  String(c.extra || '').split(',').map(s => s.trim()).filter(Boolean).forEach(t => {
    const f = daftar.find(x => x.n.toLowerCase() == t.toLowerCase());
    if (f && !awal.find(a => a.n == f.n)) awal.push({ n: f.n, h: f.h });
  });
  // Tanpa fasilitas berbiaya: tampilkan fasilitas kamar saja (daftar biasa, tetap tersimpan lewat input tersembunyi)
  const adaBerbiaya = daftar.some(f => f.h > 0);
  const blokFas = adaBerbiaya
    ? `<label class='lbl'>Fasilitas penyewa (bawaan kamar gratis + tambahan berbiaya)</label><div class='mt-1 space-y-1'>${cbFx('fx_c', awal)}</div>`
    : `<label class='lbl'>Fasilitas kamar</label>` + (awal.length
      ? `<ul class='list-disc ml-5 text-sm mt-1 space-y-1'>${awal.map(f => `<li>${esc(f.n)}<input type='checkbox' class='fx_c' value='${esc(f.n)}' data-h='0' checked hidden></li>`).join('')}</ul>`
      : `<p class='text-sm text-slate-400 mt-1'>Belum ada data fasilitas kamar.</p>`);
  modal(`<h3 class='font-bold text-lg'>Setujui ${esc(c.n)}</h3><p class='text-sm text-slate-500'>${esc(c.kos)} &bull; Kamar ${esc(c.km)} &bull; ${esc(teksSewaCalon(c, kamar))}.</p>${terisi ? `<p class='text-xs bg-amber-50 text-amber-800 rounded-xl p-2 mt-2'>Kamar ini masih terisi penyewa aktif.</p>` : ''}${fasilitasCalon(c) ? `<div class='bg-slate-50 rounded-xl p-2 mt-3'><p class='text-[11px] font-semibold text-slate-500'>Fasilitas tambahan yang diminta calon</p><p class='text-sm'>${esc(fasilitasCalon(c))}</p></div>` : ''}${blokFas}<div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='prosesSetuju(${c.id})' class='btn flex-1 bg-green-600 text-white'>Setujui</button></div>`);
}

async function prosesSetuju(id) {
  const c = CL.find(x => x.id == id);
  if (!c) return;
  const fx = ambilFx('fx_c');
  try {
    if (!(await hapusCalonServer(id))) return;
  } catch (e) {
    return toast(e.message, true);
  }
  const sw = infoSewaCalon(c);
  P.push({ pid: newId(), km: c.km, kos: c.kos, n: c.n, hp: c.hp, kt: '', st: 'Aktif', mulai: sw.mulai, tglKeluar: '', fasExtra: fx, tipe: sw.tipe, dur: sw.dur, jamMulai: sw.jam, selesai: sw.selesai, prop: '1' });
  tutup();
  commit();
  toast(c.n + ' disetujui dan masuk ke Penyewa');
}
