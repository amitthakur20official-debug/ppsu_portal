/* P P Savani University portal — shared data layer (no Firebase, no server)

   DATA KAISE RAKHA JATA HAI
   - Students 64 chhoti files me baante jaate hain: data-00.json ... data-63.json
     (student ki file enrollment number se tay hoti hai). Login par sirf wahi ek
     chhoti file load hoti hai — isliye hazaaron students par bhi tez chalta hai.
   - Notices: notices.json
   - Admin apna kaam browser ke database (IndexedDB) me draft ki tarah karta hai,
     phir "badli hui files" zip karke GitHub pe upload karta hai.                    */
(function () {
  const SHARDS = 64;
  const SKEY = 'ppsu_session';
  const key = id => String(id).trim().toUpperCase().replace(/[\/\s]/g, '_');
  function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  const shardOf = k => fnv(k) % SHARDS;
  const shardName = n => 'data-' + String(n).padStart(2, '0') + '.json';

  async function hash(s) {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
      return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h) + s.charCodeAt(i);
    return 'x' + (h >>> 0).toString(16);
  }

  /* ---------- published files (students / verify page) ---------- */
  // 404 => file nahi hai => khaali; network error => exception
  async function fetchJSON(name) {
    const r = await fetch(name + '?t=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  const getSession = () => { try { return JSON.parse(sessionStorage.getItem(SKEY)); } catch (e) { return null; } };
  const isAdmin = () => (getSession() || {}).role === 'admin';

  /* ---------- admin draft in IndexedDB ---------- */
  let _db;
  function openDB() {
    if (_db) return Promise.resolve(_db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('ppsu-admin-v3', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('students', { keyPath: 'id' }); d.createObjectStore('meta'); };
      r.onsuccess = () => { _db = r.result; res(_db); };
      r.onerror = () => rej(r.error);
    });
  }
  async function run(stores, mode, fn) {
    const db = await openDB();
    return new Promise((res, rej) => {
      const t = db.transaction(stores, mode);
      const out = fn(...[].concat(stores).map(s => t.objectStore(s)));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  const metaGet = k => run('meta', 'readonly', m => m.get(k));
  const metaSet = (k, v) => run('meta', 'readwrite', m => m.put(v, k));
  const allStudents = () => run('students', 'readonly', s => s.getAll());
  async function markDirty(nums) {
    const d = new Set((await metaGet('dirty')) || []); nums.forEach(n => d.add(n)); await metaSet('dirty', [...d]);
  }

  const DB = {
    key, hash, shardOf, shardName, SHARDS,

    /* ---- students side ---- */
    async getStudent(id) {
      const k = key(id);
      if (isAdmin()) return (await run('students', 'readonly', s => s.get(k))) || null;
      const d = await fetchJSON(shardName(shardOf(k)));
      return (d && d.students && d.students[k]) || null;
    },
    async listNotices() {
      let list;
      if (isAdmin()) list = (await metaGet('notices')) || [];
      else { const d = await fetchJSON('notices.json'); list = (d && d.notices) || []; }
      return list.slice().sort((a, b) => b.ts - a.ts);
    },

    /* ---- admin side ---- */
    async adminInit(progress) {
      if (await metaGet('init')) return;
      const all = []; let done = 0;
      for (let n = 0; n < SHARDS; n++) {
        let d = null; try { d = await fetchJSON(shardName(n)); } catch (e) { throw new Error('Data load nahi hua — site hosted honi chahiye (file se nahi) aur internet chalu hona chahiye.'); }
        if (d && d.students) Object.values(d.students).forEach(s => all.push(s));
        progress && progress(++done, SHARDS);
      }
      const nd = await fetchJSON('notices.json').catch(() => null);
      await run('students', 'readwrite', s => { all.forEach(x => s.put(x)); });
      await metaSet('notices', (nd && nd.notices) || []);
      await metaSet('dirty', []); await metaSet('noticesDirty', false); await metaSet('init', true);
    },
    listStudents: allStudents,
    async saveStudent(s) { s.id = key(s.enrollment); await run('students', 'readwrite', st => st.put(s)); await markDirty([shardOf(s.id)]); return s; },
    async saveMany(list) {
      list.forEach(s => { s.id = key(s.enrollment); });
      await run('students', 'readwrite', st => { list.forEach(s => st.put(s)); });
      await markDirty([...new Set(list.map(s => shardOf(s.id)))]);
    },
    async deleteStudent(id) { const k = key(id); await run('students', 'readwrite', st => st.delete(k)); await markDirty([shardOf(k)]); },
    async addNotice(title) {
      const n = { id: String(Date.now()), title, ts: Date.now() };
      const l = (await metaGet('notices')) || []; l.push(n); await metaSet('notices', l); await metaSet('noticesDirty', true);
    },
    async deleteNotice(id) {
      const l = ((await metaGet('notices')) || []).filter(n => n.id !== id); await metaSet('notices', l); await metaSet('noticesDirty', true);
    },
    async pendingCount() { return ((await metaGet('dirty')) || []).length + ((await metaGet('noticesDirty')) ? 1 : 0); },
    async clearPending() { await metaSet('dirty', []); await metaSet('noticesDirty', false); },
    async resetDraft() { await run(['students', 'meta'], 'readwrite', (s, m) => { s.clear(); m.clear(); }); },

    /* publish files: onlyChanged=true -> sirf badli hui files */
    async exportFiles(onlyChanged) {
      const students = await allStudents();
      const dirty = new Set((await metaGet('dirty')) || []);
      const groups = {};
      students.forEach(s => { (groups[shardOf(s.id)] = groups[shardOf(s.id)] || {})[s.id] = s; });
      const files = [];
      for (let n = 0; n < SHARDS; n++) {
        const has = !!groups[n];
        if (onlyChanged ? dirty.has(n) : has) files.push({ name: shardName(n), text: JSON.stringify({ students: groups[n] || {} }) });
      }
      if (!onlyChanged || (await metaGet('noticesDirty')))
        files.push({ name: 'notices.json', text: JSON.stringify({ notices: (await metaGet('notices')) || [] }) });
      return files;
    },

    /* store-only ZIP (koi library nahi chahiye) */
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

  DB.setSession = s => sessionStorage.setItem(SKEY, JSON.stringify(s));
  DB.getSession = getSession;
  DB.logout = () => { sessionStorage.removeItem(SKEY); location.href = 'index.html'; };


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
