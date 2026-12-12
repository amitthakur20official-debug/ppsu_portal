/* P P Savani University portal — shared data layer (Google Firebase / Firestore)

   HOW THE DATA IS STORED
   - All data lives in the Google Firebase (Firestore) cloud database.
   - Whatever the admin saves, deletes or adds is visible immediately to every student
     on any device or browser — no zip files or GitHub uploads are needed.
   - 'students' collection  -> one document per student (id derived from the enrollment number)
   - 'meta' collection      -> notices
   The Firebase config comes from window.PPSU_FIREBASE_CONFIG (set in config.js). */

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getFirestore, doc, getDoc, setDoc, deleteDoc,
  collection, getDocs, writeBatch, runTransaction
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const fbApp = initializeApp(window.PPSU_FIREBASE_CONFIG);
const dbFS = getFirestore(fbApp);
const fbAuth = getAuth(fbApp);

/* Admin login uses real Firebase Authentication (no password is stored in any public file).
   The admin username is converted into a synthetic email because Firebase Auth requires
   an email/password pair. Nothing changes for students. */
const ADMIN_EMAIL_DOMAIN = 'ppsu-admin.local';
const adminEmailOf = u => String(u).trim().toLowerCase() + '@' + ADMIN_EMAIL_DOMAIN;

(function () {
  const SKEY = 'ppsu_session';
  const key = id => String(id).trim().toUpperCase().replace(/[\/\s]/g, '_');

  async function hash(s) {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h) + s.charCodeAt(i);
    return 'x' + (h >>> 0).toString(16);
  }

  const getSession = () => { try { return JSON.parse(sessionStorage.getItem(SKEY)); } catch (e) { return null; } };

  const studentsCol = () => collection(dbFS, 'students');
  const studentDoc = k => doc(dbFS, 'students', k);
  const noticesDoc = () => doc(dbFS, 'meta', 'notices');

  async function getNoticesList() {
    const snap = await getDoc(noticesDoc());
    return (snap.exists() && snap.data().list) || [];
  }

  const DB = {
    key, hash,

    /* ---- students side (read straight from Firestore, for both admin and student) ---- */
    async getStudent(id) {
      const k = key(id);
      const snap = await getDoc(studentDoc(k));
      return snap.exists() ? snap.data() : null;
    },
    async listNotices() {
      const list = await getNoticesList();
      return list.slice().sort((a, b) => b.ts - a.ts);
    },

    /* ---- admin side ---- */
    async adminInit(progress) { progress && progress(1, 1); return; }, // nothing to preload — Firestore is always live
    async listStudents() {
      const snap = await getDocs(studentsCol());
      return snap.docs.map(d => d.data());
    },
    async saveStudent(s) {
      s.id = key(s.enrollment);
      await setDoc(studentDoc(s.id), s);
      return s;
    },
    async saveMany(list) {
      list.forEach(s => { s.id = key(s.enrollment); });
      for (let i = 0; i < list.length; i += 400) {
        const chunk = list.slice(i, i + 400);
        const batch = writeBatch(dbFS);
        chunk.forEach(s => batch.set(studentDoc(s.id), s));
        await batch.commit();
      }
    },
    async deleteStudent(id) { await deleteDoc(studentDoc(key(id))); },
    async addNotice(title) {
      const n = { id: String(Date.now()), title, ts: Date.now() };
      const list = await getNoticesList(); list.push(n);
      await setDoc(noticesDoc(), { list });
    },
    async deleteNotice(id) {
      const list = (await getNoticesList()).filter(n => n.id !== id);
      await setDoc(noticesDoc(), { list });
    },

    /* data is live immediately — these exist only to stay compatible with the older UI */
    async pendingCount() { return 0; },
    async clearPending() {},
    async resetDraft() {},

    /* backup: exports the full data as a JSON file (inside a zip) */
    async exportFiles() {
      const students = await DB.listStudents();
      const notices = await getNoticesList();
      const byId = {}; students.forEach(s => { byId[s.id] = s; });
      return [{ name: 'backup.json', text: JSON.stringify({ students: byId, notices }, null, 2) }];
    },

    /* store-only ZIP (no library needed) */
    makeZip(files) {
      const enc = new TextEncoder(), parts = [], central = []; let offset = 0;
      const T = []; for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; T[i] = c >>> 0; }
      const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
      const date = ((2026 - 1980) << 9) | (1 << 5) | 1;
      files.forEach(f => {
        const name = enc.encode(f.name), data = enc.encode(f.text), c = crc(data);
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
        lh.setUint16(10, 0, true); lh.setUint16(12, date, true); lh.setUint32(14, c, true); lh.setUint32(18, data.length, true);
        lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
        parts.push(lh.buffer, name, data);
        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
        ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, date, true); ch.setUint32(16, c, true);
        ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
        ch.setUint32(42, offset, true);
        central.push(ch.buffer, name);
        offset += 30 + name.length + data.length;
      });
      const cdSize = central.reduce((a, b) => a + b.byteLength, 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
      end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
    }
  };

  /* ---------- marks / grade calculation (10-point scale) ---------- */
  const GRADES = [[90, 'O', 10], [80, 'A+', 9], [70, 'A', 8], [60, 'B+', 7], [50, 'B', 6], [45, 'C', 5], [40, 'P', 4], [0, 'F', 0]];
  function gradeOf(pct) { for (const g of GRADES) if (pct >= g[0]) return { grade: g[1], gp: g[2] }; return { grade: 'F', gp: 0 }; }
  function calcSem(subjects) {
    let cr = 0, pts = 0, fails = 0;
    const rows = (subjects || []).map(s => {
      const int = +s.internal || 0, ext = +s.external || 0, mi = +s.maxInt || 0, me = +s.maxExt || 0;
      const total = int + ext, max = mi + me, pct = max ? total / max * 100 : 0;
      const g = gradeOf(pct), pass = pct >= 40, c = +s.credits || 0;
      cr += c; pts += c * g.gp; if (!pass) fails++;
      return { code: s.code || '', name: s.name || '', credits: c, int, ext, mi, me, total, max, grade: g.grade, gp: g.gp, pass };
    });
    return { rows, credits: cr, sgpa: cr ? pts / cr : 0, fails, result: fails ? 'FAIL' : 'PASS',
             total: rows.reduce((x, r) => x + r.total, 0), max: rows.reduce((x, r) => x + r.max, 0) };
  }
  function calcAll(results) {
    let cr = 0, pts = 0; const sems = {};
    Object.keys(results || {}).map(Number).sort((a, b) => a - b).forEach(n => {
      const r = calcSem(results[n]); sems[n] = r; cr += r.credits; pts += r.sgpa * r.credits;
    });
    return { sems, cgpa: cr ? pts / cr : 0, credits: cr };
  }
  DB.calcSem = calcSem; DB.calcAll = calcAll;

  /* ---------- documents ---------- */
  DB.DOCS = {
    provisional: { label: 'Provisional Certificate', code: 'PC' },
    degree:      { label: 'Degree Certificate', code: 'DC' },
    migration:   { label: 'Migration Certificate', code: 'MC' },
    tc:          { label: 'Transfer / Leaving Certificate', code: 'TC' },
    character:   { label: 'Character Certificate', code: 'CC' }
  };

  /* Next unique Degree Certificate number: "0000" + 2 RANDOM digits (e.g. 000056, 000025, 000083).
     Already used numbers are kept in meta/certCounter (field "used"). Inside a Firestore
     transaction a random unused value from 01-99 is picked, so no two students get the same
     number. Only 99 numbers exist in this format; after that an error is thrown. */
  DB.nextCertNo = async (type = 'degree') => {
    const field = type === 'degree' ? 'used' : 'used_' + type; // separate 01-99 series for each certificate
    const ref = doc(dbFS, 'meta', 'certCounter');
    return runTransaction(dbFS, async tx => {
      const snap = await tx.get(ref);
      const used = (snap.exists() && snap.data()[field]) || [];
      const free = [];
      for (let i = 1; i <= 99; i++) { const v = String(i).padStart(2, '0'); if (!used.includes(v)) free.push(v); }
      if (!free.length) throw new Error('All 99 numbers (0000 + 2 digits) for this certificate are used. Ask the developer to extend the number format.');
      const pick = free[Math.floor(Math.random() * free.length)];
      tx.set(ref, { [field]: used.concat(pick) }, { merge: true });
      return '0000' + pick;
    });
  };

  DB.setSession = s => sessionStorage.setItem(SKEY, JSON.stringify(s));
  DB.getSession = getSession;

  /* real Firebase sign-in — the password is checked only inside Google Firebase,
     never in a client file. Throws an error on a wrong username/password. */
  DB.adminLogin = (username, password) => signInWithEmailAndPassword(fbAuth, adminEmailOf(username), password);

  DB.logout = () => { signOut(fbAuth).catch(() => {}); sessionStorage.removeItem(SKEY); location.href = 'index.html'; };


  /* ---------- signature block (marksheet / certificates) ---------- */
  window.signBlock = function (layoutKey, opts) {
    opts = opts || {};
    const S = window.PPSU_SIGNATORIES || {}, L = ((window.PPSU_SIGN_LAYOUT || {})[layoutKey] || ['registrar']).slice(0, 3);
    const uni = (window.PPSU_UNI || {}).name || '';
    const e = window.esc;
    const cols = L.map(k => {
      const s = S[k] || {};
      return `<div class="sg"><div class="sgimg"><img src="sign-${k}.png" alt="" onerror="this.remove()"></div><div class="sgline"></div>
        <div class="sgname">${e(s.name || '')}</div><div class="sgtitle">${e(s.title || k)}</div><div class="sguni">${e(uni)}</div></div>`;
    }).join('');
    return `<div class="signrow">
      ${opts.noQr ? '' : '<div class="sgqr"><div id="qr" class="qrbox"></div><div class="sgcap">Scan to verify</div></div>'}
      <div class="sgseal"><img src="seal.png" alt="" onerror="this.outerHTML='<div class=\\'sealph\\'>UNIVERSITY<br>SEAL</div>'"><div class="sgcap">University Seal</div></div>
      <div class="sgs">${cols}</div></div>`;
  };

  /* ---------- premium document header + ornaments ---------- */
  const CORNER = '<svg viewBox="0 0 90 90" fill="none" stroke="currentColor"><path d="M4 86V24Q4 4 24 4H86" stroke-width="2.2"/><path d="M13 86V30Q13 13 30 13H86" stroke-width="1"/><circle cx="25" cy="25" r="6" stroke-width="1.6"/><circle cx="25" cy="25" r="2" fill="currentColor"/><path d="M31 25H62M25 31V62" stroke-width="1"/><path d="M62 25q6 0 6-6M25 62q0 6-6 6" stroke-width="1"/></svg>';
  window.docCorners = `<div class="cn tl">${CORNER}</div><div class="cn tr">${CORNER}</div><div class="cn bl">${CORNER}</div><div class="cn br">${CORNER}</div>`;
  window.roman = n => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n] || String(n);
  window.docHead = function (title, sub) {
    const U = window.PPSU_UNI || {}, e = window.esc;
    return `<img class="wm" src="logo-emblem.png" alt="">
      <div class="dh"><div class="medal"><img src="logo-emblem.png" alt=""></div>
        <div class="duni">${e(U.name)}</div><div class="daddr">${e(U.address)}</div>
        <div class="orn"><i></i><b></b><i></i></div>
        <div class="dtitle">${title}</div>${sub ? `<div class="dsub">${sub}</div>` : ''}</div>`;
  };

  window.PPSU = DB;
  window.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.inr = n => '₹' + Number(n || 0).toLocaleString('en-IN');
})();
