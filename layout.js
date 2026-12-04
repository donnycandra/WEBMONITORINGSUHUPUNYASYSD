// Pengatur layout bersama (guard login, sidebar buka/tutup & header info user)

(function () {
  const { bacaLS, tulisLS, wajibLogin, buatInisial, renderAvatar, adalahAdmin, ambilUserAktif } = window.SBSAuth;
  const userAwal = wajibLogin();
  if (!userAwal) return;

  const SB_KUNCI = 'sbs-sidebar-tertutup';
  const layarHP = window.matchMedia('(max-width: 900px)');

  function perbaruiHeaderUser() {
    const user = ambilUserAktif();
    if (!user) return;
    renderAvatar($('top-user-ava'), user.foto, buatInisial(user.nama));
    if ($('top-user-nama')) $('top-user-nama').textContent = user.nama || user.akun || 'Pengguna';
    if ($('top-lokasi')) $('top-lokasi').textContent = user.instansi || 'Lokasi belum diisi';
    const isAdmin = adalahAdmin(user);
    window.__sbsAdalahAdmin = isAdmin;
    $('panel-simulator')?.classList.toggle('hidden', !isAdmin);
  }

  function perbaruiSidebar() {
    const cl = document.body.classList;
    const terbuka = layarHP.matches ? cl.contains('sb-open-mobile') : !cl.contains('sb-collapsed');
    document.querySelectorAll('.sb-toggle').forEach(btn => {
      btn.setAttribute('aria-expanded', String(terbuka));
      btn.setAttribute('aria-label', terbuka ? 'Tutup sidebar' : 'Buka sidebar');
    });
  }

  window.bukaTutupSidebar = function () {
    const cl = document.body.classList;
    if (layarHP.matches) cl.toggle('sb-open-mobile');
    else { cl.toggle('sb-collapsed'); tulisLS(SB_KUNCI, cl.contains('sb-collapsed') ? '1' : '0'); }
    perbaruiSidebar();
  };

  if (bacaLS(SB_KUNCI) === '1') document.body.classList.add('sb-collapsed');
  layarHP.addEventListener('change', () => { document.body.classList.remove('sb-open-mobile'); perbaruiSidebar(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('sb-open-mobile')) window.bukaTutupSidebar();
  });

  perbaruiSidebar();
  perbaruiHeaderUser();

  window.SBSLayout = { perbaruiHeaderUser };
  const prevSync = window.__onAkunSync;
  window.__onAkunSync = () => {
    perbaruiHeaderUser();
    prevSync?.();
  };
})();
