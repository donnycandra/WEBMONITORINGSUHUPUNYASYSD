// Tahap 1: Pengatur tema waktu otomatis pada halaman Splash Pembuka

(function () {
  const $ = id => document.getElementById(id);

  const TEMA_WAKTU = {
    pagi:  { eyebrow: 'SI-SEGAR WEATHER AND DENSITY MONITORING', judul: 'Selamat pagi',  kaki: 'Kesehatan Badan dimulai dari lingkungan yang sehat.', ikon: false },
    siang: { eyebrow: 'SBS ENVIRONMENT MONITOR',                 judul: 'Selamat siang', kaki: 'Sistem Minimum 1 & 2 · Real-time monitoring',         ikon: true  },
    sore:  { eyebrow: 'SBS ENVIRONMENT MONITOR',                 judul: 'Selamat sore',  kaki: 'Sistem Minimum 1 & 2 · Real-time monitoring',         ikon: true  },
    malam: { eyebrow: 'SI-SEGAR WEATHER AND DENSITY MONITORING', judul: 'Selamat malam', kaki: 'Kesehatan Badan dimulai dari lingkungan yang sehat.', ikon: false }
  };

  function terapkanTemaWaktu() {
    const jam = new Date().getHours();
    const w = jam < 4 ? 'malam' : jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18 ? 'sore' : 'malam';
    const t = TEMA_WAKTU[w];
    $('splash-screen').dataset.waktu = w;
    $('splash-icon').classList.toggle('hidden', !t.ikon);
    $('splash-eyebrow').textContent = t.eyebrow;
    $('splash-title').textContent = t.judul;
    $('splash-footer').textContent = t.kaki;
  }

  terapkanTemaWaktu();
  setInterval(terapkanTemaWaktu, 60000);
})();
