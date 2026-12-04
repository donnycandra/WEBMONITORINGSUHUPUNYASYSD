// Koneksi Firebase Realtime Database & sinkronisasi akun (kompatibel dibuka langsung lewat file:// maupun server HTTP)

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBNlq-ZUAttr9u8O1XPxHUwKEgOOewTCVg",
  authDomain: "sbs-monitoring-4df09.firebaseapp.com",
  databaseURL: "https://sbs-monitoring-4df09-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sbs-monitoring-4df09",
  storageBucket: "sbs-monitoring-4df09.firebasestorage.app",
  messagingSenderId: "736423984508",
  appId: "1:736423984508:web:f4c6b6787d13ad1223b8f9",
  measurementId: "G-RDVXV643BE"
};

if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
const db = firebase.database();

function simpanAkunKeDatabase(userObj) {
  if (!userObj?.akun || !window.SBSAuth) return Promise.resolve();
  const key = window.SBSAuth.kunciAkunDB(userObj.akun);
  return db.ref('akun_pengguna/' + key).set(userObj)
    .catch(err => console.warn('Gagal simpan akun ke Firebase:', err.message));
}

async function sinkronkanAkunDatabase() {
  if (!window.SBSAuth) return;
  try {
    const snap = await db.ref('akun_pengguna').once('value');
    const dbAkun = snap.val() || {};
    for (const def of window.SBSAuth.AKUN_BAWAAN) {
      const key = window.SBSAuth.kunciAkunDB(def.akun);
      if (!dbAkun[key]) {
        await db.ref('akun_pengguna/' + key).set(def);
        dbAkun[key] = def;
      }
    }
    window.SBSAuth.gabungAkunDariDB(dbAkun);
    db.ref('akun_pengguna').on('value', s => {
      if (s.val()) window.SBSAuth.gabungAkunDariDB(s.val());
    });
  } catch (err) {
    console.warn('Sinkronisasi akun Firebase dilewati (mode lokal):', err.message);
  }
}

window.SBSFirebase = { db, simpanAkunKeDatabase, sinkronkanAkunDatabase };
sinkronkanAkunDatabase();
