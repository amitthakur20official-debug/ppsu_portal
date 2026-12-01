P P SAVANI UNIVERSITY — STUDENT PORTAL (bina Firebase / server ke)
==================================================================

FILES (sab flat hain, koi folder nahi — GitHub pe seedha upload ho jayengi)
--------------------------------------------------------------------------
index.html        Login (Staff/Admin + Student)
admin.html        Admin panel
student.html      Student dashboard
marksheet.html    Auto marksheet (semester-wise + consolidated), print/PDF
certificate.html  Bonafide, Provisional, Degree, Migration, TC, Character
verify.html       QR scan karne par khulta hai — document verify
config.js         <-- Admin password, University ka naam, Programs ki list
app.js, style.css, images
sign-*.png, seal.png     (optional — signature/seal ki images, neeche dekho)
data-00.json ... data-63.json, notices.json
                  <-- Students ka data (admin panel khud banata hai)


DATA KAISE STORE HOTA HAI (bahut students ke liye)
--------------------------------------------------
Sab students ek badi file me nahi hote. Data 64 chhoti files me baanta
jata hai (enrollment number se tay hota hai kaun si file). Student login
karta hai to sirf wahi ek chhoti file load hoti hai — isliye hazaaron
students par bhi tez chalta hai. Ek student badalne par sirf 1 file badalti hai.
  - Aaram se chalega: lagbhag 10,000 students tak (photo ke saath).
  - Isse zyada ho to config ka SHARDS number badhana padega ya proper
    server/database lagana padega.
  - GitHub web upload ek baar me max 100 files leta hai; ye system max 65.


PEHLI BAAR SETUP
----------------
1. Saari files GitHub repo me upload karo (Add file -> Upload files).
2. Settings -> Pages -> Deploy from branch (main / root) -> Save.
   Site ka URL: https://<username>.github.io/<repo>/
   (Computer pe index.html double-click karne se nahi chalega — hosted site chahiye.
    Render pe use karo to "Static Site" banao, Web Service nahi.)
3. config.js kholke admin ka password badlo, University ka naam/address likho,
   Programs ki list apne hisaab se badlo.


ROZ KA KAAM (ADMIN)
-------------------
A) Ek-ek student: admin.html -> form bharo -> Save Student.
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
D) PUBLISH (zaroori): upar peele box me "Badli hui files download karo (zip)"
   -> zip extract karo -> GitHub me Upload files -> andar ki saari files daalo
   -> Commit -> admin me "Upload ho gaya" dabao. 1-5 minute me sab ko dikhega.

Dhyan: admin ka kaam ek hi computer/browser se karo. Draft us browser me
save rehta hai; browser ka data clear kiya to unpublished kaam chala jayega.
Isliye kabhi-kabhi "Saari files download (backup)" le lena.


STUDENT KYA DEKH SAKTA HAI
--------------------------
Login (Enrollment + Password) -> apna profile, photo, attendance, fees, CGPA,
notices, semester-wise marksheet, consolidated marksheet, bonafide, aur jo
certificates issue hue hain. Sab Print / Save as PDF ho sakte hain.
Har document par QR hota hai: koi bhi scan kare to verify.html khulta hai aur
"Record mila / nahi mila" batata hai (bina login ke).
Student apna password khud nahi badal sakta — admin form me "Naya Password"
daal kar badalta hai.


LOGO: marksheet / certificate ke header me logo-full.png (emblem + naam) aata hai. Badalna ho to same naam se file replace karo.

MARKSHEET (GRADE SHEET) AUR CERTIFICATES KE EXTRA FIELDS
-------------------------------------------------------
Grade Sheet me Father's Name, Mother's Name, Faculty/School aur har semester ka Exam session aata hai.
Admin form me ye fields hain (Mother's Name, Faculty / School, aur Semester Results ke paas "Exam session").
Bulk CSV me columns: motherName, faculty (students) aur session (marks). Templates download karke dekh lo.
Certificates cream paper par gold frame me aate hain; naam script font (Great Vibes) me — Google Fonts ke liye internet chahiye.

DOCUMENT DESIGN
---------------
Marksheet aur certificates ka design simple aur classic hai (safed kaagaz, kaali patli lines, ek maroon rang).
Standard serif font use hota hai, isliye alag se internet-font ki zaroorat nahi.
Print: certificate A4 landscape, marksheet A4 portrait. Rang style.css me '.doc{--a1:...}' se badal sakte ho.

SIGNATURE AUR SEAL (premium signature block)
--------------------------------------------
Har marksheet / certificate ke neeche ek premium block aata hai:
QR code | University Seal | Signatories (signature ki jagah, line, naam, designation).
Document par gold-maroon frame aur halka logo watermark bhi hota hai.

1. Kaun sign karega: config.js me PPSU_SIGNATORIES (naam + designation) aur
   PPSU_SIGN_LAYOUT (kaun se document par kaun, max 3) badlo. Default sirf
   namoona hai (Registrar, Dean SOE, Provost) — apne University ke niyam ke
   hisaab se badlo. (Jaise Diploma/BCA ki marksheet par Dean SOE nahi aana chahiye.)
2. Signature image OPTIONAL hai. Image na ho to signature ke liye khali jagah
   aur line aati hai — print karke adhikari haath se sign kar sakte hain.
   Image lagani ho to saaf image (white ya transparent background par, PNG)
   in naamo se repo me upload karo:
       sign-registrar.png   sign-dean.png   sign-provost.png   sign-controller.png
   Seal ke liye:  seal.png
   Ye SIRF us adhikari ki likhit permission se lagana. Mobile photo ya
   screenshot se kati hui image dhundhli aur kam professional dikhti hai —
   behtar hai ki wo kaagaz par sign karke flat scan de.
3. Print karte waqt signature ke liye khali jagah aur seal ke liye khali jagah chhodi jati hai
   (placeholder dabbe sirf screen par dikhte hain, print me nahi). Seal / signature ki image na ho
   to print ke baad haath se sign aur mohar lagayi ja sakti hai.

SECURITY — ZAROOR PADHO
-----------------------
Ye bina server ka system hai, isliye:
 - data-XX.json files PUBLIC hain. Jo bhi site ka address jaanta hai wo in
   files ko khol kar students ka data (naam, marks, fees, photo, password hash)
   dekh sakta hai. Kamzor password ka hash tod bhi sakte hain.
 - Admin ka password config.js me likha hai, jo public hai.
 - Login ki jaanch browser me hoti hai, server par nahi.
Isliye abhi sirf TEST / DUMMY data daalo. Asli student data (marks, fees,
personal details) ke liye proper server + database + secure login chahiye.
Chaho to wo agla step bana sakte hain.
