// Tahap 2: Logika halaman Masuk & Daftar Akun

(function () {
  const { muatDaftarAkun, simpanDaftarAkun, simpanSesiUser, tampilkanPesan, toggleLihatPassword } = window.SBSAuth;

  window.toggleLihatPassword = toggleLihatPassword;

  window.gantiModeAuth = function (mode) {
    const isMasuk = mode === 'masuk';
    $('form-masuk').classList.toggle('hidden', !isMasuk);
    $('form-daftar').classList.toggle('hidden', isMasuk);
    $('btn-mode-masuk').classList.toggle('aktif', isMasuk);
    $('btn-mode-daftar').classList.toggle('aktif', !isMasuk);
    tampilkanPesan('login-pesan', '', '');
    tampilkanPesan('daftar-pesan', '', '');
  };

  window.prosesMasuk = function (event) {
    event.preventDefault();
    const akunInput = $('login-akun').value.trim().toLowerCase();
    const pwInput = $('login-password').value;
    const cocok = muatDaftarAkun().find(u =>
      (u.akun.toLowerCase() === akunInput || (u.email && u.email.toLowerCase() === akunInput)) && u.password === pwInput
    );
    if (!cocok) {
      return tampilkanPesan('login-pesan', 'Akun atau password tidak sesuai. Silakan periksa kembali.', 'error');
    }

    simpanSesiUser(cocok.akun);
    window.location.href = 'dashboard.html';
  };

  window.prosesDaftar = async function (event) {
    event.preventDefault();
    const nama = $('reg-nama').value.trim();
    const jenisKelamin = $('reg-jk').value;
    const akun = $('reg-akun').value.trim();
    const password = $('reg-password').value;
    if (!nama || !akun || password.length < 4) {
      return tampilkanPesan('daftar-pesan', 'Mohon lengkapi semua kolom dengan benar.', 'error');
    }

    const daftar = muatDaftarAkun();
    if (daftar.some(u => u.akun.toLowerCase() === akun.toLowerCase())) {
      return tampilkanPesan('daftar-pesan', 'Username akun sudah digunakan. Pilih username lain.', 'error');
    }

    const userBaru = {
      akun, password, nama, jenisKelamin, tanggalLahir: '', email: '',
      telepon: '', peran: 'Pengguna', instansi: '', alamat: '', foto: ''
    };
    daftar.push(userBaru);
    simpanDaftarAkun(daftar);
    simpanSesiUser(userBaru.akun);

    // Tunggu sebentar agar data tersimpan ke Firebase sebelum pindah halaman (tidak macet jika offline)
    await Promise.race([
      window.SBSFirebase?.simpanAkunKeDatabase(userBaru) || Promise.resolve(),
      new Promise(r => setTimeout(r, 1200))
    ]);
    window.location.href = 'dashboard.html';
  };
})();
