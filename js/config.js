/* ===== PENGATURAN ===== */
// Tempel URL web app Apps Script (berakhiran /exec) di sini:
const API_URL =
  "https://script.google.com/macros/s/AKfycbzfdnnx4Do96Lg5xljpsRjIuWxEp_UXCMSTNXzeylpznpFnODjbNW-lcBz4_sm00gLO/exec";

const BLN = [
  "",
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

// Menu navigasi: [kode halaman, label, nama ikon]
const NAV = [
  ["h", "Beranda", "home"],
  ["o", "Kos", "building"],
  ["k", "Kamar", "bed"],
  ["f", "Fasilitas", "check"],
  ["p", "Penyewa", "user"],
  ["d", "Database", "database"],
  ["m", "Pendapatan", "wallet"],
  ["c", "Calon", "inbox"],
  ["t", "Tagihan", "receipt"],
  ["u", "Pengeluaran", "wallet"],
  ["r", "Tata Tertib", "receipt"],
];

// Daftar halaman, urutan = urutan menu. Isi tiap halaman ada di js/page-*.js
const MENU = ["h", "o", "k", "f", "p", "d", "m", "c", "t", "u", "r"];
