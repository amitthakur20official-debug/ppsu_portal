/* ==========================================================================
   CONFIG — apne hisaab se badlo
   ========================================================================== */

/* Firebase (Google) ka connection — isi se saara data cloud me store hota hai,
   taaki admin jo bhi add/edit kare wo turant har device/student ko dikhe.
   Ye "config" secret nahi hai, website ke saath public jaana normal hai —
   asli security Firestore "Rules" (Firebase Console me) se aati hai. */
window.PPSU_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC4gY-Dz20veW1U_keWRg-n4VyWH1hyKs4",
  authDomain: "ppsu-portal-d88c3.firebaseapp.com",
  projectId: "ppsu-portal-d88c3",
  storageBucket: "ppsu-portal-d88c3.firebasestorage.app",
  messagingSenderId: "297377193434",
  appId: "1:297377193434:web:f5a62d2e340e0bcb60f4e3",
  measurementId: "G-4DKE4N1G9G"
};

/* Admin login (Staff radio se). Password ab yahan NAHI hai — asli password
   ab Google Firebase Authentication ke andar secure/encrypted hota hai.
   Yahan bas username hai (sirf UI label / email banane ke liye use hota hai).
   Firebase Console me Authentication -> Users me is username@ppsu-admin.local
   wale email se ek user banao, aur wahi password admin login me daalna hoga. */
window.PPSU_ADMIN = { user: "admin" };

/* University ki details (marksheet / certificates ke header me aati hain) */
window.PPSU_UNI = {
  name: "P P SAVANI UNIVERSITY",
  address: "Kosamba, Surat, Gujarat · NAAC A+ Accredited",
  registrar: "Registrar",
  controller: "Controller of Examinations"
};

/* Programs ki list (admin form ke dropdown me aati hai). Naya program jodna ho to yahan likho. */
window.PPSU_PROGRAMS = ["B.Tech", "Diploma", "BCA", "MCA", "BBA", "MBA", "B.Sc", "M.Sc", "M.Tech", "B.Com", "B.Pharm", "Other"];


/* ==========================================================================
   SIGNATORIES (documents ke neeche signature block)
   - Naam aur designation yahan badlo.
   - Signature ki image OPTIONAL hai: sign-registrar.png, sign-dean.png, sign-provost.png
     naam se repo me daalo (sirf us adhikari ki likhit permission se). Image na ho
     to document par signature ke liye khali jagah + line aati hai (print karke haath se sign).
   ========================================================================== */
window.PPSU_SIGNATORIES = {
  registrar:  { name: "Dr. Satish Biradar", title: "Registrar" },
  dean:       { name: "Dr. Niraj Shah",     title: "Dean, School of Engineering (SOE)" },
  provost:    { name: "Dr. Parag Sanghani",  title: "Provost" },
  controller: { name: "Dr. Hiren Patel",     title: "Controller of Examinations" }
};

/* Kaun se document par kaun sign karega (max 3). Apne niyam ke hisaab se badlo. */
window.PPSU_SIGN_LAYOUT = {
  marksheet:   ["controller", "registrar"],
  bonafide:    ["registrar"],
  provisional: ["registrar", "provost"],
  degree:      ["registrar", "provost"],
  migration:   ["registrar"],
  tc:          ["registrar"],
  character:   ["provost"]
};
