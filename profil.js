// Tahap 5: Logika halaman Profil User (unggah/hapus foto profil, edit data diri & ubah password)

(function () {
  if (!window.SBSAuth?.ambilUserAktif()) return;
  const {
    FIELD_PROFIL, muatDaftarAkun, simpanDaftarAkun, ambilUserAktif,
    keluarAkun, tampilkanPesan, buatInisial, renderAvatar
  } = window.SBSAuth;

  window.keluarAkun = keluarAkun;

  function muatProfilHalaman() {
    const user = ambilUserAktif();
    if (!user) return;
    const inisial = buatInisial(user.nama);
    const punyaFoto = typeof user.foto === 'string' && user.foto.startsWith('data:image/');
    renderAvatar($('profil-avatar'), user.foto, inisial);
    $('btn-hapus-foto')?.classList.toggle('hidden', !punyaFoto);
    $('profil-view-nama').textContent = user.nama || 'Pengguna';
    $('profil-view-meta').textContent = '@' + user.akun + (user.peran ? ' · ' + user.peran : '');
    $('profil-view-jk').textContent = user.jenisKelamin || '-';
    $('profil-view-instansi').textContent = user.instansi || 'Instansi belum diisi';
    $('profil-view-email').textContent = user.email || 'Email belum diisi';
    FIELD_PROFIL.forEach(([id, key]) => {
      $(id).value = user[key] || (key === 'jenisKelamin' ? 'Laki-laki' : '');
    });
  }

  function perbaruiFotoAktif(dataUrl, pesanSukses) {
    const userAktif = ambilUserAktif();
    if (!userAktif) return;
    const daftar = muatDaftarAkun();
    const idx = daftar.findIndex(u => u.akun.toLowerCase() === userAktif.akun.toLowerCase());
    if (idx === -1) return;
    daftar[idx] = { ...daftar[idx], foto: dataUrl };
    simpanDaftarAkun(daftar);
    window.SBSFirebase?.simpanAkunKeDatabase(daftar[idx]);
    window.SBSLayout?.perbaruiHeaderUser();
    muatProfilHalaman();
    tampilkanPesan('profil-pesan', pesanSukses, 'sukses');
    setTimeout(() => tampilkanPesan('profil-pesan', '', ''), 3500);
  }

  window.prosesUnggahFoto = function (event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      return tampilkanPesan('profil-pesan', 'File harus berupa gambar (JPG, PNG, WebP).', 'error');
    }
    if (file.size > 10 * 1024 * 1024) {
      return tampilkanPesan('profil-pesan', 'Ukuran gambar maksimal 10 MB.', 'error');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const sisi = Math.min(img.width, img.height);
        const sx = (img.width - sisi) / 2;
        const sy = (img.height - sisi) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        canvas.getContext('2d').drawImage(img, sx, sy, sisi, sisi, 0, 0, 256, 256);
        perbaruiFotoAktif(canvas.toDataURL('image/jpeg', 0.82), 'Foto profil berhasil diperbarui.');
      };
      img.onerror = () => tampilkanPesan('profil-pesan', 'Gagal memproses gambar. Coba file lain.', 'error');
      img.src = reader.result;
    };
    reader.onerror = () => tampilkanPesan('profil-pesan', 'Gagal membaca file gambar.', 'error');
    reader.readAsDataURL(file);
  };

  window.hapusFotoProfil = function () {
    perbaruiFotoAktif('', 'Foto profil dihapus, kembali ke inisial.');
  };

  window.simpanProfil = function (event) {
    event.preventDefault();
    const userAktif = ambilUserAktif();
    if (!userAktif) return;
    const daftar = muatDaftarAkun();
    const idx = daftar.findIndex(u => u.akun.toLowerCase() === userAktif.akun.toLowerCase());
    if (idx === -1) return;

    const diperbarui = { ...daftar[idx] };
    FIELD_PROFIL.forEach(([id, key]) => {
      if (key === 'akun') return;
      const val = $(id).value;
      diperbarui[key] = (key === 'jenisKelamin' || key === 'tanggalLahir') ? val : val.trim();
    });
    daftar[idx] = diperbarui;
    simpanDaftarAkun(daftar);
    window.SBSFirebase?.simpanAkunKeDatabase(diperbarui);
    window.SBSLayout?.perbaruiHeaderUser();
    muatProfilHalaman();
    tampilkanPesan('profil-pesan', 'Informasi profil berhasil disimpan.', 'sukses');
    setTimeout(() => tampilkanPesan('profil-pesan', '', ''), 3500);
  };

  window.ubahPassword = function (event) {
    event.preventDefault();
    const userAktif = ambilUserAktif();
    if (!userAktif) return;
    const pwLama = $('pw-lama').value, pwBaru = $('pw-baru').value, pwKonfirm = $('pw-konfirm').value;
    if (pwLama !== userAktif.password) return tampilkanPesan('pw-pesan', 'Password saat ini tidak sesuai.', 'error');
    if (pwBaru !== pwKonfirm) return tampilkanPesan('pw-pesan', 'Konfirmasi password baru tidak cocok.', 'error');

    const daftar = muatDaftarAkun();
    const idx = daftar.findIndex(u => u.akun.toLowerCase() === userAktif.akun.toLowerCase());
    if (idx !== -1) {
      daftar[idx].password = pwBaru;
      simpanDaftarAkun(daftar);
      window.SBSFirebase?.simpanAkunKeDatabase(daftar[idx]);
    }
    $('form-ubah-password').reset();
    tampilkanPesan('pw-pesan', 'Password berhasil diperbarui.', 'sukses');
    setTimeout(() => tampilkanPesan('pw-pesan', '', ''), 3500);
  };

  muatProfilHalaman();

  const prevSync = window.__onAkunSync;
  window.__onAkunSync = () => {
    prevSync?.();
    if (!document.activeElement?.closest('#form-profil')) muatProfilHalaman();
  };
})();
