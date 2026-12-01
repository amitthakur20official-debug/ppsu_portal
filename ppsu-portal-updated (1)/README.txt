P P SAVANI UNIVERSITY — STUDENT PORTAL (Google Firebase se chalta hai)
=======================================================================

FILES
-----
index.html        Login (Staff/Admin + Student)
admin.html        Admin panel
student.html      Student dashboard
marksheet.html    Auto marksheet (semester-wise + consolidated), print/PDF
certificate.html  Bonafide, Provisional, Degree, Migration, TC, Character
verify.html       QR scan karne par khulta hai — document verify
config.js         <-- Firebase config, Admin password, University ka naam, Programs
app.js, style.css, images
sign-*.png, seal.png     (signature/seal ki images)


DATA KAHAN STORE HOTA HAI
--------------------------
Ab saara data Google Firebase (Firestore) cloud database me live store hota hai —
koi data-XX.json files nahi, koi zip/GitHub-upload wala tareeka nahi.
Admin jo bhi Save / Edit / Delete karta hai, turant (1-2 second me) har student
ke apne device/browser me bhi dikhne lagta hai. Students apne-apne phone/computer
se seedha login kar sakte hain aur apna hi data dekhte hain.


PEHLI BAAR SETUP
----------------
1. Firebase project (https://console.firebase.google.com) pehle se bana hua hai
   aur uska config config.js me daal diya gaya hai (PPSU_FIREBASE_CONFIG).
2. Firebase Console -> Firestore Database -> Rules tab me jaake ye rules paste karo
   aur "Publish" karo (warna 30 din baad data band ho jayega — test mode apne aap expire hota hai):

     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /students/{id} { allow read: if true; allow write: if true; }
         match /meta/{id}     { allow read: if true; allow write: if true; }
       }
     }

3. Saari files (index.html, app.js, config.js, images, ye README) kisi bhi static
   hosting par daal do — Netlify, Vercel, GitHub Pages, ya apni hosting ka
   File Manager / FTP. Koi backend/server code nahi chahiye, ye plain static files hain.
4. config.js kholke admin ka password badlo, University ka naam/address, aur
   Programs ki list apne hisaab se badlo.


ROZ KA KAAM (ADMIN)
-------------------
A) Ek-ek student: admin.html -> form bharo -> Save Student. (turant live ho jata hai)
B) Bahut saare students ek saath (Bulk Import):
   1. "Students template" download karo, Excel me bharo, "Save As -> CSV (UTF-8)".
      Columns: enrollment, name, program, course, semester, status, academicYear,
      fatherName, dob, attendance, feeTotal, feePaid, password
   2. "1) Students CSV" me upload karo. Jin naye students ka password blank hoga
      unka password apne aap ban jata hai aur credentials.csv download hoti hai
      (use students ko dene ke liye sambhal ke rakho).
   3. "Marks template" bharke "2) Marks CSV" me upload karo
      (enrollment, semester, code, subject, credits, internal, maxInt, external, maxExt).
      Total, grade, SGPA, CGPA apne aap nikalte hain.
C) Certificates: student ke form me "Certificates" box me jo issue karna hai
   (Provisional, Degree, Migration, TC, Character) tick karo + date daalo + Save.
   Student ke dashboard "Documents" me wo "View / Print" ho jata hai.
   Bonafide apne aap milta hai jab status "Studying" ho.
D) Backup: upar hare box me "Poora data backup karo (JSON)" se kabhi-kabhi
   apna data ek zip me bachaa ke rakho (safety ke liye, zaroori nahi).

Admin ab kisi bhi computer/browser se login karke kaam kar sakta hai — sab
Firestore (cloud) me seedha save hota hai, kisi ek device tak limited nahi.


STUDENT KYA DEKH SAKTA HAI
--------------------------
Login (Enrollment + Password) -> apna profile, photo, attendance, fees, CGPA,
notices, semester-wise marksheet, consolidated marksheet, bonafide, aur jo
certificates issue hue hain. Sirf ADMIN hi document Print/Save as PDF kar
sakta hai — student sirf dekh sakta hai (download/print button student ko
nahi dikhta).
Har document par QR hota hai: koi bhi scan kare to verify.html khulta hai aur
"Record mila / nahi mila" batata hai (bina login ke).
Student apna password khud nahi badal sakta — admin form me "Naya Password"
daal kar badalta hai.


SECURITY — ZAROOR PADHO
-----------------------
ADMIN LOGIN ab real Google Firebase Authentication se hota hai:
 - Admin ka password ab kahin bhi file me likha nahi hai — Firebase Console
   me ek baar banaya jaata hai aur Google ke paas encrypted rehta hai.
 - SETUP (ek baar): Firebase Console -> Authentication -> Sign-in method ->
   "Email/Password" enable karo. Phir "Users" tab -> "Add user" ->
     Email:    <username>@ppsu-admin.local   (username wahi jo config.js me
               PPSU_ADMIN.user me likha hai, default "admin")
     Password: jo bhi aap admin login ke liye rakhna chahte ho
   Bas, ab index.html pe admin usi username + yahi password se login karega.
 - Firestore Rules me likho (data ko likhna/badalna/delete karna ab sirf
   isi real-login-wale admin ke liye allowed hai):

     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /students/{id} { allow read: if true; allow write: if request.auth != null; }
         match /meta/{id}     { allow read: if true; allow write: if request.auth != null; }
       }
     }

 - Isse koi bhi random banda (chahe wo technical ho aur Firestore API seedha
   use kare) ab data likh/badal/delete NAHI kar sakta — sirf asli admin
   login (Firebase se verified) hi likh sakta hai.
 - Student data abhi bhi PADHNA (read) sabke liye open hai (verify.html aur
   student-login ke kaam karne ke liye zaroori hai) — agar is "read" ko bhi
   poori tarah lock karna ho (sirf wahi student apna data dekhe), uske liye
   har student ka apna real Firebase login chahiye hoga, jisme admin
   password-reset ke liye ek paid "Cloud Function" (Blaze plan) lagta hai —
   ye chahiye ho to bata dena, alag se add kar denge.


DOCUMENT DESIGN / SIGNATURE / SEAL
-----------------------------------
(Pehle jaisa hi — koi badlav nahi)
Marksheet / certificates cream paper, gold frame, premium signature block
(QR + University Seal + Signatories) ke saath aate hain. config.js me
PPSU_SIGNATORIES aur PPSU_SIGN_LAYOUT se naam/designation/kaun-kis-document-par
sign karega control hota hai. sign-*.png aur seal.png images project me already
hain (transparent background).
