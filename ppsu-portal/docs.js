/* P P Savani University portal — document helpers (marksheet / certificates / verification)
   Loaded as a module AFTER app.js so it can refine the globals that app.js defines. */

const e = s => (window.esc ? window.esc(s) : String(s == null ? '' : s));

/* ---------- dates ---------- */
window.fmtDate = d => d ? new Date(d).toLocaleDateString('en-GB') : '—';
window.longDate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/* ---------- result classification ---------- */
window.divisionOf = (sgpa, failed) => {
  if (failed) return 'FAIL';
  if (sgpa >= 7.5) return 'First Class with Distinction';
  if (sgpa >= 6.0) return 'First Class';
  if (sgpa >= 5.0) return 'Second Class';
  return 'Pass Class';
};
window.statusLabel = st => (!st || st === 'Studying') ? 'REGULAR' : String(st).toUpperCase();


/* ---------- trim blank margins of a signature / seal image (so padded scans are sized correctly) ---------- */
window.trimInk = img => {
  if (img.dataset.trimmed) return;
  try {
    const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) return;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    const px = x.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const i = (y * w + xx) * 4;
      if (px[i + 3] < 24) continue;                                   // transparent
      if (px[i] > 238 && px[i + 1] > 238 && px[i + 2] > 238) continue; // near-white paper
      if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 <= x0 || y1 <= y0) return;
    const pad = 4; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    img.dataset.trimmed = '1';
    img.src = o.toDataURL('image/png');
  } catch (e) { /* e.g. image opened from a file:// page — keep the original image */ }
};
const TRIM = `onload="window.trimInk&&trimInk(this)"`;

/* ---------- one signatory column: signature image (if the file exists), line, name, title ---------- */
window.sigCol = key => {
  const S = window.PPSU_SIGNATORIES || {}, s = S[key] || {};
  return `<div class="sg">
    <div class="sgimg"><img src="sign-${key}.png" alt="" ${TRIM} onerror="this.remove()"></div>
    <div class="sgline"></div>
    <div class="sgname">${e(s.name || '')}</div>
    <div class="sgtitle">${e(s.title || key)}</div>
    <div class="sguni">${e((window.PPSU_UNI || {}).name || '')}</div></div>`;
};

/* ---------- university seal (image if the file exists, otherwise an empty spot) ---------- */
window.sealBox = () =>
  `<div class="sgseal"><img src="seal.png" alt="" ${TRIM} onerror="this.outerHTML='<div class=\\'sealph\\'></div>'"></div>`;

/* ---------- standard bottom row: QR | seal | signatories ---------- */
window.signBlock = (layoutKey, opts) => {
  opts = opts || {};
  const L = ((window.PPSU_SIGN_LAYOUT || {})[layoutKey] || ['registrar']).slice(0, 3);
  return `<div class="signrow">
    ${opts.noQr ? '' : '<div class="sgqr"><div id="qr" class="qrbox"></div><div class="sgcap">Scan to verify</div></div>'}
    ${opts.noSeal ? '' : window.sealBox()}
    <div class="sgs">${L.map(window.sigCol).join('')}</div></div>`;
};

/* ---------- print page size for the current document ---------- */
window.setPageSize = orientation => {
  let st = document.getElementById('pagesize');
  if (!st) { st = document.createElement('style'); st.id = 'pagesize'; document.head.appendChild(st); }
  st.textContent = `@page{size:A4 ${orientation};margin:0}`;
};

/* ---------- scale an A4 sheet down to fit small screens (phones) ---------- */
window.fitPaper = (sel) => {
  const apply = () => {
    document.querySelectorAll(sel).forEach(el => {
      el.style.zoom = '';
      const w = el.offsetWidth, avail = document.documentElement.clientWidth - 12;
      if (w > avail) el.style.zoom = (avail / w).toFixed(3);
    });
  };
  apply();
  window.addEventListener('resize', apply);
};

/* ---------- QR helper: draws a QR if the library loaded, otherwise leaves a neutral box ---------- */
window.drawQR = (url, id) => {
  const box = document.getElementById(id || 'qr');
  if (!box) return;
  if (window.QRCode) new window.QRCode(box, { text: url, width: 104, height: 104 });
  else box.innerHTML = '<div style="width:84px;height:84px;display:flex;align-items:center;justify-content:center;font-size:10px;color:#aaa">QR</div>';
};
