// Manajemen akun, sesi login & helper UI profil (dibagikan ke seluruh halaman)
// shortcut: password disimpan langsung di RTDB untuk demo, upgrade ke Firebase Auth + Security Rules sebelum dipakai publik

window.$ = id => document.getElementById(id);

const bacaLS = k => { try { return localStorage.getItem(k); } catch { return null; } };
const tulisLS = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };

const KUNCI_AKUN = 'sbs-daftar-akun';
const KUNCI_USER_AKTIF = 'sbs-user-aktif';

const AKUN_BAWAAN = [
  {
    akun: 'admin', password: '123456', nama: 'Administrator SBS', jenisKelamin: 'Laki-laki',
    tanggalLahir: '', email: 'admin@sbs-monitor.id', telepon: '', peran: 'Operator Ruangan',
    instansi: 'Telkom University Surabaya', alamat: '', foto: ''
  },
  {
    akun: 'user', password: 'user', nama: 'User SBS', jenisKelamin: 'Laki-laki',
    tanggalLahir: '', email: 'user@sbs-monitor.id', telepon: '', peran: 'Pengguna',
    instansi: 'Telkom University Surabaya', alamat: '', foto: ''
  }
];

const FIELD_PROFIL = [
  ['profil-nama', 'nama'], ['profil-akun', 'akun'], ['profil-jk', 'jenisKelamin'],
  ['profil-tgl-lahir', 'tanggalLahir'], ['profil-email', 'email'], ['profil-telepon', 'telepon'],
  ['profil-peran', 'peran'], ['profil-instansi', 'instansi'], ['profil-alamat', 'alamat']
];

const kunciAkunDB = akun => String(akun || '').trim().toLowerCase().replace(/[.#$\[\]\/]/g, '_');
const adalahAdmin = user => String(user?.akun || '').trim().toLowerCase() === 'admin';

function pastikanAkunBawaan(daftar) {
  let berubah = false;
  const hasil = daftar.map(u => ({ foto: '', ...u }));
  AKUN_BAWAAN.forEach(def => {
    if (!hasil.some(u => u.akun.toLowerCase() === def.akun.toLowerCase())) {
      hasil.push({ ...def });
      berubah = true;
    }
  });
  if (berubah) tulisLS(KUNCI_AKUN, JSON.stringify(hasil));
  return hasil;
}

function muatDaftarAkun() {
  const mentah = bacaLS(KUNCI_AKUN);
  if (!mentah) {
    tulisLS(KUNCI_AKUN, JSON.stringify(AKUN_BAWAAN));
    return AKUN_BAWAAN.map(u => ({ ...u }));
  }
  try {
    const parsed = JSON.parse(mentah);
    return Array.isArray(parsed) && parsed.length ? pastikanAkunBawaan(parsed) : AKUN_BAWAAN.map(u => ({ ...u }));
  } catch {
    return AKUN_BAWAAN.map(u => ({ ...u }));
  }
}

const simpanDaftarAkun = daftar => tulisLS(KUNCI_AKUN, JSON.stringify(daftar));

function ambilUserAktif() {
  const tersimpan = bacaLS(KUNCI_USER_AKTIF);
  if (!tersimpan) return null;
  return muatDaftarAkun().find(u => u.akun.toLowerCase() === tersimpan.toLowerCase()) || null;
}

function simpanSesiUser(akun) {
  tulisLS(KUNCI_USER_AKTIF, akun);
}

function wajibLogin() {
  const user = ambilUserAktif();
  if (!user) {
    window.location.replace('login.html');
    return null;
  }
  return user;
}

function keluarAkun() {
  simpanSesiUser(null);
  window.location.href = 'login.html';
}

function tampilkanPesan(id, teks, tipe) {
  const el = $(id);
  if (!el) return;
  el.className = 'auth-pesan' + (tipe ? ' ' + tipe : '');
  el.textContent = teks || '';
}

function toggleLihatPassword(inputId) {
  const inp = $(inputId);
  if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
}

function buatInisial(nama) {
  const bagian = String(nama || 'US').trim().split(/\s+/).filter(Boolean);
  return (bagian.length >= 2 ? bagian[0][0] + bagian[1][0] : (bagian[0] || 'US').slice(0, 2)).toUpperCase();
}

function renderAvatar(el, foto, inisial) {
  if (!el) return;
  el.textContent = '';
  if (typeof foto === 'string' && foto.startsWith('data:image/')) {
    const img = document.createElement('img');
    img.src = foto;
    img.alt = 'Foto profil';
    img.className = 'ava-img';
    el.appendChild(img);
  } else {
    el.textContent = inisial;
  }
}

function gabungAkunDariDB(dbObj) {
  if (!dbObj || typeof dbObj !== 'object') return;
  const peta = new Map();
  muatDaftarAkun().forEach(u => peta.set(u.akun.toLowerCase(), u));
  Object.values(dbObj).forEach(u => {
    if (u && u.akun) peta.set(String(u.akun).toLowerCase(), { foto: '', ...u });
  });
  simpanDaftarAkun(pastikanAkunBawaan(Array.from(peta.values())));
  window.__onAkunSync?.();
}

window.SBSAuth = {
  bacaLS, tulisLS, AKUN_BAWAAN, FIELD_PROFIL, kunciAkunDB, adalahAdmin,
  muatDaftarAkun, simpanDaftarAkun, ambilUserAktif, simpanSesiUser,
  wajibLogin, keluarAkun, tampilkanPesan, toggleLihatPassword,
  buatInisial, renderAvatar, gabungAkunDariDB
};
