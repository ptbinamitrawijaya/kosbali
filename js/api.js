/* ===== API & SINKRON ===== */
let siap = false, timer = null, sedang = false, ulang = false, syncState = 'ok';

async function api(body) {
  if (!API_URL) throw new Error('API_URL belum diisi di js/config.js');
  const r = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw new Error('Server error ' + r.status);
  return await r.json();
}

const SYNC = {
  ok: ['bg-green-400', 'Tersimpan'],
  tunggu: ['bg-amber-400', 'Menunggu...'],
  simpan: ['bg-amber-400', 'Menyimpan...'],
  gagal: ['bg-red-500', 'Gagal simpan']
};

// Overlay loading saat menyimpan ke spreadsheet. Muncul hanya jika proses lebih dari 400 ms.
let loadTimer = null;
function tampilLoading(on, teks) {
  let el = document.getElementById('loadOverlay');
  if (!el) {
    if (!document.getElementById('spinStyle')) {
      const st = document.createElement('style');
      st.id = 'spinStyle';
      st.textContent = '@keyframes spin{to{transform:rotate(360deg)}}';
      document.head.appendChild(st);
    }
    el = document.createElement('div');
    el.id = 'loadOverlay';
    el.style.cssText = 'position:fixed;inset:0;background:rgba(15,23,42,.35);display:none;align-items:center;justify-content:center;z-index:9999';
    el.innerHTML = "<div id='loadTeks' style='background:#fff;border-radius:16px;padding:16px 20px;display:flex;align-items:center;gap:12px;font-size:14px;font-weight:600;color:#334155;box-shadow:0 10px 30px rgba(0,0,0,.2)'><span style='width:20px;height:20px;border:3px solid #cbd5e1;border-top-color:#16a34a;border-radius:50%;animation:spin .8s linear infinite'></span><span id='loadTeksIsi'>Menyimpan ke spreadsheet...</span></div>";
    document.body.appendChild(el);
  }
  const isi = document.getElementById('loadTeksIsi');
  if (isi && teks) isi.textContent = teks;
  else if (isi) isi.textContent = 'Menyimpan ke spreadsheet...';
  if (on) {
    if (!loadTimer && el.style.display != 'flex') loadTimer = setTimeout(() => { el.style.display = 'flex'; loadTimer = null; }, 400);
  } else {
    clearTimeout(loadTimer);
    loadTimer = null;
    el.style.display = 'none';
  }
}

function setSync(s, msg) {
  syncState = s;
  tampilLoading(s == 'simpan');
  const a = SYNC[s];
  const h = `<span class='inline-flex items-center gap-1.5 text-xs'><span class='w-2 h-2 rounded-full ${a[0]}'></span>${a[1]}</span>`;
  const muat = ` <button onclick='muatUlang(false)' class='underline text-xs ml-1'>Muat ulang</button>`;
  $('syncS').innerHTML = h + (s == 'gagal' ? ` <button onclick='kirim()' class='underline text-xs ml-1'>Coba lagi</button>` : muat);
  $('syncH').innerHTML = h + (s == 'gagal' ? ` <button onclick='kirim()' class='underline text-xs ml-1'>Ulangi</button>` : ` <button onclick='muatUlang(false)' class='underline text-xs ml-1'>Muat ulang</button>`);
  if (msg) toast(msg, true);
}

function jadwalSimpan() {
  if (!siap) return;
  setSync('tunggu');
  clearTimeout(timer);
  timer = setTimeout(kirim, 700);
}

async function kirim() {
  if (!siap) return;
  if (sedang) { ulang = true; return; }
  sedang = true;
  setSync('simpan');
  try {
    const r = await api({ action: 'save', token: TOKEN, data: { K, P, G, B, E, M, INFO } });
    if (r.auth === false) {
      keluarLogin('Sesi habis. Perubahan terakhir mungkin belum tersimpan, silakan login lagi.');
      return;
    }
    if (!r.ok) throw new Error(r.error || 'Gagal menyimpan');
    // Ganti foto base64 dengan link Drive, supaya tidak diunggah ulang
    if (Array.isArray(r.kt)) P.forEach((p, i) => { if (r.kt[i]) p.kt = r.kt[i]; });
    if (Array.isArray(r.fd)) P.forEach((p, i) => { if (r.fd[i]) p.fd = r.fd[i]; });
    if (Array.isArray(r.fk)) K.forEach((k, i) => { ['foto1', 'foto2', 'foto3', 'foto4', 'foto5'].forEach((f, j) => { if (r.fk[i] && r.fk[i][j]) k[f] = r.fk[i][j]; }); });
    if (Array.isArray(r.gagal) && r.gagal.length) toast('Data tersimpan, tapi foto gagal diunggah: ' + r.gagal.join('; '), true);
    setSync('ok');
  } catch (e) {
    setSync('gagal', 'Gagal menyimpan: ' + e.message);
  } finally {
    sedang = false;
    if (ulang) { ulang = false; kirim(); }
  }
}

// Muat ulang data dari server. Aman dipakai kapan saja: kalau masih ada perubahan yang belum tersimpan, tidak dimuat ulang supaya data itu tidak tertimpa.
async function muatUlang(otomatis) {
  if (!siap || !TOKEN) return;
  if (syncState !== 'ok') {
    if (!otomatis) toast('Simpan dulu perubahan yang masih menunggu', true);
    return;
  }
  if (!otomatis) tampilLoading(true, 'Memuat data dari spreadsheet...');
  try {
    const r = await api({ action: 'load', token: TOKEN });
    if (r.auth === false) { keluarLogin('Sesi habis, silakan login lagi.'); return; }
    if (!r.ok) throw new Error(r.error || 'Gagal memuat data');
    const d = r.data || {};
    K = d.K || []; P = d.P || []; G = d.G || []; B = d.B || []; E = d.E || []; M = d.M || [];
    perbaikiIdTagihan_();
    DAFTAR_KOS_DATA = d.S || [];
    CL = d.C || [];
    INFO = Object.assign({ fasilitasList: '[]' }, d.INFO || {});
    R();
    if (!otomatis) toast('Data dimuat ulang');
  } catch (e) {
    if (!otomatis) toast('Gagal memuat ulang: ' + e.message, true);
  } finally {
    if (!otomatis) tampilLoading(false);
  }
}

// Saat tab kembali terlihat (misalnya dari HP lain atau setelah lama ditinggal), muat ulang otomatis
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') muatUlang(true);
});

window.addEventListener('beforeunload', e => {
  if (siap && syncState !== 'ok') { e.preventDefault(); e.returnValue = ''; }
});

/* ===== LOGIN ===== */
function showErr(t) {
  const b = $('loginErr');
  b.textContent = t;
  b.classList.remove('hidden');
}

async function masuk() {
  const u = $('loginUser').value.trim(), p = $('loginPass').value;
  $('loginErr').classList.add('hidden');
  if (!u || !p) { showErr('Isi user dan password.'); return; }
  const bt = $('btnMasuk');
  bt.disabled = true;
  bt.textContent = 'Memeriksa...';
  try {
    const r = await api({ action: 'login', user: u, pass: p });
    if (!r.ok) { showErr(r.error || 'Login gagal'); return; }
    TOKEN = r.token;
    USER = r.user;
    localStorage.setItem('kos3_token', TOKEN);
    localStorage.setItem('kos3_user', USER);
    $('loginPass').value = '';
    bt.textContent = 'Memuat data...';
    await mulai();
  } catch (e) {
    showErr('Tidak bisa terhubung ke server: ' + e.message);
  } finally {
    bt.disabled = false;
    bt.textContent = 'Masuk';
  }
}

function keluarLogin(pesan) {
  TOKEN = '';
  siap = false;
  clearTimeout(timer);
  localStorage.removeItem('kos3_token');
  K = []; P = []; G = []; B = []; E = []; M = []; CL = [];
  $('app').classList.add('hidden');
  $('boot').classList.add('hidden');
  tutup();
  $('ikonLogin').classList.remove('hidden');
  if (pesan) {
    $('login').classList.remove('hidden');
    showErr(pesan);
  } else {
    $('publik').classList.remove('hidden');
    muatPublik();
  }
}

async function logout() {
  if (syncState !== 'ok') {
    if (!(await konfirmasi('Masih ada perubahan yang belum tersimpan. Tetap keluar?', 'Keluar', true))) return;
  }
  try { await api({ action: 'logout', token: TOKEN }); } catch (e) {}
  tutup();
  keluarLogin('');
}

async function mulai() {
  const r = await api({ action: 'load', token: TOKEN });
  if (r.auth === false) { keluarLogin('Sesi habis, silakan login lagi.'); return false; }
  if (!r.ok) throw new Error(r.error || 'Gagal memuat data');
  const d = r.data || {};
  K = d.K || []; P = d.P || []; G = d.G || []; B = d.B || []; E = d.E || []; M = d.M || [];
  DAFTAR_KOS_DATA = d.S || [];
  // Judul halaman login ikut dari sheet Kos (terpakai saat sesi habis & login ulang)
  CL = d.C || [];
  INFO = Object.assign({ fasilitasList: '[]' }, d.INFO || {});
  USER = r.user || USER;
  localStorage.setItem('kos3_user', USER);
  siap = true;
  $('login').classList.add('hidden');
  $('publik').classList.add('hidden');
  $('ikonLogin').classList.add('hidden');
  $('boot').classList.add('hidden');
  $('app').classList.remove('hidden');
  T('h');
  R();
  setSync('ok');
  await cekImpor();
  return true;
}

/* ===== IMPOR DATA LAMA DARI BROWSER ===== */
function rd(k) {
  try {
    const v = JSON.parse(localStorage.getItem(k) || '[]');
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}

async function cekImpor() {
  if (K.length || P.length || G.length || B.length || E.length) return;
  const lk = rd('kos2_kamar'), lp = rd('kos2_penyewa');
  if (!lk.length && !lp.length) return;
  if (!(await konfirmasi('Ditemukan data lama di browser ini (' + lk.length + ' kamar, ' + lp.length + ' penyewa). Impor ke spreadsheet?', 'Impor'))) return;
  K = lk;
  P = lp;
  G = rd('kos2_tagihan');
  B = rd('kos2_bayar');
  E = rd('kos2_keluar');
  try {
    const inf = JSON.parse(localStorage.getItem('kos2_info') || 'null');
    if (inf && inf.nama) INFO = inf;
  } catch (e) {}
  for (const p of P) {
    if (p.kt && p.kt.length > 42000) {
      try { p.kt = await kompresSrc(p.kt); } catch (e) { p.kt = ''; }
    }
  }
  commit();
  toast('Data lama berhasil diimpor');
}

/* ===== FOTO ===== */
function kompresSrc(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onerror = () => rej(new Error('File bukan gambar'));
    im.onload = () => {
      let sk = Math.min(1, 520 / Math.max(im.width, im.height));
      let w = Math.max(1, Math.round(im.width * sk)), h = Math.max(1, Math.round(im.height * sk));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(im, 0, 0, w, h);
      let q = 0.7, d = c.toDataURL('image/jpeg', q);
      while (d.length > 42000 && q > 0.25) { q -= 0.1; d = c.toDataURL('image/jpeg', q); }
      if (d.length > 42000) {
        w = Math.round(w * 0.6); h = Math.round(h * 0.6);
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h);
        d = c.toDataURL('image/jpeg', 0.5);
      }
      res(d);
    };
    im.src = src;
  });
}

function kompres(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('Gagal membaca foto'));
    fr.onload = () => kompresSrc(fr.result).then(res, rej);
    fr.readAsDataURL(file);
  });
}
