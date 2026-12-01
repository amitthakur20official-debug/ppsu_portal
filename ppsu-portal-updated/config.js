/* ==========================================================================
   CONFIG — apne hisaab se badlo
   ========================================================================== */

/* Admin login (Staff radio se). ISE ZAROOR BADLO.
   Dhyan: ye file public site ka hissa hai, koi bhi source dekh kar ye padh sakta hai. */
window.PPSU_ADMIN = { user: "admin", pass: "admin@123" };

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
