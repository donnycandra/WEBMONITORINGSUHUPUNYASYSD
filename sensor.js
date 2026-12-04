// Tahap 3 & 4: Sinkronisasi data sensor real-time, riwayat, statistik & simulator (khusus admin)

(function () {
  if (!window.SBSAuth?.ambilUserAktif()) return;
  const { db } = window.SBSFirebase;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));

  let semuaDataRiwayat = [];

  const saranDry = 'Segera ubah AC ke mode dry dan pastikan kebersihan ruanganmu tetap terjaga ya.. Salam sehat';
  const TEMA = {
    baik:    { statusPill: 'Kondisi baik',    bgBanner: '#ebffef', borderBanner: '#8ce0b5', teksBanner: '#006c39', dotWarna: '#00aa5b', bar: 'bar-baik'    },
    waspada: { statusPill: 'Perlu perhatian', bgBanner: '#fff8e6', borderBanner: '#ffd88a', teksBanner: '#8a5a00', dotWarna: '#ffab00', bar: 'bar-waspada' },
    bahaya:  { statusPill: 'Waspada tinggi',  bgBanner: '#ffeaef', borderBanner: '#ffb3c4', teksBanner: '#b8143a', dotWarna: '#f94d63', bar: 'bar-bahaya'  }
  };
  const daftarKondisi = {
    1: { ...TEMA.baik,    indikator: 'Suhu normal - ruangan normal',         tampilan: 'Suhu normal — ruangan sehat',   badgeSuhu: 'Stabil', badgeLembap: 'Normal-Normal', saran: 'Kondisi ruangan baik. Pertahankan sirkulasi udara dan kebersihan ruangan.' },
    2: { ...TEMA.waspada, indikator: 'Suhu hangat - ruangan lembap',         tampilan: 'Suhu hangat — ruangan lembap',  badgeSuhu: 'Hangat', badgeLembap: 'Lembap',        saran: 'Waspada ruanganmu lembap, pastikan tetap ada sirkulasi udara di ruanganmu ya.' },
    3: { ...TEMA.bahaya,  indikator: 'Suhu panas - ruangan sangat lembap',   tampilan: 'Suhu panas — sangat lembap',    badgeSuhu: 'Panas',  badgeLembap: 'Sangat Lembap', saran: saranDry },
    4: { ...TEMA.waspada, indikator: 'Suhu normal - ruangan lembap',         tampilan: 'Suhu normal — ruangan lembap',  badgeSuhu: 'Stabil', badgeLembap: 'Lembap',        saran: 'Waspada ruanganmu lembap, jaga sirkulasi udara tetap lancar.' },
    5: { ...TEMA.waspada, indikator: 'Suhu dingin - ruangan lembap',         tampilan: 'Suhu dingin — ruangan lembap',  badgeSuhu: 'Dingin', badgeLembap: 'Lembap',        saran: 'Waspada ruanganmu lembap pada suhu dingin.' },
    6: { ...TEMA.bahaya,  indikator: 'Suhu dingin - ruangan sangat lembap',  tampilan: 'Suhu dingin — sangat lembap',   badgeSuhu: 'Dingin', badgeLembap: 'Sangat Lembap', saran: saranDry }
  };

  // Fallback ke kode_kondisi/indikator jika payload ESP32 lama belum mengirim status_ac
  function adalahModeDry(statusAc, kodeAtauIndikator) {
    if (statusAc) return String(statusAc).toLowerCase().includes('dry');
    if (typeof kodeAtauIndikator === 'number' || /^\d+$/.test(String(kodeAtauIndikator ?? ''))) return Number(kodeAtauIndikator) > 1;
    return String(kodeAtauIndikator ?? '').toLowerCase().includes('lembap');
  }

  function warnaDotDariIndikator(teks) {
    const t = String(teks).toLowerCase();
    if (t.includes('sangat lembap') || t.includes('panas')) return '#f94d63';
    if (t.includes('lembap') || t.includes('hangat')) return '#ffab00';
    return '#00aa5b';
  }

  function ringkasanAngka(data, kolom, dec = 1, kosong = '--') {
    let sum = 0, count = 0, min = Infinity, max = -Infinity;
    for (const x of data) {
      const raw = x?.[kolom];
      if (raw === '' || raw == null) continue;
      const v = Number(raw);
      if (!Number.isFinite(v)) continue;
      sum += v; count++;
      if (v < min) min = v;
      if (v > max) max = v;
    }
    return count
      ? { rata: (sum / count).toFixed(1), min: min.toFixed(dec), max: max.toFixed(dec) }
      : { rata: kosong, min: kosong, max: kosong };
  }

  function renderStatistik() {
    if (!$('st-sebaran')) return;
    const d = semuaDataRiwayat, n = d.length;
    const suhu = ringkasanAngka(d, 'suhu', 1);
    const lembap = ringkasanAngka(d, 'kelembapan', 0);
    $('st-total').textContent = n;
    $('st-suhu').textContent = suhu.rata;
    $('st-lembap').textContent = lembap.rata;
    $('st-maks').textContent = lembap.max;

    $('st-sebaran').innerHTML = Object.values(daftarKondisi).map(k => {
      const jml = d.filter(x => x.indikator === k.indikator || x.indikator === k.tampilan).length;
      const persen = n ? Math.round(jml / n * 100) : 0;
      return `<div>
        <div class="flex justify-between text-sm mb-1.5">
          <span class="font-semibold text-slate-700">${k.tampilan}</span>
          <span class="font-bold text-slate-900">${jml} data (${persen}%)</span>
        </div>
        <div class="h-3 bg-slate-100 rounded-full overflow-hidden"><div class="h-full rounded-full ${k.bar}" style="width:${persen}%"></div></div>
      </div>`;
    }).join('');
  }

  function renderTabelRiwayat() {
    const container = $('tabel-riwayat');
    if (!container) return;
    if (!semuaDataRiwayat.length) {
      $('total-data').textContent = '0';
      container.innerHTML = `<div class="td-cell" style="grid-column:span 5;justify-content:center;color:#9fa6b0">Belum ada data laporan.</div>`;
      return;
    }
    $('total-data').textContent = semuaDataRiwayat.length;
    container.innerHTML = semuaDataRiwayat.map(item => {
      const isDry = adalahModeDry(item.status_ac, item.indikator);
      return `<div class="td-cell"><p>${esc(item.waktu)}</p></div>
        <div class="td-cell"><p class="font-bold">${esc(item.suhu)}°C</p></div>
        <div class="td-cell"><p class="font-bold">${esc(item.kelembapan)}%</p></div>
        <div class="td-cell"><span class="dot-8" style="background:${warnaDotDariIndikator(item.indikator)}"></span><p>${esc(item.indikator)}</p></div>
        <div class="td-cell"><span class="${isDry ? 'badge-ac-dry' : 'badge-ac-normal'}">${isDry ? 'Mode Dry' : 'Mode Normal'}</span></div>`;
    }).join('');
  }

  const onErr = () => { if ($('koneksi-badge')) $('koneksi-badge').textContent = 'Gagal terhubung'; };

  // 1. Real-time sensor terkini (khusus halaman Dashboard)
  if ($('val-suhu')) {
    db.ref('sensor_terkini').on('value', snap => {
      if ($('koneksi-badge')) $('koneksi-badge').textContent = 'Terhubung real-time';
      const data = snap.val();
      if (!data) return;

      $('val-suhu').textContent = data.suhu ?? '--';
      $('val-lembap').textContent = data.kelembapan ?? '--';
      $('val-ac').textContent = adalahModeDry(data.status_ac, data.kode_kondisi) ? 'Mode Dry' : 'Mode Normal';

      const info = daftarKondisi[data.kode_kondisi];
      if (!info) return;
      $('teks-kondisi').textContent = info.tampilan;
      $('teks-saran').textContent = info.saran;
      $('badge-kondisi').textContent = info.statusPill;
      $('badge-suhu').textContent = info.badgeSuhu;
      $('badge-lembap').textContent = info.badgeLembap;

      const banner = $('banner-kondisi');
      banner.style.backgroundColor = info.bgBanner;
      banner.style.borderColor = info.borderBanner;
      $('teks-kondisi').style.color = info.teksBanner;
      $('teks-saran').style.color = info.teksBanner;
      $('dot-kondisi').style.backgroundColor = info.dotWarna;
    }, onErr);
  }

  // 2. Riwayat sensor (dipakai oleh halaman Dashboard & Statistik)
  // shortcut: dibatasi 500 data terakhir agar unduhan tiap 5 detik tetap ringan; naikkan limit atau tambah filter tanggal jika butuh laporan lintas hari
  if ($('tabel-riwayat') || $('st-sebaran')) {
    renderStatistik();
    db.ref('riwayat_lembap').limitToLast(500).on('value', snap => {
      const logs = snap.val();
      semuaDataRiwayat = logs ? Object.values(logs).reverse() : [];
      renderTabelRiwayat();
      renderStatistik();
    }, onErr);
  }

  // 3. Reset riwayat
  window.hapusRiwayat = () => {
    if (!confirm('Yakin Nih mau Dihapus Laporan Di Database?')) return;
    db.ref('riwayat_lembap').remove().catch(err => alert('Gagal menghapus riwayat: ' + err.message));
  };

  // 4. Simulator data sensor (khusus admin)
  window.simulasiKirimData = (suhu, kelembapan, kode) => {
    if (!window.__sbsAdalahAdmin) return;
    const info = daftarKondisi[kode];
    const status_ac = kode === 1 ? 'AC Mode Normal' : 'AC Mode Dry (Aktif Otomatis)';
    const waktu = new Date().toLocaleString('id-ID');
    Promise.all([
      db.ref('sensor_terkini').set({ suhu, kelembapan, kode_kondisi: kode, status_ac, waktu }),
      db.ref('riwayat_lembap').push({ waktu, suhu, kelembapan, indikator: info.indikator, status_ac })
    ]).catch(err => alert('Gagal mengirim data simulasi: ' + err.message));
  };

  window.SBSSensor = { esc, adalahModeDry, ringkasanAngka, ambilSemuaRiwayat: () => semuaDataRiwayat };
})();
