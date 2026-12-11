/* Generates certificates by filling the university-supplied PDF artwork (templates/*.pdf).

   All positions are FRACTIONS of the page (0..1) with the origin at the TOP-LEFT, measured from the
   real PDFs in templates/. If you replace a template PDF, only the numbers in LAYOUT below need to change:
     x / cx = left edge / centre of the text     base = baseline (the line the letters sit on)
     w      = maximum text width (text shrinks automatically to fit)
   Text is written ON the blank lines of the artwork. The PDFs in templates/ were cleaned of their sample
   number, photo silhouette and QR icon, so nothing has to be covered up. Where a printed phrase has to change
   (degree name, division) a ready-made variant without that phrase is used:
     <Name>_Certificate__h.pdf (no degree name)   __d.pdf (no division)   __hd.pdf (both)
   The untouched originals are kept in templates/_original/. */
(() => {
  const BASE = { bonafide: 'Bonafide', character: 'Character', provisional: 'Provisional', tc: 'Transfer', migration: 'Migration', degree: 'Degree' };
  const tplFile = (type, flags) => BASE[type] + '_Certificate' + (flags ? '__' + flags : '') + '.pdf';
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
  /* The built-in PDF fonts only print basic Latin: accents are removed, other characters become '?' */
  const safe = v => clean(v).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, '?');
  const parts = v => {
    if (!v) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    const t = new Date(v); return isNaN(t) ? null : { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
  };
  const ordinal = n => { const j = n % 10, k = n % 100; return n + (j === 1 && k !== 11 ? 'st' : j === 2 && k !== 12 ? 'nd' : j === 3 && k !== 13 ? 'rd' : 'th'); };
  const longDate = v => { const p = parts(v); return p ? p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y : ''; };
  /* "2021-2025" -> ['2021','2025'], "2024-25" -> ['2024','2025'], "2025" -> ['2025',''] */
  const yearPair = (ay, fallbackEnd) => {
    const m = /(\d{4})\s*[-–/to ]+\s*(\d{2,4})/.exec(String(ay || ''));
    if (m) return [m[1], m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]];
    const one = /(\d{4})/.exec(String(ay || ''));
    return [one ? one[1] : '', fallbackEnd || ''];
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /* "Diploma in electrical engineering" under the degree "Diploma" -> "Electrical engineering" */
  const subjectOf = (course, degree) => {
    const c = clean(course).replace(new RegExp('^' + esc(degree) + '\\s*(in\\s+)?', 'i'), '');
    return c ? c.charAt(0).toUpperCase() + c.slice(1) : clean(course);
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
  const INK = () => PDFLib.rgb(0.08, 0.08, 0.12);
  const fontOf = (C, o) => o.num ? C.num : o.head ? C.head : o.bold ? C.bold : C.font;
  const put = (C, value, x, base, size, o = {}) => {
    const v = safe(value); if (!v) return;
    const font = fontOf(C, o), maxW = C.W * (o.w || 0.5);
    let sz = size; while (sz > 6 && font.widthOfTextAtSize(v, sz) > maxW) sz -= 0.5;
    const tw = font.widthOfTextAtSize(v, sz);
    let px = C.W * x; if (o.align === 'center') px -= tw / 2; else if (o.align === 'right') px -= tw;
    C.page.drawText(v, { x: px, y: C.H * (1 - base), size: sz, font, color: INK() });
  };
  const putPhoto = async (C, s, b) => {
    if (!s.photo) return;                       // no photo saved: the frame stays empty
    try {
      const bytes = await asBytes(s.photo);
      const img = s.photo.startsWith('data:image/png') ? await C.pdf.embedPng(bytes) : await C.pdf.embedJpg(bytes);
      const bw = C.W * b.w, bh = C.H * b.h, k = Math.min(bw / img.width, bh / img.height), iw = img.width * k, ih = img.height * k;
      C.page.drawImage(img, { x: C.W * b.x + (bw - iw) / 2, y: C.H * (1 - b.y - b.h) + (bh - ih) / 2, width: iw, height: ih });
    } catch (err) { console.warn('Student photo could not be embedded', err); }
  };
  const putQR = async (C, url, b) => {
    const d = await qrData(url); if (!d) return;   // QR library did not load: the brackets stay empty
    try {
      const img = await C.pdf.embedPng(await asBytes(d));
      C.page.drawImage(img, { x: C.W * b.cx - b.size / 2, y: C.H * (1 - b.cy) - b.size / 2, width: b.size, height: b.size });
    } catch (err) { console.warn('QR code could not be embedded', err); }
  };

  /* ---------- measured layout of every template ---------- */
  const LANDSCAPE = {
    no:    { right: .945, base: .099, size: 16, w: .23 },
    photo: { x: .116, y: .722, w: .103, h: .118 },
    qr:    { cx: .5, cy: .777, size: 80 }
  };
  const PORTRAIT_NO = { right: .936, base: .0715, size: 15, w: .2 };
  const LAYOUT = {
    character: { ...LANDSCAPE,
      name: { x: .375, base: .335, w: .53, size: 29 }, enr: { x: .23, base: .379, w: .23, size: 26 }, father: { x: .587, base: .379, w: .32, size: 26 },
      course: { x: .412, base: .471, w: .49, size: 26 }, from: { cx: .408, base: .522, w: .19, size: 26 }, to: { cx: .645, base: .522, w: .2, size: 26 },
      deg: { x: .092, base: .474, w: .31, size: 26 } },
    provisional: { ...LANDSCAPE,
      name: { x: .375, base: .334, w: .53, size: 29 }, enr: { x: .23, base: .378, w: .23, size: 26 }, father: { x: .587, base: .378, w: .32, size: 26 },
      course: { x: .295, base: .532, w: .43, size: 26 }, from: { cx: .697, base: .580, w: .105, size: 23 }, to: { cx: .843, base: .580, w: .11, size: 23 },
      head: { cx: .503, base: .487, size: 30, w: .39 } },
    tc: { ...LANDSCAPE,
      name: { x: .375, base: .317, w: .53, size: 29 }, enr: { x: .23, base: .355, w: .24, size: 26 }, father: { x: .598, base: .355, w: .31, size: 26 },
      course: { x: .424, base: .429, w: .49, size: 26 }, from: { cx: .404, base: .468, w: .19, size: 26 }, to: { cx: .624, base: .468, w: .16, size: 26 },
      left: { x: .53, base: .505, w: .37, size: 26 }, conduct: { x: .495, base: .580, w: .39, size: 26 },
      deg: { x: .09, base: .429, w: .318, size: 26 } },
    migration: { no: PORTRAIT_NO,
      photo: { x: .162, y: .714, w: .166, h: .094 }, qr: { cx: .507, cy: .768, size: 96 },
      name: { x: .475, base: .271, w: .43, size: 24 }, enr: { x: .293, base: .306, w: .205, size: 21 }, father: { x: .66, base: .306, w: .24, size: 21 },
      course: { x: .285, base: .513, w: .47, size: 23 }, ay: { cx: .63, base: .549, w: .21, size: 23 },
      head: { cx: .505, base: .472, size: 28, w: .49 } },
    degree: { no: PORTRAIT_NO,
      photo: { x: .162, y: .752, w: .168, h: .094 }, qr: { cx: .509, cy: .806, size: 96 },
      name: { cx: .5, base: .332, w: .7, size: 34 }, enr: { cx: .59, base: .362, w: .19, size: 23 }, course: { cx: .5, base: .52, w: .7, size: 26 },
      cgpa: { cx: .746, base: .554, w: .12, size: 24 }, year: { cx: .729, base: .584, w: .17, size: 24 },
      day: { cx: .564, base: .686, w: .045, size: 22 }, month: { cx: .689, base: .686, w: .12, size: 22 }, yr: { cx: .816, base: .686, w: .08, size: 22 },
      div: { cx: .444, base: .585, size: 22, w: .31 },
      head: { cx: .512, base: .45, size: 30, w: .42 } },
    bonafide: {
      ref: { x: .158, base: .127, w: .24, size: 15 }, certNo: { x: .306, base: .1435, w: .255, size: 15 }, date: { x: .803, base: .127, w: .155, size: 16 },
      name: { x: .382, base: .277, w: .355, size: 17 }, prog: { x: .07, base: .315, w: .275, size: 16 }, yr: { cx: .692, base: .315, w: .055, size: 16 },
      ay: { cx: .202, base: .331, w: .16, size: 16 }, dur: { cx: .696, base: .331, w: .12, size: 16 },
      rows: { x: .452, w: .485, size: 18, bases: [.4185, .4495, .4805, .5115] },
      qr: { cx: .86, cy: .735, size: 80 } }
  };

  window.generateTemplateCertificate = async ({ student: s, type, docNo, issueDate, verifyUrl }) => {
    if (!window.PDFLib) throw new Error('PDF generation library did not load. Check internet connection.');
    if (!BASE[type]) throw new Error('No PDF template configured for ' + type);
    const L = LAYOUT[type];

    const program = s.program || '';
    const degree = clean(s.degreeName) || DEGREES[program] || 'Bachelor of Technology';
    const isBTech = /bachelor of technology|^b\.?\s?tech/i.test(degree);   // wording already printed on the artwork
    const course = clean(s.course), subject = subjectOf(course, degree), ay = clean(s.academicYear);
    const endYear = clean(s.passYear);
    const [yFrom, yTo] = yearPair(ay, endYear);
    const sem = +s.semester || 0, studyYear = sem ? ordinal(Math.ceil(sem / 2)) : '';
    const duration = clean(s.duration) || (YEARS[program] ? YEARS[program] + ' Years' : '');
    const cgpa = (s.cgpa != null && s.cgpa !== '' ? Number(s.cgpa) : 0).toFixed(2);
    const div = clean(s.division);

    /* choose the template variant: the printed degree name / division is only removed when it has to change */
    const needHead = !isBTech && type !== 'bonafide';
    const needDiv = type === 'degree' && !!div && !/distinction/i.test(div);
    const file = tplFile(type, (needHead ? 'h' : '') + (needDiv ? 'd' : ''));

    const source = await fetch('templates/' + file); if (!source.ok) throw new Error('Could not load templates/' + file);
    const pdf = await PDFLib.PDFDocument.load(await source.arrayBuffer());
    const page = pdf.getPages()[0], F = PDFLib.StandardFonts, plain = type === 'bonafide';
    const C = {
      pdf, page, W: page.getWidth(), H: page.getHeight(),
      font: await pdf.embedFont(plain ? F.TimesRoman : F.TimesRomanItalic),
      bold: await pdf.embedFont(plain ? F.TimesRomanBold : F.TimesRomanBoldItalic),
      head: await pdf.embedFont(F.TimesRomanBold), num: await pdf.embedFont(F.HelveticaBold)
    };
    const at = (f, v, o = {}) => put(C, v, f.cx != null ? f.cx : f.x, f.base, f.size, { w: f.w, align: f.cx != null ? 'center' : 'left', ...o });
    const heading = (f, v) => put(C, v, f.cx, f.base, f.size, { head: true, align: 'center', w: f.w });

    /* document number (top right) */
    if (L.no) put(C, docNo, L.no.right, L.no.base, L.no.size, { num: true, align: 'right', w: L.no.w });

    if (type === 'character' || type === 'provisional' || type === 'tc') {
      at(L.name, s.name, { bold: true }); at(L.enr, s.enrollment); at(L.father, s.fatherName); at(L.course, subject);
      at(L.from, yFrom); at(L.to, yTo);
      if (type === 'tc') { at(L.left, longDate(issueDate)); at(L.conduct, s.conduct || 'Satisfactory'); }
      if (needHead && L.deg) at(L.deg, degree + ' in', { head: true });
      if (needHead && L.head) heading(L.head, degree);
    } else if (type === 'migration') {
      at(L.name, s.name, { bold: true }); at(L.enr, s.enrollment); at(L.father, s.fatherName); at(L.course, subject); at(L.ay, ay || yFrom);
      if (needHead) heading(L.head, degree);
    } else if (type === 'degree') {
      at(L.name, s.name, { bold: true }); at(L.enr, s.enrollment); at(L.course, subject, { bold: true });
      at(L.cgpa, cgpa); at(L.year, endYear || yTo || yFrom);
      const p = parts(issueDate);
      if (p) { at(L.day, ordinal(p.d)); at(L.month, MONTHS[p.m - 1]); at(L.yr, String(p.y)); }
      if (needDiv) heading(L.div, div);
      if (needHead) heading(L.head, degree);
    } else if (type === 'bonafide') {
      /* some courses already contain the degree ("Diploma in Electrical Engineering"): never print it twice */
      const hasDegree = new RegExp(esc(degree), 'i').test(course) || (program && new RegExp('^' + esc(program), 'i').test(course));
      const programName = hasDegree ? course : degree + (course ? ' in ' + course : '');
      at(L.ref, docNo, { num: true }); at(L.certNo, docNo, { num: true }); at(L.date, longDate(issueDate));
      at(L.name, s.name, { bold: true }); at(L.prog, hasDegree ? course : (program || degree) + (course ? ' in ' + course : ''));
      at(L.yr, studyYear); at(L.ay, ay || yFrom); at(L.dur, duration);
      const R = L.rows, rows = [programName, ay || yFrom, (studyYear || '-') + ' Year / Semester ' + (sem || '-'), duration];
      rows.forEach((v, i) => put(C, v, R.x, R.bases[i], R.size, { w: R.w }));
    }

    /* photo + verification QR */
    if (L.photo) await putPhoto(C, s, L.photo);
    await putQR(C, verifyUrl, L.qr);
    if (type === 'bonafide') put(C, 'Scan to verify', L.qr.cx, L.qr.cy + (L.qr.size / 2 + 12) / C.H, 8, { num: true, align: 'center', w: .2 });

    const bytes = await pdf.save();
    return new Blob([bytes], { type: 'application/pdf' });
  };
})();
