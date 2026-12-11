P P SAVANI UNIVERSITY — STUDENT PORTAL
======================================

FILES
-----
index.html        Login (Staff/Admin and Student)
student.html      Student dashboard (always opens in desktop layout, also on phones)
admin.html        Admin panel
marksheet.html    Statement of Marks (A4 portrait, one page per semester)
certificate.html  Certificates (see "Document designs" below)
verify.html       Public verification page (opened by scanning the QR code on a document)
docs.js           Shared helpers for the document pages
app.js            Data layer (Google Firebase)
config.js         Firebase config, admin username, university details, signatories
style.css         Styles
logo-*.png/jpg, campus.jpg, app-badges.jpg   Images
seal.png, sign-*.png                         Optional: seal and signature images

HOW IT WORKS
------------
All data is stored in Google Firebase (Firestore). Whatever the admin adds, edits or deletes is
visible immediately to every student on any device. No zip files or GitHub uploads are needed
for data changes — only for changing the website files themselves.

DOCUMENT DESIGNS (real A4 sizes)
--------------------------------
- Statement of Marks ..... A4 portrait, rope-style blue border on a peach page, one page per semester
  (header: logo box, university name, faculty, optional establishment line; SR.No, title, exam session,
  round emblem; Program Code & Name, student details with QR; marks table; Result / SGPA / CGPA;
  Issue Date, Checked By, seal and the Controller of Examinations' signature — no Registrar on the marksheet)
- Degree Certificate ..... A4 landscape, ornamental frame, script name
- Provisional / Migration / Transfer-Leaving Certificate ... A4 portrait, formal form-style layout
- Bonafide / Character Certificate ... A4 portrait, university letterhead letter
On small screens each sheet is scaled down to fit; printing always uses the real A4 size.

WHO CAN DO WHAT
---------------
Students:  can see ONLY their own marksheets (Statement of Marks), view only. There is no print or download
           option, and printing from the browser is blocked. Certificates are not available to students.
Admin:     "Documents" button in the student list -> View and "Download PDF" for every marksheet and every
           certificate of any student (the browser print dialog opens; choose "Save as PDF").
Note: a browser cannot stop a screenshot. View-only protects against casual printing / saving only.

QR VERIFICATION
---------------
Every document carries a QR code. Scanning it opens verify.html, which checks the record in the
database and shows a green "VERIFIED" page with the student's details, or a red "NOT VERIFIED" page
if no matching record exists.

MARKSHEET HEADER SETTINGS (config.js)
-------------------------------------
PPSU_UNI.estLine  optional line under the faculty name, e.g. "(Private University established under ... Act)"
PPSU_UNI.short    short name shown in brackets under the Controller's title, e.g. (PPSU)
The "Programme code" (e.g. BT01) is entered per student in the admin form (or the programCode CSV column).

SEAL AND SIGNATURES
-------------------
Optional image files in the same folder as the pages: seal.png, sign-registrar.png, sign-dean.png,
sign-provost.png, sign-controller.png, sign-checked.png. They are shown automatically at a fixed professional size.
If a file is missing, an empty space and a line are shown (the document can be signed by hand after
printing). Use a signature or seal image only with the written permission of the signing authority.
The marksheet also has an optional "Checked By" signature slot: sign-checked.png (same rules: use only with the signer's written permission).
Names and titles are set in config.js (PPSU_SIGNATORIES) and the layout per document in PPSU_SIGN_LAYOUT.

ADMIN LOGIN
-----------
The admin password is NOT stored in any file. In Firebase Console -> Authentication -> Users create
a user with the email  <username>@ppsu-admin.local  (the username is PPSU_ADMIN.user in config.js)
and use that password to sign in with the "Staff (Admin)" option.

FIRESTORE SECURITY RULES (recommended)
--------------------------------------
Students are read one at a time (get); only the admin reads the full list. Use these rules so that
nobody can download the whole student list through the Firestore API:

  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /students/{id} {
        allow get: if true;
        allow list, write: if request.auth != null;
      }
      match /meta/{id} {
        allow read: if true;
        allow write: if request.auth != null;
      }
    }
  }

Even with these rules, anyone who knows a student's enrollment number can read that one record.
Use only test / dummy data until a proper secure login for students is added.

MARKS, GRADES AND RESULT
------------------------
Grades: 90+ O, 80+ A+, 70+ A, 60+ B+, 50+ B, 45+ C, 40+ P, below 40 F (fail).
Result text on the marksheet: SGPA 7.5+ First Class with Distinction, 6.0+ First Class,
5.0+ Second Class, otherwise Pass Class; any failed subject shows FAIL with the backlog count.
Change these rules in app.js (grades) and docs.js (divisionOf).

BULK IMPORT (admin panel)
-------------------------
Download the Students and Marks templates, fill them in Excel and save as CSV (UTF-8), then upload
them: Students first, then Marks. New students with a blank password get a generated one and a
credentials.csv is downloaded.

MARKSHEET LAYOUT NOTES
----------------------
- The table is closed by a bold black line under the Total row, followed by the Result / SGPA / CGPA row.
- The page is always one A4 sheet. With fewer subjects the table rows become taller and the footer box stays
  compact; with many subjects (12+) the rows tighten automatically.
- Signatures and the seal are blended into the paper colour (the white background of an image disappears),
  so they look printed on the page rather than pasted.

MARKSHEET NUMBER FORMAT
-----------------------
Table columns: Course Code | Course Name | Credit Point | Marks Obtained (Continuous Assessment, End-Semester
Assessment, Total — the maximum marks are shown in the headings, e.g. M.M:30 / M.M:70 / M.M:100) | Grade.
If subjects have different maximum marks, each cell shows obtained/maximum instead.
Below the table: Credit Registered/Earned | Grade Points | SGPA, then Result and CGPA (As on Date).

SIGNATURE / SEAL IMAGE FILES (auto-trim)
----------------------------------------
Signature and seal images are automatically cropped to the visible ink, so a scan with a big blank margin is
still shown at the right size. The white background is blended into the paper. The images must be served from
the same website (not opened from a local file). File names: sign-controller.png, sign-checked.png ("Checked By"),
sign-registrar.png, sign-dean.png, sign-provost.png, seal.png. Add them only with the signer's written permission.

CUSTOM PDF CERTIFICATE TEMPLATES
--------------------------------
The certificate page now fills the supplied PDF artwork from templates/:
Bonafide_Certificate.pdf, Character_Certificate.pdf, Provisional_Certificate.pdf,
Transfer_Certificate.pdf, Migration_Certificate.pdf and Degree_Certificate.pdf.
Keep these exact filenames in the templates folder. The browser uses PDF-Lib and QRCode.js
(from their public CDNs) to write student data and a verification QR into the selected PDF.
Certificate PDF downloads are generated directly; marksheet generation is unchanged.
Field positions are configured in template-cert.js and can be fine-tuned there if a source
PDF is replaced with artwork having different dimensions or line positions.

CERTIFICATE FIELD POSITIONS (updated)
-------------------------------------
template-cert.js now contains a LAYOUT table measured from the real PDFs in templates/ (positions are
fractions of the page, origin top-left). Text is written ON the blank lines of the artwork; only the printed
sample number, the photo and the QR placeholders are covered. Notes:
- Degree Certificate: student name, enrolment no., programme, CGPA, year of passing and the issue date
  (day / month / year) are filled. The artwork already prints "First Class with Distinction"; it is replaced
  only when the Division field of the student is something else.
- The artwork prints "Bachelor of Technology". For any other degree (Degree name field, or derived from the
  Programme) that wording is covered and replaced automatically.
- Bonafide: the table, programme, year of study, academic year, duration and a verification QR are filled.
- Only basic Latin letters are printed (accents are removed, other scripts show as '?').

UPDATE: photo / QR / lettering
------------------------------
- The PDFs in templates/ were cleaned of their sample number, photo silhouette and QR icon (originals are kept in
  templates/_original/). The student photo and the QR code are now placed directly in the empty frame/brackets;
  no cover patches are drawn any more.
- Extra PDFs such as Degree_Certificate__h.pdf / __d.pdf / __hd.pdf, Provisional_Certificate__h.pdf etc. are the same
  artwork without the printed degree name (h) or division (d). template-cert.js picks them automatically when a
  student's degree is not B.Tech or the division is not "First Class with Distinction".
- Text now uses serif italic (Times) to match the artwork; bonafide uses regular Times.
- "Diploma in Electrical Engineering" is no longer printed twice (degree "Diploma" + subject).
