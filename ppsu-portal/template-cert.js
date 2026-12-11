/* Generates certificates by filling the university-supplied PDF artwork (templates/*.pdf).

   All positions are FRACTIONS of the page (0..1) with the origin at the TOP-LEFT, measured from the
   real PDFs in templates/. If you replace a template PDF, only the numbers in LAYOUT below
   need to be adjusted:
     x / cx  = left edge / centre of the text      base = baseline (the line the letters sit on)
     w       = maximum text width (the text shrinks automatically to fit)
   The blank lines of the artwork are NOT erased; text is written on top of them. Only the printed
   sample numbers, photo and QR placeholders are covered with the paper colour. */
(() => {
  const FILES = {
    bonafide: 'Bonafide_Certificate.pdf', character: 'Character_Certificate.pdf',
    provisional: 'Provisional_Certificate.pdf', tc: 'Transfer_Certificate.pdf',
    migration: 'Migration_Certificate.pdf', degree: 'Degree_Certificate.pdf'
  };
  const DEGREES = {
    'B.Tech': 'Bachelor of Technology', 'M.Tech': 'Master of Technology', 'Diploma': 'Diploma',
    'BCA': 'Bachelor of Computer Applications', 'MCA': 'Master of Computer Applications',
    'BBA': 'Bachelor of Business Administration', 'MBA': 'Master of Business Administration',
    'B.Sc': 'Bachelor of Science', 'M.Sc': 'Master of Science', 'B.Com': 'Bachelor of Commerce', 'B.Pharm': 'Bachelor of Pharmacy'
  };
  const YEARS = { 'B.Tech': 4, 'M.Tech': 2, 'Diploma': 3, 'BCA': 3, 'MCA': 2, 'BBA': 3, 'MBA': 2, 'B.Sc': 3, 'M.Sc': 2, 'B.Com': 3, 'B.Pharm': 4 };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  /* ---------- text / date helpers ---------- */
  const clean = v => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim();
  /* Helvetica can only print basic Latin letters: accents are removed, other characters become '?' */
  const safe = v => clean(v).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?');
  const parts = v => {
    if (!v) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    const t = new Date(v); return isNaN(t) ? null : { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
  };
  const ordinal = n => { const j = n % 10, k = n % 100; return n + (j === 1 && k !== 11 ? 'st' : j === 2 && k !== 12 ? 'nd' : j === 3 && k !== 13 ? 'rd' : 'th'); };
  const dmy = v => { const p = parts(v); return p ? String(p.d).padStart(2, '0') + '/' + String(p.m).padStart(2, '0') + '/' + p.y : ''; };
  const longDate = v => { const p = parts(v); return p ? p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y : ''; };
  /* "2021-2025" -> ['2021','2025'], "2024-25" -> ['2024','2025'], "2025" -> ['2025',''] */
  const yearPair = (ay, fallbackEnd) => {
    const m = /(\d{4})\s*[-–/to ]+\s*(\d{2,4})/.exec(String(ay || ''));
    if (m) return [m[1], m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]];
    const one = /(\d{4})/.exec(String(ay || ''));
    return [one ? one[1] : '', fallbackEnd || ''];
  };

  const asBytes = async data => new Uint8Array(await (await fetch(data)).arrayBuffer());
  const qrData = text => new Promise(resolve => {
    if (!window.QRCode) { resolve(null); return; }
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:-9999px'; document.body.appendChild(host);
    try { new QRCode(host, { text, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M }); } catch (e) { host.remove(); resolve(null); return; }
    setTimeout(() => {
      const c = host.querySelector('canvas'), i = host.querySelector('img');
      const out = c ? c.toDataURL('image/png') : (i && i.src && i.src.startsWith('data:') ? i.src : null);
      host.remove(); resolve(out);
    }, 120);
  });

  /* ---------- drawing helpers (C = context of the page being filled) ---------- */
  const INK = () => PDFLib.rgb(0.07, 0.07, 0.10);
  const cover = (C, x, y, w, h) => C.page.drawRectangle({ x: C.W * x, y: C.H * (1 - y - h), width: C.W * w, height: C.H * h, color: C.bg });
  const put = (C, value, x, base, size, o = {}) => {
    const v = safe(value); if (!v) return;
    const font = o.bold ? C.bold : C.font, maxW = C.W * (o.w || 0.5);
    let sz = size; while (sz > 6 && font.widthOfTextAtSize(v, sz) > maxW) sz -= 0.5;
    const tw = font.widthOfTextAtSize(v, sz);
    let px = C.W * x; if (o.align === 'center') px -= tw / 2; else if (o.align === 'right') px -= tw;
    C.page.drawText(v, { x: px, y: C.H * (1 - base), size: sz, font, color: INK() });
  };
  const putPhoto = async (C, s, b) => {
    if (!s.photo) return;                       // no photo saved: the artwork's grey placeholder stays
    try {
      const bytes = await asBytes(s.photo);
      const img = s.photo.startsWith('data:image/png') ? await C.pdf.embedPng(bytes) : await C.pdf.embedJpg(bytes);
      cover(C, b.x, b.y, b.w, b.h);
      const bw = C.W * b.w, bh = C.H * b.h, k = Math.min(bw / img.width, bh / img.height), iw = img.width * k, ih = img.height * k;
      C.page.drawImage(img, { x: C.W * b.x + (bw - iw) / 2, y: C.H * (1 - b.y - b.h) + (bh - ih) / 2, width: iw, height: ih });
    } catch (err) { console.warn('Student photo could not be embedded', err); }
  };
  const putQR = async (C, url, b) => {
    const d = await qrData(url); if (!d) return;   // QR library missing: the artwork's placeholder stays
    try {
      const img = await C.pdf.embedPng(await asBytes(d));
      if (b.cover) cover(C, b.cover.x, b.cover.y, b.cover.w, b.cover.h);
      C.page.drawImage(img, { x: C.W * b.cx - b.size / 2, y: C.H * (1 - b.cy) - b.size / 2, width: b.size, height: b.size });
    } catch (err) { console.warn('QR code could not be embedded', err); }
  };

  /* ---------- measured layout of every template ---------- */
  const LAND = [0.992, 0.988, 0.972], PORT = [0.988, 0.965, 0.91], DEG = [0.972, 0.952, 0.896], WHITE = [1, 1, 1];
  const LANDSCAPE_BOXES = {
    no:    { printedX: .83, cy: .066, ch: .042, right: .945, base: .099, size: 16, w: .23 },
    photo: { x: .116, y: .722, w: .103, h: .13 },
    qr:    { cover: { x: .463, y: .732, w: .074, h: .09 }, cx: .5, cy: .777, size: 80 }
  };
  const PORTRAIT_NO = { printedX: .845, cy: .05, ch: .03, right: .936, base: .0715, size: 15, w: .2 };
  const LAYOUT = {
    character: { bg: LAND, ...LANDSCAPE_BOXES,
      name: { x: .375, base: .335, w: .53, size: 24 }, enr: { x: .23, base: .379, w: .23, size: 21 }, father: { x: .587, base: .379, w: .32, size: 21 },
      course: { x: .412, base: .471, w: .49, size: 21 }, from: { cx: .408, base: .522, w: .19, size: 21 }, to: { cx: .645, base: .522, w: .2, size: 21 },
      deg: { cover: { x: .09, y: .445, w: .315, h: .045 }, x: .092, base: .474, w: .31, size: 19 } },
    provisional: { bg: LAND, ...LANDSCAPE_BOXES,
      name: { x: .375, base: .334, w: .53, size: 24 }, enr: { x: .23, base: .378, w: .23, size: 21 }, father: { x: .587, base: .378, w: .32, size: 21 },
      course: { x: .295, base: .532, w: .43, size: 21 }, from: { cx: .697, base: .580, w: .105, size: 19 }, to: { cx: .843, base: .580, w: .11, size: 19 },
      head: { cover: { x: .31, y: .448, w: .39, h: .052 }, cx: .503, base: .487, size: 26 } },
    tc: { bg: LAND, ...LANDSCAPE_BOXES,
      name: { x: .375, base: .317, w: .53, size: 24 }, enr: { x: .23, base: .355, w: .24, size: 21 }, father: { x: .598, base: .355, w: .31, size: 21 },
      course: { x: .424, base: .429, w: .49, size: 21 }, from: { cx: .404, base: .468, w: .19, size: 21 }, to: { cx: .624, base: .468, w: .16, size: 21 },
      left: { x: .53, base: .505, w: .37, size: 21 }, conduct: { x: .495, base: .580, w: .39, size: 21 },
      deg: { cover: { x: .088, y: .408, w: .322, h: .033 }, x: .09, base: .429, w: .318, size: 19 } },
    migration: { bg: PORT, no: PORTRAIT_NO,
      photo: { x: .162, y: .712, w: .166, h: .097 }, qr: { cover: { x: .445, y: .731, w: .125, h: .074 }, cx: .507, cy: .768, size: 96 },
      name: { x: .475, base: .271, w: .43, size: 23 }, enr: { x: .293, base: .306, w: .205, size: 19 }, father: { x: .66, base: .306, w: .24, size: 19 },
      course: { x: .285, base: .513, w: .47, size: 22 }, ay: { cx: .63, base: .549, w: .21, size: 22 },
      head: { cover: { x: .26, y: .443, w: .49, h: .044 }, cx: .505, base: .472, size: 24 } },
    degree: { bg: DEG, no: PORTRAIT_NO,
      photo: { x: .162, y: .75, w: .168, h: .097 }, qr: { cover: { x: .447, y: .768, w: .124, h: .076 }, cx: .509, cy: .806, size: 96 },
      name: { cx: .5, base: .332, w: .7, size: 32 }, enr: { cx: .59, base: .362, w: .19, size: 22 }, course: { cx: .5, base: .52, w: .7, size: 24 },
      cgpa: { cx: .746, base: .554, w: .12, size: 23 }, year: { cx: .729, base: .584, w: .17, size: 23 },
      day: { cx: .564, base: .686, w: .045, size: 21 }, month: { cx: .689, base: .686, w: .12, size: 21 }, yr: { cx: .816, base: .686, w: .08, size: 21 },
      div: { cover: { x: .285, y: .568, w: .318, h: .026 }, cx: .444, base: .585, size: 19 },
      head: { cover: { x: .30, y: .418, w: .425, h: .044 }, cx: .512, base: .45, size: 26 } },
    bonafide: { bg: WHITE,
      ref: { x: .158, base: .127, w: .24, size: 14 }, certNo: { x: .306, base: .1435, w: .255, size: 14 }, date: { x: .803, base: .127, w: .155, size: 14 },
      name: { x: .382, base: .277, w: .355, size: 15 }, prog: { x: .07, base: .315, w: .275, size: 15 }, yr: { cx: .692, base: .315, w: .055, size: 15 },
      ay: { cx: .202, base: .331, w: .16, size: 15 }, dur: { cx: .696, base: .331, w: .12, size: 15 },
      rows: { x: .452, w: .485, size: 16, bases: [.4185, .4495, .4805, .5115] },
      qr: { cx: .86, cy: .735, size: 80 } }
  };

  window.generateTemplateCertificate = async ({ student: s, type, docNo, issueDate, verifyUrl }) => {
    if (!window.PDFLib) throw new Error('PDF generation library did not load. Check internet connection.');
    const file = FILES[type]; if (!file) throw new Error('No PDF template configured for ' + type);
    const source = await fetch('templates/' + file); if (!source.ok) throw new Error('Could not load templates/' + file);
    const pdf = await PDFLib.PDFDocument.load(await source.arrayBuffer());
    const page = pdf.getPages()[0];
    const L = LAYOUT[type];
    const C = {
      pdf, page, W: page.getWidth(), H: page.getHeight(), bg: PDFLib.rgb(...L.bg),
      font: await pdf.embedFont(PDFLib.StandardFonts.Helvetica), bold: await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold)
    };

    const program = s.program || '';
    const degree = clean(s.degreeName) || DEGREES[program] || 'Bachelor of Technology';
    const isBTech = /bachelor of technology|^b\.?\s?tech/i.test(degree);   // wording already printed on the artwork
    const course = clean(s.course), ay = clean(s.academicYear);
    const endYear = clean(s.passYear);
    const [yFrom, yTo] = yearPair(ay, endYear);
    const sem = +s.semester || 0, studyYear = sem ? ordinal(Math.ceil(sem / 2)) : '';
    const duration = clean(s.duration) || (YEARS[program] ? YEARS[program] + ' Years' : '');
    const cgpa = (s.cgpa != null && s.cgpa !== '' ? Number(s.cgpa) : 0).toFixed(2);
    const at = (f, v, o = {}) => put(C, v, f.cx != null ? f.cx : f.x, f.base, f.size, { w: f.w, align: f.cx != null ? 'center' : 'left', ...o });

    /* printed sample number (top right) is replaced by this document's number */
    if (L.no) {
      const n = L.no, v = safe(docNo); let sz = n.size;
      while (sz > 6 && C.bold.widthOfTextAtSize(v, sz) > C.W * n.w) sz -= 0.5;
      const tw = C.bold.widthOfTextAtSize(v, sz) / C.W, x0 = Math.min(n.printedX, n.right - tw - 0.01);
      cover(C, x0, n.cy, n.right + 0.012 - x0, n.ch);
      put(C, docNo, n.right, n.base, sz, { bold: true, align: 'right', w: n.w });
    }

    if (type === 'character' || type === 'provisional' || type === 'tc') {
      at(L.name, s.name); at(L.enr, s.enrollment); at(L.father, s.fatherName); at(L.course, course);
      at(L.from, yFrom); at(L.to, yTo);
      if (type === 'tc') { at(L.left, longDate(issueDate)); at(L.conduct, s.conduct || 'Satisfactory'); }
      /* the artwork prints "Bachelor of Technology" — replace it only for other degrees */
      if (!isBTech && L.deg) { cover(C, L.deg.cover.x, L.deg.cover.y, L.deg.cover.w, L.deg.cover.h); at(L.deg, degree + ' in'); }
      if (!isBTech && L.head) { const h = L.head; cover(C, h.cover.x, h.cover.y, h.cover.w, h.cover.h); put(C, degree, h.cx, h.base, h.size, { bold: true, align: 'center', w: h.cover.w }); }
    } else if (type === 'migration') {
      at(L.name, s.name); at(L.enr, s.enrollment); at(L.father, s.fatherName); at(L.course, course); at(L.ay, ay || yFrom);
      if (!isBTech) { const h = L.head; cover(C, h.cover.x, h.cover.y, h.cover.w, h.cover.h); put(C, degree, h.cx, h.base, h.size, { bold: true, align: 'center', w: h.cover.w }); }
    } else if (type === 'degree') {
      at(L.name, s.name, { bold: true }); at(L.enr, s.enrollment); at(L.course, course, { bold: true });
      at(L.cgpa, cgpa); at(L.year, endYear || yTo || yFrom);
      const p = parts(issueDate);
      if (p) { at(L.day, ordinal(p.d)); at(L.month, MONTHS[p.m - 1]); at(L.yr, String(p.y)); }
      /* the artwork already prints "First Class with Distinction" — replace it for any other class */
      const div = clean(s.division);
      if (div && !/distinction/i.test(div)) { const d = L.div; cover(C, d.cover.x, d.cover.y, d.cover.w, d.cover.h); put(C, div, d.cx, d.base, d.size, { bold: true, align: 'center', w: d.cover.w }); }
      if (!isBTech) { const h = L.head; cover(C, h.cover.x, h.cover.y, h.cover.w, h.cover.h); put(C, degree, h.cx, h.base, h.size, { bold: true, align: 'center', w: h.cover.w }); }
    } else if (type === 'bonafide') {
      at(L.ref, docNo); at(L.certNo, docNo); at(L.date, longDate(issueDate));
      at(L.name, s.name, { bold: true }); at(L.prog, course); at(L.yr, studyYear); at(L.ay, ay || yFrom); at(L.dur, duration);
      const R = L.rows, rows = [degree + (course ? ' in ' + course : ''), ay || yFrom, (studyYear || '-') + ' Year / Semester ' + (sem || '-'), duration];
      rows.forEach((v, i) => put(C, v, R.x, R.bases[i], R.size, { w: R.w }));
    }

    /* photo + verification QR */
    if (L.photo) await putPhoto(C, s, L.photo);
    if (L.qr && L.qr.cover) await putQR(C, verifyUrl, L.qr);
    if (type === 'bonafide') {
      await putQR(C, verifyUrl, L.qr);
      put(C, 'Scan to verify', L.qr.cx, L.qr.cy + (L.qr.size / 2 + 12) / C.H, 8, { align: 'center', w: .2 });
    }

    const bytes = await pdf.save();
    return new Blob([bytes], { type: 'application/pdf' });
  };
})();
