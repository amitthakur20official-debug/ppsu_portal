/* Generates certificates by filling the university-supplied PDF artwork. */
(() => {
  const FILES = {
    bonafide: 'Bonafide_Certificate.pdf', character: 'Character_Certificate.pdf',
    provisional: 'Provisional_Certificate.pdf', tc: 'Transfer_Certificate.pdf',
    migration: 'Migration_Certificate.pdf', degree: 'Degree_Certificate.pdf'
  };
  const clean = v => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim();
  const date = v => v ? new Date(v).toLocaleDateString('en-GB') : '';
  const safe = v => clean(v).replace(/[^\x20-\x7E]/g, '?');
  const asBytes = async data => new Uint8Array(await (await fetch(data)).arrayBuffer());
  const qrData = text => new Promise(resolve => {
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:-9999px'; document.body.appendChild(host);
    if (!window.QRCode) { host.remove(); resolve(null); return; }
    new QRCode(host, { text, width: 180, height: 180, correctLevel: QRCode.CorrectLevel.M });
    setTimeout(() => { const c = host.querySelector('canvas'); const out = c ? c.toDataURL('image/png') : null; host.remove(); resolve(out); }, 100);
  });
  const topY = (page, y) => page.getHeight() * (1 - y);
  const fill = (page, x, y, w, h) => page.drawRectangle({ x: page.getWidth()*x, y: page.getHeight()*(1-y-h), width: page.getWidth()*w, height: page.getHeight()*h, color: PDFLib.rgb(1,1,1) });
  const text = (page, value, x, y, size=12, opts={}) => {
    const v = safe(value); if (!v) return;
    page.drawText(v, { x: page.getWidth()*x, y: topY(page,y)-size*0.78, size, font: opts.bold ? opts.boldFont : opts.font, color: PDFLib.rgb(0.05,0.05,0.05), maxWidth: page.getWidth()*(opts.width || .8), lineHeight: size*1.1 });
  };
  const putPhoto = async (pdf, page, s, x,y,w,h) => {
    if (!s.photo) return;
    try {
      const bytes = await asBytes(s.photo); const img = s.photo.startsWith('data:image/png') ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      page.drawRectangle({x:page.getWidth()*x,y:page.getHeight()*(1-y-h),width:page.getWidth()*w,height:page.getHeight()*h,color:PDFLib.rgb(1,1,1)});
      const scale = Math.min(page.getWidth()*w/img.width, page.getHeight()*h/img.height);
      const iw=img.width*scale, ih=img.height*scale;
      page.drawImage(img,{x:page.getWidth()*x+(page.getWidth()*w-iw)/2,y:page.getHeight()*(1-y-h)+(page.getHeight()*h-ih)/2,width:iw,height:ih});
    } catch(err) { console.warn('Student photo could not be embedded',err); }
  };
  window.generateTemplateCertificate = async ({student:s,type,docNo,issueDate,verifyUrl}) => {
    if (!window.PDFLib) throw new Error('PDF generation library did not load. Check internet connection.');
    const file = FILES[type]; if (!file) throw new Error('No PDF template configured for '+type);
    const source = await fetch('templates/'+file); if (!source.ok) throw new Error('Could not load templates/'+file);
    const pdf = await PDFLib.PDFDocument.load(await source.arrayBuffer());
    const page = pdf.getPages()[0], W=page.getWidth(), H=page.getHeight();
    const font = await pdf.embedFont(PDFLib.StandardFonts.Helvetica);
    const boldFont = await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const name=s.name, enr=s.enrollment, father=s.fatherName || '', course=s.course || '', ay=s.academicYear || '', year=s.passYear || ay || '', degree=s.degreeName || 'Bachelor of Technology';
    const cgpa = (s.cgpa != null ? Number(s.cgpa) : 0).toFixed(2);
    const common = {font,boldFont};
    // Coordinates are normalized to each supplied page; origin is top-left.
    if (type === 'character') {
      fill(page,.84,.042,.13,.055); text(page,docNo,.85,.063,15,{...common,bold:true,width:.12});
      fill(page,.36,.226,.56,.035); text(page,name,.37,.251,15,common);
      fill(page,.225,.272,.25,.034); text(page,enr,.23,.297,13,common);
      fill(page,.575,.272,.34,.034); text(page,father,.58,.297,13,common);
      fill(page,.40,.339,.51,.035); text(page,course,.405,.365,14,common);
      fill(page,.278,.383,.23,.033); text(page,ay.split('-')[0] || year,.285,.407,12,common);
      fill(page,.535,.383,.20,.033); text(page,ay.split('-')[1] || year,.542,.407,12,common);
      await putPhoto(pdf,page,s,.12,.72,.105,.13);
      fill(page,.445,.72,.11,.105); const q=await qrData(verifyUrl); if(q){page.drawImage(await pdf.embedPng(await asBytes(q)),{x:W*.453,y:H*(1-.82),width:W*.095,height:H*.095});}
    } else if (type === 'provisional') {
      fill(page,.83,.04,.14,.06); text(page,docNo,.84,.065,15,{...common,bold:true,width:.13});
      fill(page,.36,.225,.56,.035); text(page,name,.37,.251,15,common);
      fill(page,.225,.272,.25,.034); text(page,enr,.23,.297,13,common);
      fill(page,.575,.272,.34,.034); text(page,father,.58,.297,13,common);
      fill(page,.30,.383,.42,.035); text(page,course,.31,.409,14,common);
      fill(page,.64,.44,.13,.035); text(page,ay.split('-')[0] || year,.65,.466,12,common);
      fill(page,.80,.44,.12,.035); text(page,ay.split('-')[1] || year,.81,.466,12,common);
      await putPhoto(pdf,page,s,.11,.72,.105,.13);
      fill(page,.445,.72,.11,.105); const q=await qrData(verifyUrl); if(q) page.drawImage(await pdf.embedPng(await asBytes(q)),{x:W*.453,y:H*.18,width:W*.095,height:H*.095});
    } else if (type === 'tc') {
      fill(page,.84,.04,.13,.06); text(page,docNo,.85,.066,15,{...common,bold:true,width:.12});
      fill(page,.36,.216,.56,.035); text(page,name,.37,.242,15,common);
      fill(page,.225,.251,.25,.033); text(page,enr,.23,.276,13,common);
      fill(page,.575,.251,.34,.033); text(page,father,.58,.276,13,common);
      fill(page,.40,.307,.51,.035); text(page,course,.405,.333,14,common);
      fill(page,.28,.338,.23,.032); text(page,ay.split('-')[0] || year,.285,.362,12,common);
      fill(page,.535,.338,.20,.032); text(page,ay.split('-')[1] || year,.542,.362,12,common);
      fill(page,.52,.386,.40,.032); text(page,date(issueDate),.525,.411,12,common);
      fill(page,.49,.445,.42,.032); text(page,s.conduct || 'Satisfactory',.495,.470,12,common);
      await putPhoto(pdf,page,s,.12,.72,.105,.13);
      fill(page,.445,.72,.11,.105); const q=await qrData(verifyUrl); if(q) page.drawImage(await pdf.embedPng(await asBytes(q)),{x:W*.453,y:H*.18,width:W*.095,height:H*.095});
    } else if (type === 'migration') {
      fill(page,.83,.035,.14,.055); text(page,docNo,.84,.06,14,{...common,bold:true,width:.13});
      fill(page,.39,.245,.52,.034); text(page,name,.40,.27,14,common);
      fill(page,.25,.285,.26,.032); text(page,enr,.255,.31,12,common);
      fill(page,.57,.285,.33,.032); text(page,father,.575,.31,12,common);
      fill(page,.27,.515,.50,.035); text(page,course,.28,.541,13,common);
      fill(page,.50,.552,.25,.032); text(page,ay || year,.51,.577,12,common);
      await putPhoto(pdf,page,s,.155,.75,.15,.13);
      fill(page,.43,.75,.15,.10); const q=await qrData(verifyUrl); if(q) page.drawImage(await pdf.embedPng(await asBytes(q)),{x:W*.455,y:H*.15,width:W*.105,height:H*.09});
    } else if (type === 'degree') {
      fill(page,.83,.035,.14,.055); text(page,docNo,.84,.06,14,{...common,bold:true,width:.13});
      fill(page,.34,.355,.33,.035); text(page,enr,.35,.38,14,common);
      fill(page,.23,.49,.55,.035); text(page,course,.24,.515,14,common);
      fill(page,.70,.545,.16,.035); text(page,cgpa,.71,.57,13,common);
      fill(page,.22,.585,.57,.035); text(page,s.division || 'First Class',.23,.61,12,common);
      fill(page,.43,.655,.27,.032); text(page,date(issueDate),.44,.68,12,common);
      await putPhoto(pdf,page,s,.155,.75,.15,.13);
      fill(page,.43,.75,.15,.10); const q=await qrData(verifyUrl); if(q) page.drawImage(await pdf.embedPng(await asBytes(q)),{x:W*.455,y:H*.15,width:W*.105,height:H*.09});
    } else if (type === 'bonafide') {
      // Letterhead form has reference/date fields, a name line, programme/year and a four-row table.
      fill(page,.12,.065,.30,.025); text(page,docNo,.13,.084,9,common);
      fill(page,.73,.065,.22,.025); text(page,date(issueDate),.74,.084,9,common);
      fill(page,.25,.083,.32,.025); text(page,docNo,.26,.102,9,common);
      fill(page,.36,.263,.40,.026); text(page,name,.37,.282,11,common);
      fill(page,.065,.316,.38,.025); text(page,course,.07,.335,10,common);
      fill(page,.16,.351,.13,.022); text(page,year,.165,.369,9,common);
      const rows=[degree,ay || year,String(s.semester || ''),''];
      const y=[.425,.457,.488,.520];
      rows.forEach((v,i)=>{fill(page,.44,y[i]-.006,.49,.027);text(page,v,.45,y[i]+.014,10,common);});
    }
    const bytes = await pdf.save();
    return new Blob([bytes], {type:'application/pdf'});
  };
})();
