/* ==========================================================================
   CONFIG — edit these values for your university
   ========================================================================== */

/* Firebase (Google) connection. All data is stored in the cloud so that anything the
   admin adds or edits is instantly visible on every device.
   This config is not a secret; it is normal for it to be public with the website.
   Real protection comes from the Firestore "Rules" (set in the Firebase Console). */
window.PPSU_FIREBASE_CONFIG = {
  apiKey: "AIzaSyC4gY-Dz20veW1U_keWRg-n4VyWH1hyKs4",
  authDomain: "ppsu-portal-d88c3.firebaseapp.com",
  projectId: "ppsu-portal-d88c3",
  storageBucket: "ppsu-portal-d88c3.firebasestorage.app",
  messagingSenderId: "297377193434",
  appId: "1:297377193434:web:f5a62d2e340e0bcb60f4e3",
  measurementId: "G-4DKE4N1G9G"
};

/* Admin login (Staff option). The password is NOT stored here; it lives encrypted inside
   Google Firebase Authentication. Only the username is kept here.
   In Firebase Console -> Authentication -> Users, create a user with the email
   <username>@ppsu-admin.local and use that password to sign in as admin. */
window.PPSU_ADMIN = { user: "admin" };

/* University details (shown in the header of marksheets and certificates) */
window.PPSU_UNI = {
  /* Optional line shown under the faculty name on the marksheet (leave empty to hide), e.g. "(Private University established under ... Act)" */
  estLine: "",
  short: "PPSU",
  name: "P P SAVANI UNIVERSITY",
  address: "Kosamba, Surat, Gujarat · NAAC A+ Accredited",
  registrar: "Registrar",
  controller: "Controller of Examinations"
};

/* List of programmes (shown in the admin form dropdown). Add a new programme here. */
window.PPSU_PROGRAMS = ["B.Tech", "Diploma", "BCA", "MCA", "BBA", "MBA", "B.Sc", "M.Sc", "M.Tech", "B.Com", "B.Pharm", "Other"];


/* ==========================================================================
   SIGNATORIES (signature block at the bottom of documents)
   - Change the names and designations here.
   - Signature images are OPTIONAL: sign-registrar.png, sign-dean.png, sign-provost.png,
     sign-controller.png in the same folder (use only with the written permission of the
     signing authority). Without an image, an empty space and a line is shown so the
     document can be signed by hand after printing.
   ========================================================================== */
window.PPSU_SIGNATORIES = {
  registrar:  { name: "Dr. Satish Biradar", title: "Registrar" },
  dean:       { name: "Dr. Niraj Shah",     title: "Dean, School of Engineering (SOE)" },
  provost:    { name: "Dr. Parag Sanghani",  title: "Provost" },
  controller: { name: "Dr. Hiren Patel",     title: "Controller of Examinations" }
};

/* Who signs which document (max 3). Change according to your university rules. */
window.PPSU_SIGN_LAYOUT = {
  marksheet:   ["controller"],
  bonafide:    ["registrar"],
  provisional: ["registrar", "provost"],
  degree:      ["registrar", "provost"],
  migration:   ["registrar"],
  tc:          ["registrar"],
  character:   ["provost"]
};
