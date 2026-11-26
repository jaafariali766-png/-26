/* الوثائق، الإعدادات، حول التطبيق، البيانات التجريبية */
(() => {
  const A = App, { $, esc, uid, today, fd, num, r1 } = A;
  const V = A.views, ACT = A.acts;
  const CATS = ['لوائح التلاميذ', 'شبكات التشخيص', 'نتائج التقويمات', 'تقارير الدعم', 'تقارير إدارية', 'وثائق تربوية', 'ملفات مستوردة', 'ملفات مصدرة'];
  const VERSION = '1.0.0', UPDATED = '2026-11-26';

  /* ================= الوثائق ================= */
  let lf = { q: '', cat: '', cls: '', subj: '', year: '' };
  V.library = {
    title: '📁 مكتبة الوثائق',
    render(box) {
      const S = A.S, list = S.docs.filter(d => (!lf.q || d.title.includes(lf.q)) && (!lf.cat || d.cat === lf.cat) && (!lf.cls || d.classId === lf.cls) && (!lf.subj || d.subj === lf.subj) && (!lf.year || d.year === lf.year)).sort((a, b) => b.date.localeCompare(a.date));
      const years = [...new Set(S.docs.map(d => d.year))];
      box.innerHTML = `<div class="card"><div class="row"><button class="btn" data-act="docUp">⬆️ رفع وثيقة</button><span class="mut">تُحفظ التقارير المصدَّرة هنا تلقائياً.</span></div>
      <div class="row"><input id="lq" placeholder="🔎 بحث" value="${esc(lf.q)}"><select id="lc"><option value="">كل الأصناف</option>${CATS.map(c => `<option ${lf.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select id="lcl"><option value="">كل الأقسام</option>${A.classOptions(lf.cls)}</select><select id="ls2"><option value="">كل المواد</option>${A.subjOptions(lf.subj)}</select>
      <select id="ly"><option value="">كل السنوات</option>${years.map(y => `<option ${lf.year === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select></div>
      ${A.table(['الوثيقة', 'الصنف', 'القسم', 'المادة', 'السنة', 'التاريخ', 'الحجم', ''], list.map(d => [esc(d.title), `<span class="tag">${esc(d.cat)}</span>`, esc(A.clsName(d.classId) === '—' ? '' : A.clsName(d.classId)), esc(d.subj ? A.subj(d.subj) : ''), esc(d.year), fd(d.date), Math.max(1, Math.round(d.size / 1024)) + ' ك.ب', `<button class="btn sm" data-act="docDl" data-id="${d.id}">⬇️</button> <button class="btn sm l" data-act="docEdit" data-id="${d.id}">✏️</button> <button class="btn sm r" data-act="docDel" data-id="${d.id}">🗑️</button>`]))}</div>`;
      const bind = (id, k) => $(id).onchange = e => { lf[k] = e.target.value; A.render(); };
      $('#lq').oninput = e => { lf.q = e.target.value; clearTimeout(bind.t); bind.t = setTimeout(() => { A.render(); const i = $('#lq'); i.focus(); i.setSelectionRange(99, 99); }, 350); };
      bind('#lc', 'cat'); bind('#lcl', 'cls'); bind('#ls2', 'subj'); bind('#ly', 'year');
    }
  };
  ACT.docUp = () => {
    A.modal(`<h3>رفع وثيقة</h3><form id="du"><label class="f"><span>الملف (حتى 6 ميغابايت)</span><input type="file" id="duf" required></label><div class="f2">
    <label class="f"><span>الصنف</span><select name="cat">${CATS.map(c => `<option>${c}</option>`).join('')}</select></label>
    <label class="f"><span>القسم</span><select name="classId"><option value="">—</option>${A.classOptions('')}</select></label>
    <label class="f"><span>المادة</span><select name="subj"><option value="">—</option>${A.subjOptions('')}</select></label>
    <label class="f"><span>السنة الدراسية</span><input name="year" value="${esc(A.S.settings.year)}"></label></div>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#du').onsubmit = async e => {
      e.preventDefault(); const f = $('#duf').files[0]; if (f.size > 6e6) { A.toast('الملف أكبر من 6 ميغابايت'); return; }
      const o = A.formData(e.target); A.S.docs.push({ id: uid(), title: f.name, ...o, date: today(), size: f.size, mime: f.type, data: await A.readFile(f) }); A.save('docs'); A.closeModal(); A.render(); A.toast('تم رفع الوثيقة');
    };
  };
  ACT.docDl = el => { const d = A.S.docs.find(x => x.id === el.dataset.id); fetch(d.data).then(r => r.blob()).then(b => A.download(b, d.title)); };
  ACT.docEdit = el => {
    const d = A.S.docs.find(x => x.id === el.dataset.id);
    A.modal(`<h3>تعديل بيانات الوثيقة</h3><form id="de"><label class="f"><span>العنوان</span><input name="title" value="${esc(d.title)}"></label><div class="f2">
    <label class="f"><span>الصنف</span><select name="cat">${CATS.map(c => `<option ${d.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="f"><span>القسم</span><select name="classId"><option value="">—</option>${A.classOptions(d.classId)}</select></label>
    <label class="f"><span>المادة</span><select name="subj"><option value="">—</option>${A.subjOptions(d.subj)}</select></label>
    <label class="f"><span>السنة</span><input name="year" value="${esc(d.year)}"></label></div><div class="foot"><button class="btn">حفظ</button></div></form>`);
    $('#de').onsubmit = e => { e.preventDefault(); Object.assign(d, A.formData(e.target)); A.save('docs'); A.closeModal(); A.render(); };
  };
  ACT.docDel = el => { const d = A.S.docs.find(x => x.id === el.dataset.id); A.confirm(`حذف الوثيقة «${d.title}»؟`, () => A.removeWithUndo('الوثيقة', () => A.S.docs = A.S.docs.filter(x => x.id !== d.id)), 'حذف'); };

  /* ================= الإعدادات ================= */
  V.settings = {
    title: '⚙️ الإعدادات',
    render(box) {
      const s = A.S.settings;
      box.innerHTML = `
      <div class="card"><h3>📲 تثبيت التطبيق على الهاتف</h3><p>الحالة: <b>${A.standalone() ? 'مثبّت ويعمل كتطبيق مستقل ✅' : A.installEvt ? 'جاهز للتثبيت' : 'يعمل في المتصفح'}</b> · العمل دون اتصال: <b>${'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'مفعّل ✅' : 'يتفعّل بعد أول تحميل عبر HTTPS'}</b></p>
        ${A.installEvt && !A.standalone() ? '<button class="btn g" data-act="installApp">📲 تثبيت الآن</button>' : ''}
        <ul class="mut" style="line-height:1.9"><li><b>أندرويد (Chrome):</b> القائمة ⋮ ← «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li><b>آيفون (Safari):</b> زر المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».</li><li><b>الحاسوب (Chrome/Edge):</b> أيقونة التثبيت في شريط العنوان.</li></ul>
        <p class="mut" style="font-size:13px">يشترط التثبيت فتح التطبيق عبر رابط HTTPS (استضافة مجانية مثل Netlify أو GitHub Pages) أو عبر localhost.</p></div>
      <div class="card"><h3>👤 الملف والمؤسسة</h3><div class="f2">
        <label class="f"><span>اسم الأستاذ(ة)</span><input id="st_t" value="${esc(s.teacher)}"></label>
        <label class="f"><span>اسم المؤسسة</span><input id="st_s" value="${esc(s.school)}"></label>
        <label class="f"><span>السنة الدراسية</span><input id="st_y" value="${esc(s.year)}"></label>
        <label class="f"><span>سلم التنقيط الافتراضي</span><input id="st_sc" type="number" min="1" value="${s.scale}" list="scl2"><datalist id="scl2"><option value="10"><option value="20"></datalist></label>
        <label class="f"><span>صورة الأستاذ</span><input type="file" id="st_ph" accept="image/*"></label>
        <label class="f"><span>شعار المؤسسة / التطبيق</span><input type="file" id="st_lg" accept="image/*"></label></div>
        <div class="row"><button class="btn" id="st_save">💾 حفظ</button><button class="btn l" id="st_rph">إزالة الصورة</button><button class="btn l" id="st_rlg">إزالة الشعار</button></div></div>
      <div class="card"><h3>🎨 ألوان الواجهة</h3><div class="row"><label class="f"><span>اللون الأساسي</span><input type="color" id="st_c1" value="${s.primary}"></label><label class="f"><span>اللون الثانوي</span><input type="color" id="st_c2" value="${s.secondary}"></label><button class="btn l" id="st_cr">استرجاع الألوان الأصلية</button></div></div>
      <div class="card"><h3>📚 المواد الدراسية</h3><div>${s.subjects.map(x => `<span class="tag" style="font-size:14px;padding:5px 12px">${esc(x.name)} <a href="#" data-act="delSubj" data-id="${x.id}" title="حذف" style="color:#a02622;text-decoration:none">✕</a></a></span>`).join('')}</div>
        <div class="row" style="margin-top:8px"><input id="nsub" placeholder="اسم مادة جديدة (مثال: التربية الإسلامية)"><button class="btn g" data-act="addSubj">➕ إضافة مادة</button></div></div>
      <div class="card"><h3>🔍 شبكة صعوبات التعلم</h3><div class="row"><select id="dsel">${A.subjOptions(window.__dsel || s.subjects[0].id)}</select><button class="btn g" data-act="diffForm">➕ إضافة صعوبة</button></div><div id="dlst"></div></div>
      <div class="card"><h3>⭐ أنواع السلوك ونقاطها</h3>${A.table(['النوع', 'النقاط', ''], s.btypes.map(t => [esc(t.label), t.pts, `<button class="btn sm l" data-act="btForm" data-id="${t.id}">✏️</button> <button class="btn sm r" data-act="btDel" data-id="${t.id}">🗑️</button>`]))}<button class="btn g sm" data-act="btForm" style="margin-top:8px">➕ نوع جديد</button></div>
      <div class="card"><h3>💾 النسخ الاحتياطي والبيانات</h3><p class="mut">تُحفظ بياناتك تلقائياً داخل هذا الجهاز بعد كل تعديل. للحماية من فقدانها (تغيير الهاتف، مسح بيانات المتصفح) أنجز نسخة احتياطية بانتظام. آخر نسخة: <b>${s.lastBackup ? fd(s.lastBackup) : 'لا توجد'}</b></p>
        <div class="row"><button class="btn" data-act="bkExport">⬇️ تنزيل نسخة احتياطية (JSON)</button><label class="btn l" style="cursor:pointer">⬆️ استرجاع نسخة<input type="file" id="bkimp" accept=".json" hidden></label><button class="btn l" data-act="persist">🔒 طلب حماية التخزين</button></div>
        <div class="row"><button class="btn g" data-act="loadDemo2">🧪 تحميل بيانات تجريبية</button><button class="btn o" data-act="rmDemo">🧹 حذف البيانات التجريبية فقط</button></div></div>
      <div class="card"><h3>🔐 الخصوصية والأمان</h3><div class="f2"><label class="f"><span>القفل التلقائي بعد الخمول</span><select id="st_lock">${[[0, 'بدون'], [1, 'دقيقة'], [5, '5 دقائق'], [15, '15 دقيقة']].map(([v, l]) => `<option value="${v}" ${s.autoLock == v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="f"><span>مفتاح الدولة للهاتف (WhatsApp)</span><input id="st_cc" dir="ltr" value="${esc(s.country)}"></label></div>
        <form id="pwf"><div class="f2"><label class="f"><span>كلمة المرور الحالية</span><input type="password" name="old" required></label><label class="f"><span>كلمة المرور الجديدة</span><input type="password" name="n1" minlength="4" required></label><label class="f"><span>تأكيد الجديدة</span><input type="password" name="n2" required></label></div><div class="err" id="pwe"></div><button class="btn">تغيير كلمة المرور</button></form>
        <p class="mut" style="font-size:13px">ملاحظة: بيانات التلاميذ لا تغادر هذا الجهاز ولا تُرسل إلى أي خادم. كلمة المرور تحجب الدخول إلى التطبيق لكنها لا تشفّر ملفات النسخ الاحتياطي، فاحفظها في مكان آمن.</p></div>
      <div class="card" style="border:1px solid var(--red)"><h3>⚠️ إعادة ضبط التطبيق</h3><p class="mut">يحذف كل الأقسام والتلاميذ والسجلات والوثائق والإعدادات نهائياً. حمّل نسخة احتياطية قبل ذلك.</p><button class="btn r" data-act="resetApp">إعادة الضبط</button></div>`;
      const sv = () => { s.teacher = $('#st_t').value; s.school = $('#st_s').value; s.year = $('#st_y').value; s.scale = +$('#st_sc').value || 10; };
      $('#st_save').onclick = async () => { sv(); const p = $('#st_ph').files[0], l = $('#st_lg').files[0]; if (p) s.photo = await A.imgResize(p, 240); if (l) s.logo = await A.imgResize(l, 300); await A.save('settings'); A.render(); A.toast('تم الحفظ'); };
      $('#st_rph').onclick = () => { s.photo = ''; A.save('settings'); A.render(); }; $('#st_rlg').onclick = () => { s.logo = ''; A.save('settings'); A.render(); };
      $('#st_c1').onchange = e => { s.primary = e.target.value; A.save('settings'); A.render(); }; $('#st_c2').onchange = e => { s.secondary = e.target.value; A.save('settings'); A.render(); };
      $('#st_cr').onclick = () => { s.primary = '#0f6296'; s.secondary = '#2eb872'; A.save('settings'); A.render(); };
      $('#st_lock').onchange = e => { s.autoLock = +e.target.value; A.save('settings'); A.toast('تم الحفظ'); }; $('#st_cc').onchange = e => { s.country = e.target.value.replace(/\D/g, '') || '212'; A.save('settings'); A.toast('تم الحفظ'); };
      $('#bkimp').onchange = e => bkImport(e.target.files[0]);
      const dl = () => { window.__dsel = $('#dsel').value; $('#dlst').innerHTML = A.table(['الصعوبة', ''], s.diffs.filter(d => d.subj === window.__dsel).map(d => [esc(d.label), `<button class="btn sm l" data-act="diffForm" data-id="${d.id}">✏️</button> <button class="btn sm r" data-act="diffDel" data-id="${d.id}">🗑️</button>`])); };
      dl(); $('#dsel').onchange = dl;
      $('#pwf').onsubmit = async e => {
        e.preventDefault(); const f = A.formData(e.target), er = $('#pwe');
        if (await A.hash(f.old, A.S.auth.salt) !== A.S.auth.hash) { er.textContent = 'كلمة المرور الحالية غير صحيحة'; return; }
        if (f.n1 !== f.n2) { er.textContent = 'كلمتا المرور غير متطابقتين'; return; }
        const salt = uid(); A.S.auth = { salt, hash: await A.hash(f.n1, salt) }; await A.save('auth'); e.target.reset(); er.textContent = ''; A.toast('تم تغيير كلمة المرور');
      };
    }
  };
  ACT.addSubj = () => { const n = $('#nsub').value.trim(); if (!n) return; A.S.settings.subjects.push({ id: 's' + uid(), name: n }); A.save('settings'); A.render(); };
  ACT.delSubj = el => {
    const id = el.dataset.id, S = A.S; if (S.settings.subjects.length <= 1) { A.toast('يجب الإبقاء على مادة واحدة على الأقل'); return; }
    A.confirm(`حذف المادة «${A.subj(id)}» مع صعوباتها وتقويماتها وتشخيصاتها ومجموعات دعمها؟`, () => A.removeWithUndo('المادة', () => {
      S.settings.subjects = S.settings.subjects.filter(x => x.id !== id); S.settings.diffs = S.settings.diffs.filter(d => d.subj !== id);
      S.assessments = S.assessments.filter(a => a.subj !== id); S.diagnoses = S.diagnoses.filter(d => d.subj !== id); S.supports = S.supports.filter(g => g.subj !== id); window.__dsel = '';
    }), 'حذف المادة');
  };
  ACT.diffForm = el => {
    const d = el.dataset.id ? A.S.settings.diffs.find(x => x.id === el.dataset.id) : { label: '', subj: window.__dsel || A.S.settings.subjects[0].id };
    A.modal(`<h3>${d.id ? 'تعديل' : 'إضافة'} صعوبة — ${esc(A.subj(d.subj))}</h3><form id="df"><label class="f"><span>نص الصعوبة</span><input name="label" required value="${esc(d.label)}"></label><div class="foot"><button class="btn">حفظ</button></div></form>`);
    $('#df').onsubmit = e => { e.preventDefault(); const l = A.formData(e.target).label.trim(); if (d.id) d.label = l; else A.S.settings.diffs.push({ id: d.subj + uid(), subj: d.subj, label: l }); A.save('settings'); A.closeModal(); A.render(); };
  };
  ACT.diffDel = el => { const id = el.dataset.id; A.confirm('حذف هذه الصعوبة؟ ستُحذف تشخيصاتها المسجلة أيضاً.', () => A.removeWithUndo('الصعوبة', () => { A.S.settings.diffs = A.S.settings.diffs.filter(d => d.id !== id); A.S.diagnoses = A.S.diagnoses.filter(d => d.diffId !== id); A.S.supports.forEach(g => g.diffIds = g.diffIds.filter(x => x !== id)); }), 'حذف'); };
  ACT.btForm = el => {
    const t = el.dataset.id ? A.S.settings.btypes.find(x => x.id === el.dataset.id) : { label: '', pts: 1 };
    A.modal(`<h3>نوع سلوك</h3><form id="bt"><label class="f"><span>الاسم</span><input name="label" required value="${esc(t.label)}"></label><label class="f"><span>النقاط الافتراضية</span><input type="number" name="pts" value="${t.pts}"></label><div class="foot"><button class="btn">حفظ</button></div></form>`);
    $('#bt').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); if (t.id) { t.label = f.label; t.pts = +f.pts; } else A.S.settings.btypes.push({ id: uid(), label: f.label, pts: +f.pts }); A.save('settings'); A.closeModal(); A.render(); };
  };
  ACT.btDel = el => { if (A.S.settings.btypes.length <= 1) return; A.S.settings.btypes = A.S.settings.btypes.filter(t => t.id !== el.dataset.id); A.save('settings'); A.render(); };
  ACT.persist = async () => { try { const ok = await navigator.storage.persist(); A.toast(ok ? 'تم تفعيل حماية التخزين' : 'لم يمنح المتصفح الحماية — اعتمد على النسخ الاحتياطي'); } catch (e) { A.toast('غير مدعوم في هذا المتصفح'); } };
  ACT.bkExport = () => {
    const d = { app: 'maclasse', version: 1, date: new Date().toISOString(), data: {} };
    ['classes', 'students', 'absences', 'behaviors', 'assessments', 'diagnoses', 'supports', 'docs', 'settings'].forEach(k => d.data[k] = A.S[k]);
    A.download(new Blob([JSON.stringify(d)], { type: 'application/json' }), `نسخة_احتياطية_إدارة_قسمي_${today()}.json`);
    A.S.settings.lastBackup = today(); A.save('settings'); A.toast('تم تنزيل النسخة الاحتياطية'); setTimeout(A.render, 300);
  };
  const bkImport = async f => {
    if (!f) return; let d;
    try { d = JSON.parse(await A.readFile(f, 'text')); if (d.app !== 'maclasse' || !d.data) throw 0; } catch (e) { A.toast('ملف النسخة الاحتياطية غير صالح'); return; }
    A.confirm(`سيتم استبدال كل بيانات التطبيق الحالية بمحتوى النسخة (${(d.data.students || []).length} تلميذ، ${(d.data.classes || []).length} قسم). يمكنك التراجع بعد الاسترجاع.`, () => {
      const snap = A.snapshot(); const auth = A.S.auth;
      Object.keys(d.data).forEach(k => A.S[k] = k === 'settings' ? Object.assign(A.S.settings, d.data[k]) : d.data[k]); A.S.auth = auth;
      A.save(); A.render(); A.toast('تم استرجاع النسخة', () => A.restore(snap));
    }, 'استرجاع');
  };
  ACT.loadDemo2 = () => { A.loadDemo(); A.save(); A.render(); A.toast('تم تحميل البيانات التجريبية'); };
  ACT.rmDemo = () => A.confirm('حذف كل البيانات التجريبية فقط؟ بياناتك الحقيقية لن تتأثر.', () => A.removeWithUndo('البيانات التجريبية', A.removeDemo), 'حذف');
  ACT.resetApp = () => {
    A.modal(`<h3>⚠️ إعادة ضبط التطبيق</h3><p>سيتم حذف جميع البيانات نهائياً. للتأكيد اكتب كلمة <b>حذف</b> أدناه.</p><input id="rsw" placeholder="حذف"><div class="foot"><button class="btn r" id="rsgo" disabled>حذف كل شيء</button><button class="btn l" data-act="closeModal">إلغاء</button></div>`);
    $('#rsw').oninput = e => $('#rsgo').disabled = e.target.value.trim() !== 'حذف';
    $('#rsgo').onclick = async () => { const auth = A.S.auth; ['classes', 'students', 'absences', 'behaviors', 'assessments', 'diagnoses', 'supports', 'docs'].forEach(k => A.S[k] = []); A.S.settings = A.defaults(); A.S.auth = auth; await A.save(); A.closeModal(); location.hash = '#/dashboard'; A.render(); A.toast('تمت إعادة الضبط'); };
  };

  /* ================= حول التطبيق ================= */
  V.about = {
    title: 'ℹ️ حول التطبيق',
    render(box) {
      const s = A.S.settings;
      box.innerHTML = `<div class="card" style="text-align:center"><img src="${s.logo || 'logo.svg'}" style="width:90px;border-radius:20px" alt=""><h2 style="margin:6px 0">إدارة قسمي | Ma Classe</h2><div class="mut">منصة ذكية لتدبير القسم وتتبع التعلمات</div>
      <p style="max-width:640px;margin:12px auto">تطبيق تربوي يساعد الأستاذ(ة) على تدبير أقسامه، وتتبع المواظبة والسلوك والنتائج، وتشخيص صعوبات التعلم في العربية والفرنسية والرياضيات، وتخطيط الدعم التربوي وقياس أثره، وإعداد تقارير قابلة للطباعة والمشاركة مع أولياء الأمور.</p>
      <div class="row" style="justify-content:center"><span class="tag g">الإصدار ${VERSION}</span><span class="tag">آخر تحديث: ${fd(UPDATED)}</span></div></div>
      <div class="card"><h3>صاحب التطبيق</h3><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="av" style="width:84px;height:84px;font-size:30px">${s.ownerPhoto ? `<img src="${s.ownerPhoto}" alt="">` : '👨‍🏫'}</span>
      <div><div style="font-size:18px;font-weight:700">الأستاذ علي جعفري</div><div>أستاذ التعليم الابتدائي</div><div>مجموعة مدارس تزكي</div></div></div>
      <label class="f" style="margin-top:10px"><span>إضافة صورة شخصية أو شعار لصاحب التطبيق</span><input type="file" id="ownph" accept="image/*"></label></div>
      <div class="card"><h3>حقوق الملكية الفكرية</h3><p>© ${new Date().getFullYear()} جميع الحقوق محفوظة للأستاذ علي جعفري. لا يجوز نسخ التطبيق أو إعادة توزيعه أو بيعه أو نسبته لغير صاحبه دون إذن كتابي مسبق.</p></div>`;
      $('#ownph').onchange = async e => { if (e.target.files[0]) { s.ownerPhoto = await A.imgResize(e.target.files[0], 240); A.save('settings'); A.render(); } };
    }
  };

  /* ================= بيانات تجريبية ================= */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  A.loadDemo = () => {
    const S = A.S; seed = 7; const D = { demo: true };
    const M = ['محمد أمين', 'يوسف', 'أيوب', 'ياسين', 'إلياس', 'أنس', 'عمر', 'زكرياء', 'حمزة', 'سعد'], F = ['فاطمة الزهراء', 'مريم', 'سلمى', 'خديجة', 'هاجر', 'إيمان', 'نورة', 'أسماء', 'ليلى', 'رجاء'], L = ['العلوي', 'الإدريسي', 'بنعلي', 'الحسني', 'المرابط', 'السعدي', 'بوزيد', 'الصالحي', 'أوعلي', 'لحسن'];
    const cl = [{ id: uid(), name: 'الثالث أ (تجريبي)', level: 3, year: S.settings.year, group: 'أ', capacity: 10, ...D }, { id: uid(), name: 'الرابع ب (تجريبي)', level: 4, year: S.settings.year, group: 'ب', capacity: 10, ...D }];
    S.classes.push(...cl);
    const stu = []; cl.forEach((c, ci) => { for (let i = 0; i < 10; i++) { const f = i % 2 === 1; const s = { id: uid(), name: `${pick(f ? F : M)} ${pick(L)}`, gender: f ? 'أنثى' : 'ذكر', birth: `${2017 - ci}-0${1 + Math.floor(rnd() * 9)}-1${Math.floor(rnd() * 9)}`, massar: 'R' + (100000000 + Math.floor(rnd() * 899999999)), classId: c.id, guardian: `${pick(M)} ${pick(L)}`, phone: '06' + String(10000000 + Math.floor(rnd() * 89999999)), notes: '', status: 'منتظم', photo: '', ability: rnd(), ...D }; stu.push(s); } });
    S.students.push(...stu.map(({ ability, ...s }) => s));
    const ab = Object.fromEntries(stu.map(s => [s.id, s.ability]));
    const dayAgo = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    for (let i = 0; i < 45; i++) { const s = pick(stu); S.absences.push({ id: uid(), studentId: s.id, date: dayAgo(Math.floor(rnd() * 50)), session: pick(['الفترة الصباحية', 'الفترة المسائية']), kind: pick(['absence', 'absence', 'absence', 'late', 'early']), justified: rnd() > .55, note: '', ...D }); }
    const bt = S.settings.btypes; for (let i = 0; i < 40; i++) { const s = pick(stu), t = pick(bt); S.behaviors.push({ id: uid(), studentId: s.id, date: dayAgo(Math.floor(rnd() * 50)), type: t.id, points: t.pts, note: t.pts < 0 ? 'تنبيه شفوي ومتابعة' : 'مشاركة جيدة', ...D }); }
    cl.forEach(c => {
      S.settings.subjects.filter(x => ['ar', 'fr', 'ma'].includes(x.id)).forEach(sb => [[48, 'تقويم الوحدة 1'], [12, 'تقويم الوحدة 2']].forEach(([ago, t], k) => {
        const sc = {}; stu.filter(s => s.classId === c.id).forEach(s => { const base = ab[s.id] * 0.6 + 0.35 + (k ? 0.04 : 0); sc[s.id] = Math.max(0, Math.min(10, Math.round((base + (rnd() - .5) * .25) * 10 * 2) / 2)); });
        S.assessments.push({ id: uid(), classId: c.id, subj: sb.id, title: t, type: 'تقويم', date: dayAgo(ago), scale: 10, scores: sc, ...D });
      }));
    });
    const weak = stu.filter(s => ab[s.id] < .4);
    weak.forEach(s => { const sb = pick(['ar', 'fr', 'ma']); const pool = S.settings.diffs.filter(d => d.subj === sb); const n = 1 + Math.floor(rnd() * 3); [...pool].sort(() => rnd() - .5).slice(0, n).forEach(d => S.diagnoses.push({ id: uid(), studentId: s.id, subj: sb, diffId: d.id, level: pick(['simple', 'mid', 'mid', 'severe']), date: dayAgo(40), note: '', target: 'تحسين المكتسبات الأساسية', status: 'active', ...D })); });
    // مجموعة دعم من أول صعوبة مشتركة
    const cnt = {}; S.diagnoses.filter(d => d.demo).forEach(d => (cnt[d.diffId] = cnt[d.diffId] || []).push(d.studentId));
    const top = Object.entries(cnt).sort((a, b) => b[1].length - a[1].length)[0];
    if (top && top[1].length >= 1) {
      const d = S.settings.diffs.find(x => x.id === top[0]), sids = [...new Set(top[1])], pre = {}, post = {};
      sids.forEach(s => { pre[s] = Math.round((2 + rnd() * 3) * 2) / 2; post[s] = Math.min(10, pre[s] + Math.round((rnd() * 4 - .5) * 2) / 2); });
      S.supports.push({ id: uid(), name: `دعم ${A.subj(d.subj)}: ${d.label}`, classId: (S.students.find(x => x.id === sids[0]) || {}).classId, subj: d.subj, diffIds: [d.id], target: 'تحسين المكتسبات الأساسية', activities: 'تمارين قصيرة، لعب تعليمي، قراءة موجهة', start: dayAgo(30), weeks: 4, planned: 8, scale: 10, studentIds: sids, sessions: [0, 1, 2].map(i => ({ id: uid(), date: dayAgo(26 - i * 7), activity: 'تمرين علاجي ' + (i + 1), note: '', att: Object.fromEntries(sids.map(s => [s, true])), done: Object.fromEntries(sids.map(s => [s, 'part'])) })), pre, post, outcomes: {}, notes: '', created: dayAgo(30), ...D });
    }
    S.settings.demo = true; if (S.settings.cur === 'all' && S.classes.length === 2) S.settings.cur = 'all';
  };
  A.removeDemo = () => {
    const S = A.S, dem = new Set(S.students.filter(s => s.demo).map(s => s.id));
    ['students', 'absences', 'behaviors', 'assessments', 'diagnoses', 'supports', 'docs'].forEach(t => S[t] = S[t].filter(r => !r.demo && !(r.studentId && dem.has(r.studentId))));
    S.assessments.forEach(a => dem.forEach(id => delete a.scores[id])); S.supports.forEach(g => g.studentIds = g.studentIds.filter(x => !dem.has(x)));
    const used = new Set(S.students.map(s => s.classId)); S.classes = S.classes.filter(c => !c.demo || used.has(c.id));
    S.assessments = S.assessments.filter(a => A.cls(a.classId)); S.supports = S.supports.filter(g => A.cls(g.classId));
    S.settings.demo = false; if (S.settings.cur !== 'all' && !A.cls(S.settings.cur)) S.settings.cur = 'all';
  };
  window.__defs = () => A.defaults();
  window.addEventListener('load', () => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { } });
})();
