/* ===== HALAMAN: DATA PENYEWA (kode 'p') ===== */
PAGES.p = {
  html: `
    <h2 class="text-xl lg:text-2xl font-black">Data Penyewa</h2>
    <div class="grid lg:grid-cols-3 gap-4 mt-4 items-start">
      <div class="card lg:sticky lg:top-6">
        <b>Tambah penyewa</b>
        <label class="lbl">Pilih kos</label><select id="pk_kos" class="inp" onchange="isiPilihanKamar(this.value)"></select><label class="lbl">Pilih kamar</label><select id="pk" class="inp" onchange="pkDiubahUser = true"></select>
        <label class="lbl">Nama penyewa</label><input id="pn" class="inp" />
        <label class="lbl">No HP (boleh kosong)</label><input id="ph" class="inp" />
        <label class="lbl">Tanggal mulai menyewa</label><input id="pm" type="date" class="inp" oninput="ubahTipe()" />
        <label class="lbl">Tipe sewa</label><select id="pt_tipe" class="inp" onchange="ubahTipe()"><option value="bulan">Bulanan</option><option value="jam">Per jam</option><option value="hari">Harian</option></select>
        <div id="pt_box" class="hidden"><label class="lbl" id="pt_dl">Durasi</label><input id="pt_dur" type="number" min="1" value="1" class="inp" oninput="ubahTipe()" /><div id="pt_jam" class="hidden"><label class="lbl">Jam mulai</label><input id="pt_jm" type="time" class="inp" oninput="ubahTipe()" /></div><p id="pt_sel" class="text-xs text-slate-500 mt-1"></p></div>
        <label class="lbl">Foto KTP (boleh kosong)</label><input id="pf" type="file" accept="image/*" class="inp" /><label class="lbl">Foto diri (boleh kosong)</label><input id="pfd" type="file" accept="image/*" class="inp" />
                <button onclick="TP()" class="btn w-full bg-green-600 text-white mt-4">+ Tambah Penyewa</button>
      </div>
      <div class="lg:col-span-2 min-w-0">
        ${dfBar("p", () => rPenyewa(), [
          { k: "kos", semua: "Semua kos", opsi: [] },
          { k: "st", semua: "Semua status", opsi: ["Aktif", "Keluar"] },
        ])}
        <div id="lp" class="mt-3"></div>
      </div>
    </div>
  `,
  render: rPenyewa,
};

// Checkbox fasilitas tambahan penyewa. terpilih = [{n,h}], harga yang tersimpan menang atas harga daftar
function cbFx(cls, terpilih, gratisOtomatis) {
  const list = fasList();
  const sel = {};
  terpilih.forEach((t) => {
    sel[t.n] = t.h;
  });
  // Fasilitas gratis (harga 0) langsung tercentang di form tambah
  if (gratisOtomatis)
    list.forEach((f) => {
      if (!f.h && sel[f.n] === undefined) sel[f.n] = 0;
    });
  const semua = list.map((f) => ({
    n: f.n,
    h: sel[f.n] !== undefined ? sel[f.n] : f.h,
  }));
  terpilih.forEach((t) => {
    if (!list.find((f) => f.n == t.n)) semua.push(t);
  });
  if (!semua.length)
    return `<p class='text-xs text-slate-400'>Belum ada daftar fasilitas. Tambah di menu Fasilitas.</p>`;
  return semua
    .map(
      (f) =>
        `<label class='flex items-center gap-2 text-sm'><input type='checkbox' class='${cls}' value='${esc(f.n)}' data-h='${f.h}' ${sel[f.n] !== undefined ? "checked" : ""}><span>${esc(f.n)}</span></label>`,
    )
    .join("");
}

function ambilFx(cls) {
  return JSON.stringify(
    Array.from(document.querySelectorAll("." + cls))
      .filter((c) => c.checked)
      .map((c) => ({ n: c.value, h: Number(c.dataset.h) || 0 })),
  );
}

// Tautan WhatsApp dari nomor HP penyewa (0 di depan diganti 62)
function waLink(hp) {
  let n = String(hp || "").replace(/\D/g, "");
  if (n.startsWith("0")) n = "62" + n.slice(1);
  return "https://wa.me/" + n;
}

function rPenyewa() {
  const selKosP = document.querySelector(
    "select[onchange*=\"dfFilter('p','kos'\"]",
  );
  if (selKosP) {
    const pilihLama = (DF["p"] && DF["p"].f.kos) || "";
    selKosP.innerHTML =
      `<option value=''>Semua kos</option>` +
      DAFTAR_KOS_DATA.map(
        (k) => `<option value='${esc(k.nm)}'>${esc(k.nm)}</option>`,
      ).join("");
    selKosP.value = pilihLama;
  }
  const stP = dfS("p");
  if (!("st" in stP.f)) stP.f.st = "Aktif";
  const selStP = document.querySelector("select[onchange*=\"dfFilter('p','st'\"]");
  if (selStP) selStP.value = stP.f.st;
  const lp = $("lp");
  if (!P.length) {
    lp.innerHTML = `<div class='card text-center text-sm text-slate-500 sm:col-span-2'>Belum ada penyewa aktif.</div>`;
    return;
  }
  const sisaP = (p) =>
    G.filter(
      (g) =>
        g.n == p.n && g.km == p.km && g.s == "K" && tagihanMilik_(g, p) === p,
    ).reduce((a, g) => a + (g.j - g.u), 0);
  const kosP = (p) =>
    p.kos || (K.find((k) => k.nm == p.km) || {}).kos || "Bina Asri";
  const urut = P.map((p, i) => ({ p: p, i: i })).sort((a, b) =>
    String(a.p.km).localeCompare(String(b.p.km), "id", { numeric: true }),
  );
  const r = dfPakai(
    "p",
    urut,
    (o) => o.p.n + " " + o.p.km + " " + (o.p.hp || "") + " " + kosP(o.p),
    (o, f) => (f == "kos" ? kosP(o.p) : o.p.st),
  );
  const kartu = r.l
    .map(({ p, i }) => {
      const t = sisaP(p);
      // Periode bulan pertama: dari tanggal mulai sewa sampai akhir bulan mulai
      const mm = String(p.mulai || "").split("-");
      const per =
        +mm[0] > 2000 && +mm[1] >= 1 && +mm[1] <= 12
          ? periodeSewaBulan(p, +mm[1], +mm[0])
          : "";
      const perAkhir = per ? per.split(" s/d ")[1] || "" : "";
      // Peringatan merah: waktu sewa jam/hari sudah habis, tunggu cek out manual (cek + kunci)
      const habis = p.st == "Aktif" && waktuHabis(p);
      const warnHabis = habis
        ? `<div class='bg-red-50 border border-red-300 text-red-700 rounded-xl p-2 mt-2 text-xs font-bold flex items-center gap-2'><span class='w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0'></span>Waktu sewa habis &mdash; cek out &amp; pengembalian kunci, lalu tekan Keluar.</div>`
        : "";
      const badge =
        p.st == "Keluar"
          ? `<span class='text-[11px] font-bold bg-slate-700 text-white px-2 py-0.5 rounded-full'>KELUAR</span>`
          : `<span class='text-[11px] font-bold bg-green-600 text-white px-2 py-0.5 rounded-full'>AKTIF</span>`;
      return `<div class='card'><div class='flex items-start justify-between gap-2'><b class='truncate'>${esc(p.n)}</b>${badge}</div><div class='flex items-start justify-between gap-2 mt-1'><p class='text-xs text-slate-600 leading-relaxed'>${p.kos ? esc(p.kos) + " - " : ""}Kamar ${esc(p.km)} &bull; HP: ${esc(p.hp || "-")}<br>Mulai: ${fTgl(p.mulai)}${perAkhir ? " s/d " + perAkhir : ""}${p.tglKeluar ? "<br>Keluar: " + esc(fTgl(p.tglKeluar)) : ""}<br>Sisa tagihan: <b class='text-red-600'>${rp(t)}</b></p>${p.hp ? `<a href='${waLink(p.hp)}' target='_blank' rel='noopener' title='Chat WhatsApp' class='shrink-0 w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center shadow'><svg viewBox='0 0 24 24' class='w-5 h-5' fill='currentColor'><path d='M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.4-5.9c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8.9-.3.2-.5.1a6.6 6.6 0 0 1-3.2-2.8c-.2-.4.2-.4.6-1.2.1-.2 0-.3 0-.4l-.7-1.8c-.2-.4-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3 2.9 2.9 0 0 0-.9 2.2 5 5 0 0 0 1.1 2.7 11.5 11.5 0 0 0 4.4 3.9c.6.3 1.1.4 1.5.5a3.6 3.6 0 0 0 1.7.1 2.8 2.8 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.4-.3z'/></svg></a>` : ''}</div>${warnHabis}<div class='flex flex-wrap gap-2 mt-3'>${p.kt ? `<button onclick='LK(${i})' class='btn bg-blue-50 text-blue-700 flex-1'>Lihat KTP</button>` : ""}${p.fd ? `<button onclick='LFD(${i})' class='btn bg-blue-50 text-blue-700 flex-1'>Foto diri</button>` : ""}<button onclick='bukaTagihanPenyewa(${i})' class='btn flex-1 bg-blue-50 text-blue-700'>Tagihan</button><button onclick='editPenyewa(${i})' class='btn flex-1 bg-amber-100 text-amber-800'>Edit</button>${p.st == "Aktif" && p.tipe == "jam" ? `<button onclick='tambahWaktu(${i})' class='btn flex-1 bg-blue-600 text-white'>Tambah waktu</button>` : ""}${p.st == "Aktif" ? `<button onclick='keluarPenyewa(${i})' class='btn flex-1 bg-slate-100'>Keluar</button>` : `<button onclick='masukLagi(${i})' class='btn flex-1 bg-green-600 text-white'>Masuk Lagi</button>`}<button onclick='hapusPenyewa(${i})' class='btn flex-1 bg-red-50 text-red-600'>Hapus</button></div></div>`;
    })
    .join("");
  const tabel = dfTabel(
    ["Nama", "Kos", "Kamar", "HP", "Mulai", "Status", "Sisa tagihan", "Aksi"],
    r.l.map(({ p, i }) => [
      esc(p.n),
      esc(kosP(p)),
      esc(p.km),
      esc(p.hp || "-"),
      fTgl(p.mulai),
      `<span class='text-[11px] font-bold px-2 py-0.5 rounded-full ${p.st == "Keluar" ? "bg-slate-700 text-white" : "bg-green-600 text-white"}'>${p.st == "Keluar" ? "KELUAR" : "AKTIF"}</span>`,
      `<b class='text-red-600'>${rp(sisaP(p))}</b>`,
      `${p.kt ? `<button onclick='LK(${i})' class='text-xs font-semibold text-blue-700 mr-3'>KTP</button>` : ""}${p.fd ? `<button onclick='LFD(${i})' class='text-xs font-semibold text-blue-700 mr-3'>Foto diri</button>` : ""}<button onclick='bukaTagihanPenyewa(${i})' class='text-xs font-semibold text-blue-700 mr-3'>Tagihan</button><button onclick='editPenyewa(${i})' class='text-xs font-semibold text-amber-700 mr-3'>Edit</button>${p.st == "Aktif" ? `<button onclick='keluarPenyewa(${i})' class='text-xs font-semibold text-slate-600 mr-3'>Keluar</button>` : `<button onclick='masukLagi(${i})' class='text-xs font-semibold text-green-700 mr-3'>Masuk Lagi</button>`}<button onclick='hapusPenyewa(${i})' class='text-xs font-semibold text-red-600'>Hapus</button>`,
    ]),
  );
  lp.innerHTML =
    (r.kosong
      ? `<div class='card text-center text-sm text-slate-500'>Tidak ada penyewa yang cocok.</div>`
      : r.tabel
        ? tabel
        : `<div class='grid sm:grid-cols-2 gap-3'>${kartu}</div>`) + r.lagi;
}

// Waktu selesai sewa jam/hari dari mulai + durasi. Bulanan tidak punya waktu selesai.
function hitungSelesai(tipe, mulai, jam, dur) {
  if (!mulai || ["jam", "hari"].indexOf(tipe) < 0) return "";
  const a = mulai.split("-").map(Number),
    d = Math.max(1, +dur || 1),
    pad = (n) => String(n).padStart(2, "0");
  let t;
  if (tipe == "jam") {
    const j = String(jam || "00:00")
      .split(":")
      .map(Number);
    t = new Date(a[0], a[1] - 1, a[2], j[0], (j[1] || 0) + d * 60);
  } else {
    t = new Date(a[0], a[1] - 1, a[2] + d);
  }
  const tgl =
    t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate());
  return tipe == "jam"
    ? tgl + " " + pad(t.getHours()) + ":" + pad(t.getMinutes())
    : tgl;
}

// Tampilkan/sembunyikan isian durasi dan jam sesuai tipe, lalu perbarui keterangan selesai
function ubahTipe() {
  const tipe = $("pt_tipe").value;
  $("pt_box").classList.toggle("hidden", tipe == "bulan");
  $("pt_jam").classList.toggle("hidden", tipe != "jam");
  $("pt_dl").textContent =
    "Durasi (" + ({ jam: "jam", hari: "hari" }[tipe] || "") + ")";
  const s = hitungSelesai(
    tipe,
    $("pm").value,
    $("pt_jm").value,
    $("pt_dur").value,
  );
  $("pt_sel").textContent = s ? "Selesai: " + s : "";
}

// Isi pilihan kos, lalu kamar hanya dari kos yang dipilih
function isiPilihanKamar(pilihKos, pilihNilai) {
  const kosEl = $("pk_kos"),
    pk = $("pk"),
    sebelumnya = pk ? pk.value : "";
  if (!kosEl || !pk) return;
  const daftarKos = [...new Set(K.map((k) => k.kos || "Bina Asri"))];
  const kosPilih = pilihKos || kosEl.value || daftarKos[0] || "";
  kosEl.innerHTML = daftarKos
    .map(
      (k) =>
        `<option value='${esc(k)}' ${k == kosPilih ? "selected" : ""}>${esc(k)}</option>`,
    )
    .join("");
  const kamarKos = K.filter(
    (k) => (k.kos || "Bina Asri") == kosPilih && String(k.nonaktif) !== "1",
  );
  pk.innerHTML = kamarKos.length
    ? kamarKos
        .map((k) => {
          const penuh = kamarTerisi(k.nm, kosPilih);
          return `<option value='${esc(kosPilih + "|" + k.nm)}' ${penuh ? "disabled" : ""}>Kamar ${esc(k.nm)} - ${rp(k.h)}${penuh ? " (terisi)" : ""}</option>`;
        })
        .join("")
    : `<option value=''>Belum ada kamar di kos ini</option>`;
  if (pilihNilai && [...pk.options].some((o) => o.value == pilihNilai))
    pk.value = pilihNilai;
  else if (
    sebelumnya &&
    [...pk.options].some((o) => o.value == sebelumnya && !o.disabled)
  )
    pk.value = sebelumnya;
  else {
    const kosong = kamarKos.find((k) => !kamarTerisi(k.nm, kosPilih));
    if (kosong) pk.value = kosPilih + "|" + kosong.nm;
  }
}

// Pilih kos dan kamar sekaligus, misalnya dari tombol Tambah penyewa di beranda
function pilihKamar(nilai) {
  const kos = String(nilai).split("|")[0];
  isiPilihanKamar(kos, nilai);
}

let KT_SEWA_ULANG = ""; // foto KTP dari penyewa lama, dipakai saat sewa lagi
let pkDiubahUser = false; // true jika pilihan kamar sudah diubah tapi belum disimpan
let fdTmp = ""; // foto diri saat edit penyewa

async function TP() {
  const kmv = $("pk").value,
    kos = kmv.split("|")[0],
    km = kmv.split("|").slice(1).join("|"),
    n = $("pn").value.trim(),
    hp = $("ph").value.trim(),
    mulai = $("pm").value;
  if (!km) return toast("Pilih kamar dulu", true);
  if (kamarTerisi(km, kos))
    return toast("Kamar " + km + " sudah terisi, pilih kamar lain", true);
  if (!n) return toast("Isi nama penyewa", true);
  if (!mulai) return toast("Isi tanggal mulai menyewa", true);
  const tipe = $("pt_tipe").value,
    dur = Math.max(1, Math.floor(+$("pt_dur").value || 1)),
    jamMulai = $("pt_jm").value;
  const kamarT = K.find((k) => k.nm == km && (k.kos || "Bina Asri") == kos);
  if (tipe == "jam" && !jamMulai) return toast("Isi jam mulai", true);
  if (kamarT && tipe != "bulan" && !{ jam: kamarT.hj, hari: kamarT.hh }[tipe])
    return toast(
      "Kamar ini tidak melayani sewa " +
        { jam: "per jam", hari: "harian" }[tipe] +
        ", isi harganya di menu Kamar",
      true,
    );
  let kt = KT_SEWA_ULANG;
  const f = $("pf").files[0];
  if (f) {
    try {
      kt = await kompres(f);
    } catch (e) {
      return toast(e.message, true);
    }
  }
  let fd = "";
  const fdf = $("pfd").files[0];
  if (fdf) {
    try {
      fd = await kompres(fdf);
    } catch (e) {
      return toast(e.message, true);
    }
  }
  KT_SEWA_ULANG = "";
  P.push({
    pid: newId(),
    km: km,
    kos: kos,
    n: n,
    hp: hp,
    kt: kt,
    fd: fd,
    st: "Aktif",
    mulai: mulai,
    tglKeluar: "",
    fasExtra: "",
    tipe: tipe,
    dur: tipe == "bulan" ? 0 : dur,
    jamMulai: tipe == "jam" ? jamMulai : "",
    selesai: hitungSelesai(tipe, mulai, jamMulai, dur),
    prop: "1",
  });
  $("pt_tipe").value = "bulan";
  ubahTipe();
  $("pn").value = "";
  $("ph").value = "";
  $("pf").value = "";
  $("pfd").value = "";
  pkDiubahUser = false;
  commit();
  toast("Penyewa " + n + " tersimpan");
}

function editPenyewa(i) {
  eid = i;
  const x = P[i];
  ktTmp = x.kt || "";
  fdTmp = x.fd || "";
  const kx = x.kos || (K.find((k) => k.nm == x.km) || {}).kos || "Bina Asri";
  const opt = K.map((k) => {
    const ks = k.kos || "Bina Asri";
    const penuh = kamarTerisi(k.nm, ks, i);
    return `<option value='${esc(ks + "|" + k.nm)}' ${ks == kx && k.nm == x.km ? "selected" : ""} ${penuh ? "disabled" : ""}>${esc(ks)} - Kamar ${esc(k.nm)}${penuh ? " (terisi)" : ""}</option>`;
  }).join("");
  modal(
    `<h3 class='font-bold text-lg'>Edit Penyewa</h3><label class='lbl'>Kamar</label><select id='e0' class='inp'>${opt}</select><label class='lbl'>Nama</label><input id='e2' class='inp' value='${esc(x.n)}'><label class='lbl'>No HP</label><input id='e4' class='inp' value='${esc(x.hp || "")}'><label class='lbl'>Tanggal mulai</label><input id='e7' type='date' class='inp' value='${esc(x.mulai || "")}'><label class='lbl'>Status</label><select id='e6' class='inp'><option value='Aktif' ${x.st == "Aktif" ? "selected" : ""}>Aktif</option><option value='Keluar' ${x.st == "Keluar" ? "selected" : ""}>Keluar</option></select><label class='lbl'>Tanggal keluar</label><input id='e10' type='date' class='inp' value='${esc(x.tglKeluar || "")}'>${x.kt ? `<div id='e_pvkt' class='mt-3'><img src='${x.kt}' class='w-24 rounded-xl'><button type='button' onclick='ePvHapus("kt")' class='text-xs font-bold bg-red-600 text-white px-3 py-2 rounded-lg mt-2'>Hapus foto KTP</button></div><input type='checkbox' id='e_hapuskt' class='hidden'>` : ""}<label class='lbl'>Ganti foto KTP (opsional)</label><input id='e5' type='file' accept='image/*' class='inp'>${x.fd ? `<div id='e_pvfd' class='mt-3'><img src='${x.fd}' class='w-24 rounded-xl'><button type='button' onclick='ePvHapus("fd")' class='text-xs font-bold bg-red-600 text-white px-3 py-2 rounded-lg mt-2'>Hapus foto diri</button></div><input type='checkbox' id='e_hapusfd' class='hidden'>` : ""}<label class='lbl'>Ganti foto diri (opsional)</label><input id='e8' type='file' accept='image/*' class='inp'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='SE2()' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`,
  );
}

// Tandai foto KTP/foto diri untuk dihapus saat Simpan, dan sembunyikan preview-nya
function ePvHapus(jenis) {
  const cb = $(jenis == "kt" ? "e_hapuskt" : "e_hapusfd");
  if (cb) cb.checked = true;
  const pv = $(jenis == "kt" ? "e_pvkt" : "e_pvfd");
  if (pv) pv.classList.add("hidden");
}

async function SE2() {
  const kmv = $("e0").value,
    kos = kmv.split("|")[0],
    km = kmv.split("|").slice(1).join("|"),
    n = $("e2").value.trim(),
    hp = $("e4").value.trim(),
    st = $("e6").value,
    mulai = $("e7").value;
  if (!n) return toast("Isi nama", true);
  if (st == "Aktif" && kamarTerisi(km, kos, eid))
    return toast("Kamar " + km + " sudah terisi penyewa lain", true);
  const lama = P[eid];
  const lamaKos =
    lama.kos || (K.find((k) => k.nm == lama.km) || {}).kos || "Bina Asri";
  let kt = $("e_hapuskt") && $("e_hapuskt").checked ? "" : ktTmp;
  const f = $("e5").files[0];
  if (f) {
    try {
      kt = await kompres(f);
    } catch (e) {
      return toast(e.message, true);
    }
  }
  let fd = $("e_hapusfd") && $("e_hapusfd").checked ? "" : fdTmp;
  const fdf = $("e8").files[0];
  if (fdf) {
    try {
      fd = await kompres(fdf);
    } catch (e) {
      return toast(e.message, true);
    }
  }
  if (n != lama.n) {
    G.forEach((g) => {
      if (g.n == lama.n) g.n = n;
    });
    B.forEach((b) => {
      if (b.n == lama.n) b.n = n;
    });
  }
  if (km != lama.km || kos != lamaKos) {
    G.forEach((g) => {
      if (g.n == n && g.s == "K" && g.u == 0 && g.km == lama.km) g.km = km;
    });
  }
  P[eid] = Object.assign({}, lama, {
    km: km,
    kos: kos,
    n: n,
    hp: hp,
    kt: kt,
    fd: fd,
    ktLama: ktTmp,
    fdLama: fdTmp,
    st: st,
    mulai: mulai,
    tglKeluar:
      st == "Keluar"
        ? ($("e10") && $("e10").value) || lama.tglKeluar || hariIni()
        : "",
    fasExtra: "",
  });
  tutup();
  commit();
  toast("Penyewa diperbarui");
}

// Tambah waktu sewa per jam: dihitung dari waktu selesai lama, lalu dibuat tagihan baru sebesar harga per jam x jam
function tambahWaktu(i) {
  const p = P[i];
  if (!p || !p.selesai) return toast("Waktu selesai belum ada", true);
  modal(
    `<h3 class='font-bold text-lg'>Tambah waktu</h3><p class='text-sm text-slate-500'>${esc(p.n)} - Kamar ${esc(p.km)}</p><label class='lbl'>Awal</label><input id='tw_awal' class='inp' value='${esc(p.selesai)}' readonly><label class='lbl'>Jumlah jam ditambah</label><input id='tw_jam' type='number' min='1' value='1' class='inp'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='tambahWaktuSimpan(${i})' class='btn flex-1 bg-green-600 text-white'>Simpan</button></div>`,
  );
}

function tambahWaktuSimpan(i) {
  const p = P[i];
  if (!p) return;
  const n = Math.floor(+$("tw_jam").value || 0);
  if (n < 1) return toast("Isi jumlah jam", true);
  const [tgl, jam] = String(p.selesai).split(" ");
  const kamar = kamarDari(p);
  const harga = kamar ? (kamar.hj || 0) * n : 0;
  if (!harga)
    return toast("Harga per jam kamar belum diisi di menu Kamar", true);
  const selesaiBaru = hitungSelesai("jam", tgl, jam, n);
  const a = tgl.split("-").map(Number);
  G.push({
    id: newId(),
    pid: p.pid || "",
    n: p.n,
    km: p.km,
    b: a[1],
    y: a[0],
    j: harga,
    u: 0,
    s: "K",
    tglLunas: "",
  });
  p.selesai = selesaiBaru;
  tutup();
  commit();
  toast("Waktu ditambah sampai " + selesaiBaru);
}

async function keluarPenyewa(i) {
  const x = P[i];
  const sisa = G.filter((g) => g.n == x.n && g.s == "K").reduce(
    (a, g) => a + (g.j - g.u),
    0,
  );
  const pesan =
    "Terima kasih banyak sudah menginap, semoga nyaman ya! Sebelum menandai " +
    x.n +
    " keluar dari Kamar " +
    x.km +
    ", pastikan barang-barangnya sudah diambil, kondisi kamar dicek, dan kunci sudah dikembalikan." +
    (sisa > 0 ? " Sisa tagihan " + rp(sisa) + " tetap bisa ditagih ya." : "") +
    " Sampai jumpa lagi, kami tunggu menginap berikutnya!";
  modal(
    `<h3 class='font-bold text-lg'>Keluarkan ${esc(x.n)}</h3><p class='text-sm text-slate-500'>Kamar ${esc(x.km)}. Pastikan barang diambil, kondisi kamar dicek, dan kunci dikembalikan.</p><label class='lbl'>Tanggal keluar</label><input id='kel_tgl' type='date' class='inp' value='${hariIni()}'><div class='flex gap-2 mt-4'><button onclick='tutup()' class='btn flex-1 bg-slate-100'>Batal</button><button onclick='keluarPenyewaSimpan(${i})' class='btn flex-1 bg-slate-800 text-white'>Keluar</button></div>`,
  );
}

// Simpan status keluar dengan tanggal yang diisi
function keluarPenyewaSimpan(i) {
  const x = P[i];
  if (!x) return;
  const tgl = $("kel_tgl") ? $("kel_tgl").value : "";
  if (!tgl) return toast("Isi tanggal keluar", true);
  tutup();
  x.st = "Keluar";
  x.tglKeluar = tgl;
  commit();
  toast("Sampai jumpa lagi! " + x.n + " sudah keluar, terima kasih!");
}

async function masukLagi(i) {
  const pm = P[i];
  if (kamarTerisi(pm.km, pm.kos || (K.find((k) => k.nm == pm.km) || {}).kos, i))
    return toast(
      "Kamar " + pm.km + " sudah terisi penyewa lain, tidak bisa masuk lagi",
      true,
    );
  if (
    !(await konfirmasi(
      P[i].n + " masuk lagi? Tagihan jalan lagi mulai bulan ini.",
      "Masuk Lagi",
    ))
  )
    return;
  // Masuk lagi selalu membuat catatan penyewa baru; catatan lama tetap berstatus Keluar
  P.push(
    Object.assign({}, pm, {
      pid: newId(),
      st: "Aktif",
      mulai: hariIni(),
      tglKeluar: "",
      prop: "1",
      selesai:
        tipeSewa(pm) == "bulan"
          ? ""
          : hitungSelesai(tipeSewa(pm), hariIni(), pm.jamMulai, pm.dur),
    }),
  );
  commit();
  toast("Penyewa aktif lagi");
}

// Tagihan bulan tertentu milik penyewa yang mulai sewanya paling akhir sebelum bulan itu.
// Dipakai kalau ada beberapa catatan dengan nama dan kamar yang sama (misalnya penyewa lama yang sudah keluar dan penyewa baru).
function tagihanMilik_(g, p) {
  if (g.pid) return P.find((q) => q.pid == g.pid) || null;
  const grup = P.filter((q) => q.n == p.n && q.km == p.km).map((q) => {
    const m = String(q.mulai || "").split("-");
    const k1 = (+m[0] || 0) * 100 + (+m[1] || 0);
    let k2 = 999999;
    if (q.st == "Keluar" && q.tglKeluar) {
      const e = String(q.tglKeluar).split("-");
      k2 = (+e[0] || 0) * 100 + (+e[1] || 0);
    }
    return { q: q, k1: k1, k2: k2 };
  });
  if (!grup.length) return p;
  const k = (+g.y || 0) * 100 + (+g.b || 0);
  const sebelum = grup.filter((x) => x.k1 <= k);
  const dalam = sebelum.filter((x) => k <= x.k2);
  const latest = (arr) => arr.reduce((a, b) => (b.k1 > a.k1 ? b : a));
  if (dalam.length) return latest(dalam).q;
  if (sebelum.length) return latest(sebelum).q;
  return grup.reduce((a, b) => (b.k1 < a.k1 ? b : a)).q;
}

async function hapusPenyewa(i) {
  const p = P[i];
  if (!p) return;
  // Kalau nama penyewa dipakai lebih dari satu orang, data hanya dihapus untuk kamar ini
  // dan riwayat bayar dicocokkan lewat tagihan yang dibayar, supaya penyewa lain tidak ikut terhapus
  const ambigu = P.filter((q) => q.n == p.n).length > 1;
  const tagihanHapus = G.filter(
    (g) =>
      g.n == p.n && (!ambigu || (g.km == p.km && tagihanMilik_(g, p) === p)),
  );
  const bayarHapus = B.filter((x) => {
    if (x.n != p.n) return false;
    if (!ambigu) return true;
    const t = tagihanDariBayar_(x);
    return !!t && tagihanHapus.indexOf(t) >= 0;
  });
  if (p.st != "Keluar")
    return toast("Penyewa masih aktif. Keluarkan dulu sebelum dihapus.", true);
  if (
    !(await konfirmasi(
      "Hapus penyewa " +
        p.n +
        "? Semua data terkait ikut terhapus permanen: " +
        tagihanHapus.length +
        " tagihan dan " +
        bayarHapus.length +
        " riwayat pembayaran, termasuk di spreadsheet. Tindakan ini tidak bisa dibatalkan.",
      "Hapus",
      true,
    ))
  )
    return;
  const nama = p.n;
  G = G.filter((g) => tagihanHapus.indexOf(g) < 0);
  B = B.filter((x) => bayarHapus.indexOf(x) < 0);
  P.splice(i, 1);
  commit();
  toast("Penyewa " + nama + " dan datanya dihapus");
}

// Daftar tagihan satu penyewa, dengan tombol Bayar dan Edit total (sama seperti di menu Tagihan)
function bukaTagihanPenyewa(i) {
  const p = P[i];
  if (!p) return;
  const ts = G.filter((g) => g.n == p.n).sort(
    (a, b) => a.y * 12 + a.b - (b.y * 12 + b.b),
  );
  const baris = ts.length
    ? ts
        .map((g) => {
          const s = g.j - g.u;
          const status =
            g.s == "L"
              ? `<span class='text-[11px] font-bold bg-green-600 text-white px-2 py-0.5 rounded-full'>LUNAS</span>`
              : `<span class='text-[11px] font-bold bg-red-600 text-white px-2 py-0.5 rounded-full'>BELUM</span>`;
          const bayar =
            g.s == "K"
              ? `<button onclick='bayarTabel(${g.id})' class='btn flex-1 bg-green-600 text-white'>Bayar</button>`
              : "";
          return `<div class='border-b py-3'><div class='flex justify-between items-center'><b class='text-sm'>${esc(BLN[g.b] + " " + g.y)}</b>${status}</div><p class='text-xs text-slate-500 mt-1'>Total ${esc(rp(g.j))} &bull; Dibayar ${esc(rp(g.u))} &bull; Sisa <b class='text-red-600'>${esc(rp(s))}</b></p><div class='flex gap-2 mt-3'>${bayar}<button onclick='editTagihan(${g.id})' class='btn flex-1 bg-amber-100 text-amber-800'>Edit total</button></div></div>`;
        })
        .join("")
    : `<p class='text-sm text-slate-500'>Belum ada tagihan.</p>`;
  modal(
    `<h3 class='font-bold text-lg'>Tagihan ${esc(p.n)}</h3><p class='text-xs text-slate-500 mb-2'>Kamar ${esc(p.km)}</p>${baris}<div class='mt-4'><button onclick='tutup()' class='btn w-full bg-slate-100'>Tutup</button></div>`,
  );
}

function LFD(i) {
  modal(
    `<img src='${P[i].fd}' class='w-full rounded-2xl'><button onclick='tutup()' class='btn w-full bg-slate-100 mt-3'>Tutup</button>`,
  );
}

function LK(i) {
  modal(
    `<img src='${P[i].kt}' class='w-full rounded-2xl'><button onclick='tutup()' class='btn w-full bg-slate-100 mt-3'>Tutup</button>`,
  );
}
