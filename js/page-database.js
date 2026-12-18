/* ===== HALAMAN: DATABASE TAGIHAN (kode 'd') ===== */
let DB_CARI = '';
let DB_HAL = 1;  // halaman yang sedang tampil
const DB_PER = 20;  // jumlah tagihan per halaman
PAGES.d = {
  html: `
    <h2 class="text-xl lg:text-2xl font-black">Database Tagihan</h2>
    <p class="text-xs text-slate-500 mt-1">Semua tagihan, termasuk penyewa yang sudah keluar. Penyewa hanya bisa dihapus setelah tagihannya dihapus.</p>
    <input id="dbCari" class="inp mt-3" placeholder="Cari nama, kos, kamar, atau bulan" oninput="DB_CARI=this.value;DB_HAL=1;rDatabase()" />
    <div id="ld" class="mt-4"></div>
  `,
  render: rDatabase
};

// Buka form tambah penyewa dengan data penyewa lama sudah terisi
function isiSewaLagi(i) {
  const p = P[i];
  if (!p) return;
  tutup();
  T('p');
  $('pn').value = p.n;
  $('ph').value = p.hp || '';
  KT_SEWA_ULANG = p.kt || '';
}

// Penyewa pemilik tagihan ini (lewat nama dan kamar, dengan aturan tanggal mulai sewa)
function penyewaDariTagihan_(g) {
  const cocok = P.find(q => q.n == g.n && q.km == g.km) || P.find(q => q.n == g.n);
  return cocok ? tagihanMilik_(g, cocok) : null;
}

// Penyewa keluar yang sudah tidak punya tagihan: bisa disewa lagi atau dihapus
function penyewaKeluarTanpaTagihan_() {
  const daftar = P.map((p, i) => ({ p: p, i: i })).filter(x => {
    if (x.p.st != 'Keluar') return false;
    const ambigu = P.filter(q => q.n == x.p.n).length > 1;
    return !G.some(g => g.n == x.p.n && (!ambigu || (g.km == x.p.km && tagihanMilik_(g, x.p) === x.p)));
  });
  if (!daftar.length) return '';
  return `<div class='mt-6'><h3 class='font-bold text-sm'>Penyewa keluar tanpa tagihan</h3><div class='mt-2 space-y-2'>${daftar.map(x => `<div class='card flex items-center justify-between gap-2'><div><b>${esc(x.p.n)}</b> <span class='text-xs text-slate-500'>Kamar ${esc(x.p.km)}</span></div><div class='shrink-0'><button onclick='isiSewaLagi(${x.i})' class='text-xs font-semibold text-green-700 mr-3'>Sewa lagi</button><button onclick='hapusPenyewa(${x.i})' class='text-xs font-semibold text-red-600'>Hapus penyewa</button></div></div>`).join('')}</div></div>`;
}

// Apakah penyewa ini masih punya tagihan
function punyaTagihan_(p) {
  const ambigu = P.filter(q => q.n == p.n).length > 1;
  return G.some(g => g.n == p.n && (!ambigu || (g.km == p.km && tagihanMilik_(g, p) === p)));
}

// Modal setelah tagihan habis: tanya apakah penyewa keluar ini juga mau dihapus
function tanyaHapusPenyewa_(i) {
  const p = P[i];
  if (!p) return;
  modal(`<h3 class='font-bold text-lg'>Tagihan sudah habis</h3><p class='text-sm text-slate-600 mt-2'>${esc(p.n)} (Kamar ${esc(p.km)}) sudah tidak punya tagihan. Hapus penyewa ini sekarang?</p><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Nanti</button><button onclick='tutup();hapusPenyewa(${i})' class='btn flex-1 bg-red-600 text-white'>Hapus penyewa</button></div>`);
}

// Batalkan pelunasan: riwayat bayar tagihan ini dihapus, tagihan kembali belum lunas dan muncul di menu Tagihan
async function kembalikanKeTagihan(id) {
  const g = G.find(x => x.id == id);
  if (!g) return;
  const bayar = B.filter(x => x.n == g.n && x.b == g.b && x.y == g.y && tagihanDariBayar_(x) === g);
  if (!(await konfirmasi('Batalkan lunas ' + g.n + ' ' + BLN[g.b] + ' ' + g.y + '? ' + bayar.length + ' riwayat bayar terhapus.', 'Batalkan Lunas', true))) return;
  B = B.filter(x => bayar.indexOf(x) < 0);
  g.u = 0;
  g.s = 'K';
  g.tglLunas = '';
  const pemilik = penyewaDariTagihan_(g);
  if (pemilik) pemilik.tglKeluar = '';
  commit();
  toast('Berhasil dikembalikan');
}

// Hapus satu tagihan beserta riwayat bayarnya. Hanya untuk penyewa yang sudah keluar.
async function hapusTagihan(id) {
  const g = G.find(x => x.id == id);
  if (!g) return;
  const p = penyewaDariTagihan_(g);
  if (p && p.st != 'Keluar') return toast('Penyewa masih aktif, tagihannya tidak bisa dihapus.', true);
  const bayar = B.filter(x => x.n == g.n && x.b == g.b && x.y == g.y && tagihanDariBayar_(x) === g);
  if (!(await konfirmasi('Hapus tagihan ' + g.n + ' ' + BLN[g.b] + ' ' + g.y + '? ' + bayar.length + ' riwayat bayar ikut terhapus.', 'Hapus', true))) return;
  G = G.filter(x => x !== g);
  B = B.filter(x => bayar.indexOf(x) < 0);
  commit();
  toast('Tagihan dihapus');
  if (p && p.st == 'Keluar' && !punyaTagihan_(p)) tanyaHapusPenyewa_(P.indexOf(p));
}

function rDatabase() {
  const el = $('ld');
  if (!el) return;
  if ($('dbCari')) $('dbCari').value = DB_CARI;
  if (!G.length) {
    el.innerHTML = `<div class='card text-center text-sm text-slate-500'>Belum ada tagihan.</div>`;
    return;
  }
  const cari = DB_CARI.trim().toLowerCase();
  const urut = G.slice()
    .filter(g => {
      const p = penyewaDariTagihan_(g);
      const teks = [g.n, (p && p.kos) || '', g.km, (BLN[g.b] || '') + ' ' + g.y].join(' ').toLowerCase();
      return !cari || teks.indexOf(cari) >= 0;
    })
    .sort((a, b) => ((+a.y) * 12 + (+a.b)) - ((+b.y) * 12 + (+b.b)) || String(a.n).localeCompare(String(b.n)));
  if (!urut.length) {
    el.innerHTML = `<div class='card text-center text-sm text-slate-500'>Tidak ada tagihan yang cocok.</div>`;
    return;
  }
  const kolom = ['Nama', 'Kamar', 'Tgl Masuk', 'Tgl Keluar', 'Tipe Sewa', 'Bulan', 'Total', 'Sudah Dibayar', 'Sisa', 'Status', 'Tgl Lunas', 'Aksi'];
  // Kolom Nama dikunci di kiri saat tabel digeser ke samping
  const totalHal = Math.max(1, Math.ceil(urut.length / DB_PER));
  if (DB_HAL > totalHal) DB_HAL = totalHal;
  const mulai = (DB_HAL - 1) * DB_PER;
  const baris = urut.slice(mulai, mulai + DB_PER).map(g => {
    const p = penyewaDariTagihan_(g);
    const keluar = !p || p.st == 'Keluar';
    const lunas = g.s == 'L';
    const id = JSON.stringify(String(g.id));
    const aksi = [
      keluar && p ? `<button onclick='isiSewaLagi(${P.indexOf(p)})' class='text-xs font-semibold text-green-700 mr-3'>Sewa lagi</button>` : '',
      lunas ? `<button onclick='kembalikanKeTagihan(${id})' class='text-xs font-semibold text-amber-700 mr-3'>Batalkan Lunas</button>` : '',
      keluar ? `<button onclick='hapusTagihan(${id})' class='text-xs font-semibold text-red-600'>Hapus</button>` : `<span class='text-xs text-slate-500'>Penyewa aktif</span>`
    ].join('');
    return [
      `<span class='block max-w-[10rem] break-words whitespace-normal' title='${esc(g.n)}'>${esc(g.n)}</span>`,
      esc(g.km || '-'),
      p && p.mulai ? esc(fTgl(p.mulai)) : '-',
      p && p.tglKeluar ? esc(fTgl(p.tglKeluar)) : '-',
      p ? esc(({ bulan: 'Bulanan', jam: 'Per jam', hari: 'Harian' }[tipeSewa(p)] || '-') + (tipeSewa(p) != 'bulan' && p.dur ? ', ' + p.dur + (tipeSewa(p) == 'jam' ? ' jam' : ' hari') : '')) : '-',
      esc((BLN[g.b] || '') + ' ' + g.y),
      esc(rp(g.j)),
      esc(rp(g.u)),
      lunas ? '-' : `<span class='font-bold text-red-600'>${esc(rp(Math.max(0, g.j - g.u)))}</span>`,
      lunas ? `<span class='font-bold text-green-600'>LUNAS</span>` : `<span class='font-bold text-red-600'>BELUM</span>`,
      g.tglLunas ? esc(fTgl(g.tglLunas)) : '-',
      aksi
    ];
  });
  const nav = urut.length > DB_PER ? `<div class='flex items-center justify-between gap-2 mt-3 text-sm'><button onclick='DB_HAL--;rDatabase()' ${DB_HAL <= 1 ? 'disabled' : ''} class='btn bg-slate-100 disabled:opacity-40'>&larr; Sebelumnya</button><span class='text-xs text-slate-500'>Halaman ${DB_HAL} dari ${totalHal}</span><button onclick='DB_HAL++;rDatabase()' ${DB_HAL >= totalHal ? 'disabled' : ''} class='btn bg-slate-100 disabled:opacity-40'>Berikutnya &rarr;</button></div>` : '';
  el.innerHTML = `<div class='overflow-x-auto'><table class='w-max min-w-full text-sm bg-white'><thead><tr>${kolom.map((h, i) => `<th class='text-left p-2 border-b text-xs font-semibold text-slate-600 bg-slate-50 ${i ? '' : 'sticky left-0 z-10'}'>${h}</th>`).join('')}</tr></thead><tbody>${baris.map(r => `<tr class='group hover:bg-blue-50 transition-colors'>${r.map((c, i) => `<td class='p-2 border-b border-slate-100 align-top ${i ? 'whitespace-nowrap' : 'sticky left-0 bg-white group-hover:bg-blue-50 z-10'}'>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${nav}`;
}
