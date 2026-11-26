/* الوحدات: لوحة القيادة، الأقسام، التلاميذ، الغياب، السلوك */
(() => {
  const A = App, { $, esc, uid, today, fd, num, avg, r1, pc } = A;
  const V = A.views, ACT = A.acts;
  const LEVELS = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
  A.LEVELS = LEVELS;
  const STATUS = ['منتظم', 'ملتحق جديد', 'يتابع دعماً خاصاً', 'منقطع', 'منتقل'];
  const SESSIONS = ['الفترة الصباحية', 'الفترة المسائية', 'الحصة 1', 'الحصة 2', 'الحصة 3', 'الحصة 4', 'الحصة 5', 'الحصة 6'];
  const KIND = { absence: 'غياب', late: 'تأخر', early: 'مغادرة قبل نهاية الحصة' };
  A.behLabel = p => p >= 10 ? 'ممتاز' : p >= 4 ? 'جيد' : p >= 0 ? 'متوسط' : 'يحتاج إلى مواكبة';
  const mark = (arr, f) => arr.filter(f).length;

  /* بيانات تلميذ مجمّعة (تُستعمل في الملف الشخصي والتقارير) */
  A.sd = id => {
    const S = A.S;
    const grades = S.assessments.filter(a => a.scores[id] != null && a.scores[id] !== '').map(a => ({ a, v: +a.scores[id], pct: +a.scores[id] / a.scale * 100 })).sort((x, y) => x.a.date.localeCompare(y.a.date));
    const beh = S.behaviors.filter(r => r.studentId === id);
    return { s: A.stu(id), abs: S.absences.filter(r => r.studentId === id), beh, pts: beh.reduce((p, r) => p + (+r.points || 0), 0), grades, diag: S.diagnoses.filter(d => d.studentId === id), groups: S.supports.filter(g => g.studentIds.includes(id)) };
  };

  /* ================= لوحة القيادة ================= */
  V.dashboard = {
    title: '📊 لوحة القيادة',
    render(box) {
      const S = A.S, cid = A.curClass(), st = A.students(cid), ids = new Set(st.map(s => s.id));
      if (!S.classes.length) {
        box.innerHTML = `<div class="card empty"><h3>مرحباً ${esc(S.settings.teacher)} 👋</h3><p>ابدأ بإضافة قسمك الأول، ثم أضف التلاميذ أو استوردهم من ملف Excel.</p>
        <button class="btn" data-act="goto" data-r="classes">إضافة قسم</button> <button class="btn g" data-act="loadDemo">تحميل بيانات تجريبية</button></div>`; return;
      }
      const wk = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
      const absWeek = mark(S.absences, r => ids.has(r.studentId) && r.kind === 'absence' && r.date >= wk);
      const str = sid => new Set(S.diagnoses.filter(d => d.subj === sid && d.status !== 'overcome' && ids.has(d.studentId)).map(d => d.studentId)).size;
      const ben = new Set(S.supports.filter(g => true).flatMap(g => g.studentIds).filter(x => ids.has(x))).size;
      const imp = A.improvement(cid);
      const card = (v, t, c = '') => `<div class="stat ${c}"><b>${v}</b><span>${t}</span></div>`;
      box.innerHTML = `<div class="grid stats" style="margin-bottom:14px">
      ${card(cid === 'all' ? S.classes.length : 1, 'إجمالي الأقسام')}${card(st.length, 'إجمالي التلاميذ')}
      ${card(`${mark(st, s => s.gender === 'ذكر')} / ${mark(st, s => s.gender === 'أنثى')}`, 'ذكور / إناث', 'g')}
      ${card(absWeek, 'غيابات خلال الأسبوع', 'o')}
      ${S.settings.subjects.map(sb => card(str(sb.id), `المتعثرون في ${esc(sb.name.replace('اللغة ', ''))}`, 'r')).join('')}
      ${card(ben, 'المستفيدون من الدعم', 'g')}${card(imp == null ? '—' : imp + '%', 'نسبة التحسن بعد الدعم', 'g')}</div>
      <div class="grid g2">
      <div class="card"><h3>توزيع التلاميذ حسب الأقسام</h3><div class="chart-box"><canvas id="c1"></canvas></div></div>
      <div class="card"><h3>نتائج المواد (المعدل من 20)</h3><div class="chart-box"><canvas id="c2"></canvas></div></div>
      <div class="card"><h3>نسب الغياب</h3><div class="chart-box"><canvas id="c3"></canvas></div></div>
      <div class="card"><h3>الصعوبات الأكثر انتشاراً</h3><div class="chart-box"><canvas id="c4"></canvas></div></div>
      <div class="card" style="grid-column:1/-1"><h3>تطور مستوى التعلمات (نسبة التحصيل شهرياً)</h3><div class="chart-box"><canvas id="c5"></canvas></div></div></div>`;
      const cl = S.classes.filter(c => cid === 'all' || c.id === cid);
      A.chart('c1', 'bar', cl.map(c => c.name), [{ label: 'التلاميذ', data: cl.map(c => A.students(c.id).length) }]);
      const asm = S.assessments.filter(a => cid === 'all' || a.classId === cid);
      A.chart('c2', 'bar', S.settings.subjects.map(s => s.name), [{ label: 'المعدل /20', data: S.settings.subjects.map(s => { const m = avg(asm.filter(a => a.subj === s.id).flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20))); return m == null ? 0 : Math.round(m * 100) / 100; }) }], { scales: { y: { beginAtZero: true, max: 20 } } });
      const ab = S.absences.filter(r => ids.has(r.studentId));
      A.chart('c3', 'doughnut', ['غياب غير مبرر', 'غياب مبرر', 'تأخر', 'مغادرة مبكرة'], [{ data: [mark(ab, r => r.kind === 'absence' && !r.justified), mark(ab, r => r.kind === 'absence' && r.justified), mark(ab, r => r.kind === 'late'), mark(ab, r => r.kind === 'early')] }]);
      const dc = {}; S.diagnoses.filter(d => d.status !== 'overcome' && ids.has(d.studentId)).forEach(d => dc[d.diffId] = (dc[d.diffId] || 0) + 1);
      const top = Object.entries(dc).sort((a, b) => b[1] - a[1]).slice(0, 8);
      A.chart('c4', 'bar', top.map(t => A.diffLabel(t[0])), [{ label: 'عدد التلاميذ', data: top.map(t => t[1]) }], { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } });
      const months = [...new Set(asm.map(a => a.date.slice(0, 7)))].sort();
      A.chart('c5', 'line', months, S.settings.subjects.map(s => ({ label: s.name, tension: .3, data: months.map(m => { const v = avg(asm.filter(a => a.subj === s.id && a.date.startsWith(m)).flatMap(a => Object.values(a.scores).filter(x => x !== '' && x != null).map(x => x / a.scale * 100))); return v == null ? null : Math.round(v * 10) / 10; }) })), { scales: { y: { beginAtZero: true, max: 100 } } });
    }
  };
  ACT.loadDemo = () => { A.loadDemo(); A.save(); A.render(); A.toast('تم تحميل البيانات التجريبية'); };

  /* ================= الأقسام ================= */
  V.classes = {
    title: '🏫 الأقسام',
    render(box) {
      const S = A.S;
      box.innerHTML = `<div class="row"><button class="btn" data-act="classForm">➕ إضافة قسم</button></div>
      <div class="grid g2">${S.classes.map(c => {
        const st = A.students(c.id), ids = new Set(st.map(s => s.id));
        const asm = S.assessments.filter(a => a.classId === c.id);
        const m = avg(asm.flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20)));
        return `<div class="card"><h3>${esc(c.name)} ${A.curClass() === c.id ? '<span class="tag g">القسم الحالي</span>' : ''}</h3>
        <div class="mut">المستوى: ${LEVELS[c.level - 1] || ''} ابتدائي · السنة: ${esc(c.year)} ${c.group ? '· الشعبة: ' + esc(c.group) : ''}</div>
        <div class="grid stats" style="margin:10px 0"><div class="stat"><b>${st.length}${c.capacity ? ` / ${c.capacity}` : ''}</b><span>التلاميذ</span></div>
        <div class="stat o"><b>${mark(S.absences, r => ids.has(r.studentId) && r.kind === 'absence')}</b><span>الغيابات</span></div>
        <div class="stat g"><b>${r1(m)}</b><span>المعدل /20</span></div>
        <div class="stat r"><b>${new Set(S.diagnoses.filter(d => d.status !== 'overcome' && ids.has(d.studentId)).map(d => d.studentId)).size}</b><span>متعثرون</span></div></div>
        <div class="row"><button class="btn sm" data-act="openClass" data-id="${c.id}">فتح القسم</button><button class="btn sm l" data-act="classForm" data-id="${c.id}">تعديل</button><button class="btn sm r" data-act="delClass" data-id="${c.id}">حذف</button></div></div>`;
      }).join('') || '<div class="card empty">لا توجد أقسام بعد. أضف قسمك الأول.</div>'}</div>`;
    }
  };
  ACT.openClass = el => { A.S.settings.cur = el.dataset.id; A.save('settings'); A.go('students'); A.render(); };
  ACT.classForm = el => {
    const c = el.dataset.id ? A.cls(el.dataset.id) : { name: '', level: 1, year: A.S.settings.year, group: '', capacity: '' };
    A.modal(`<h3>${c.id ? 'تعديل القسم' : 'إضافة قسم'}</h3><form id="cf"><div class="f2">
    <label class="f"><span>اسم القسم</span><input name="name" required value="${esc(c.name)}" placeholder="مثال: الثالث أ"></label>
    <label class="f"><span>المستوى الدراسي</span><select name="level">${LEVELS.map((l, i) => `<option value="${i + 1}" ${c.level == i + 1 ? 'selected' : ''}>${l} ابتدائي</option>`).join('')}</select></label>
    <label class="f"><span>السنة الدراسية</span><input name="year" value="${esc(c.year)}"></label>
    <label class="f"><span>الشعبة / المجموعة (اختياري)</span><input name="group" value="${esc(c.group || '')}"></label>
    <label class="f"><span>عدد التلاميذ المتوقع</span><input type="number" name="capacity" min="0" value="${c.capacity || ''}"></label></div>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#cf').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); A.upsert('classes', { id: c.id || uid(), ...f, level: +f.level, capacity: +f.capacity || 0 }).then(() => { if (A.S.settings.cur === 'all' && !c.id && A.S.classes.length === 1) A.S.settings.cur = A.S.classes[0].id; A.save('settings'); A.closeModal(); A.render(); }); };
  };
  ACT.delClass = el => {
    const c = A.cls(el.dataset.id), n = A.students(c.id).length;
    A.confirm(`سيتم حذف القسم «${c.name}» مع ${n} تلميذ وكل سجلاتهم (غياب، سلوك، نتائج، تشخيص). يمكنك التراجع مباشرة بعد الحذف.`, () => A.removeWithUndo('القسم', () => {
      A.students(c.id).forEach(s => A.removeStudentData(s.id));
      A.S.classes = A.S.classes.filter(x => x.id !== c.id);
      A.S.assessments = A.S.assessments.filter(a => a.classId !== c.id);
      A.S.supports = A.S.supports.filter(g => g.classId !== c.id);
      if (A.S.settings.cur === c.id) A.S.settings.cur = 'all';
    }), 'حذف القسم');
  };

  /* ================= التلاميذ ================= */
  let sf = { q: '', status: '', gender: '' };
  V.students = {
    title: '👩‍🎓 التلاميذ',
    render(box) {
      box.innerHTML = `<div class="card"><div class="row"><button class="btn" data-act="stuForm">➕ إضافة تلميذ</button><button class="btn g" data-act="importForm">📥 استيراد من Excel</button><button class="btn l" data-act="stuExport">📤 تصدير اللائحة</button></div>
      <div class="row"><input id="sq" placeholder="🔎 بحث بالاسم أو رقم مسار أو ولي الأمر" value="${esc(sf.q)}">
      <select id="ss"><option value="">كل الوضعيات</option>${STATUS.map(s => `<option ${sf.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <select id="sg"><option value="">الجنسان</option><option ${sf.gender === 'ذكر' ? 'selected' : ''}>ذكر</option><option ${sf.gender === 'أنثى' ? 'selected' : ''}>أنثى</option></select></div>
      <div id="stl"></div></div>`;
      const draw = () => {
        const q = sf.q.trim();
        const list = A.students().filter(s => (!q || [s.name, s.massar, s.guardian].some(x => (x || '').includes(q))) && (!sf.status || s.status === sf.status) && (!sf.gender || s.gender === sf.gender));
        $('#stl').innerHTML = `<div class="mut" style="margin-bottom:6px">${list.length} تلميذ</div>` + A.table(['الاسم', 'الجنس', 'القسم', 'ولي الأمر', 'الهاتف', 'الوضعية', ''],
          list.map(s => [`<a href="#" data-act="profileStu" data-id="${s.id}">${A.avatar(s)}${esc(s.name)}</a>`, s.gender, esc(A.clsName(s.classId)), esc(s.guardian), `<span dir="ltr">${esc(s.phone)}</span>`, `<span class="tag ${s.status === 'منتظم' ? 'g' : 'o'}">${esc(s.status)}</span>`,
          `<button class="btn sm l" data-act="profileStu" data-id="${s.id}" title="الملف">👁️</button> <button class="btn sm l" data-act="stuForm" data-id="${s.id}" title="تعديل">✏️</button> <button class="btn sm g" data-act="waMenu" data-id="${s.id}" title="WhatsApp">WhatsApp</button> <button class="btn sm r" data-act="delStu" data-id="${s.id}" title="حذف">🗑️</button>`]));
      };
      draw();
      $('#sq').oninput = e => { sf.q = e.target.value; draw(); };
      $('#ss').onchange = e => { sf.status = e.target.value; draw(); };
      $('#sg').onchange = e => { sf.gender = e.target.value; draw(); };
    }
  };
  ACT.stuForm = el => {
    if (!A.S.classes.length) { A.toast('أضف قسماً أولاً'); return; }
    const cur = A.curClass();
    const s = el.dataset.id ? A.stu(el.dataset.id) : { name: '', gender: 'ذكر', birth: '', massar: '', classId: cur === 'all' ? A.S.classes[0].id : cur, guardian: '', phone: '', notes: '', status: 'منتظم', photo: '' };
    A.modal(`<h3>${s.id ? 'تعديل تلميذ' : 'إضافة تلميذ'}</h3><form id="sfm"><div class="f2">
    <label class="f"><span>الاسم الكامل</span><input name="name" required value="${esc(s.name)}"></label>
    <label class="f"><span>الجنس</span><select name="gender"><option ${s.gender === 'ذكر' ? 'selected' : ''}>ذكر</option><option ${s.gender === 'أنثى' ? 'selected' : ''}>أنثى</option></select></label>
    <label class="f"><span>تاريخ الازدياد</span><input type="date" name="birth" value="${s.birth || ''}"></label>
    <label class="f"><span>رقم مسار</span><input name="massar" value="${esc(s.massar || '')}" dir="ltr"></label>
    <label class="f"><span>القسم</span><select name="classId" required>${A.classOptions(s.classId)}</select></label>
    <label class="f"><span>الوضعية الدراسية</span><select name="status">${STATUS.map(x => `<option ${s.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="f"><span>اسم ولي الأمر</span><input name="guardian" value="${esc(s.guardian || '')}"></label>
    <label class="f"><span>هاتف ولي الأمر</span><input name="phone" dir="ltr" inputmode="tel" value="${esc(s.phone || '')}"></label></div>
    <label class="f"><span>ملاحظات تربوية</span><textarea name="notes">${esc(s.notes || '')}</textarea></label>
    <label class="f"><span>صورة التلميذ (اختياري)</span><input type="file" id="sph" accept="image/*"></label>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#sfm').onsubmit = async e => {
      e.preventDefault(); const f = A.formData(e.target); const file = $('#sph').files[0];
      const photo = file ? await A.imgResize(file) : s.photo;
      await A.upsert('students', { ...s, id: s.id || uid(), ...f, photo }); A.closeModal(); A.render(); A.toast('تم الحفظ');
    };
  };
  ACT.delStu = el => { const s = A.stu(el.dataset.id); A.confirm(`حذف التلميذ «${s.name}» وكل سجلاته؟ (يمكن التراجع بعد الحذف)`, () => A.removeWithUndo('التلميذ', () => A.removeStudentData(s.id)), 'حذف'); };

  /* استيراد Excel */
  const HEAD = { name: ['الاسم الكامل', 'الاسم', 'اسم التلميذ', 'name'], gender: ['الجنس'], birth: ['تاريخ الازدياد', 'تاريخ الميلاد'], massar: ['رقم مسار', 'مسار'], guardian: ['اسم ولي الأمر', 'ولي الأمر'], phone: ['رقم هاتف ولي الأمر', 'هاتف ولي الأمر', 'الهاتف', 'رقم الهاتف'], notes: ['ملاحظات تربوية', 'ملاحظات'], status: ['الوضعية الدراسية', 'الوضعية'], cls: ['القسم'] };
  const toIso = v => {
    if (v instanceof Date && !isNaN(v)) return new Date(v.getTime() + 12 * 36e5).toISOString().slice(0, 10);
    const t = String(v || '').trim(); let m;
    if ((m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/))) return `${m[3]}-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`;
    if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
    return '';
  };
  const normGender = g => { g = String(g || '').trim(); return /^(أ|ا|ف|f|F)/.test(g) ? 'أنثى' : 'ذكر'; };
  ACT.importForm = () => {
    if (!A.S.classes.length) { A.toast('أضف قسماً أولاً'); return; }
    A.modal(`<h3>استيراد التلاميذ من Excel</h3><p class="mut">الأعمدة المقبولة: الاسم الكامل، الجنس، تاريخ الازدياد، رقم مسار، اسم ولي الأمر، رقم هاتف ولي الأمر، ملاحظات تربوية، الوضعية الدراسية، القسم (اختياري).</p>
    <label class="f"><span>القسم الافتراضي للتلاميذ المستوردين</span><select id="impc">${A.classOptions(A.curClass() === 'all' ? A.S.classes[0].id : A.curClass())}</select></label>
    <label class="f"><span>ملف Excel أو CSV</span><input type="file" id="impf" accept=".xlsx,.xls,.csv"></label>
    <div id="impprev"></div><div class="foot"><button class="btn g" id="impgo" disabled>استيراد</button><button class="btn l" data-act="stuTemplate">تنزيل نموذج جاهز</button><button class="btn l" data-act="closeModal">إلغاء</button></div>`);
    let rows = [];
    $('#impf').onchange = async e => {
      try {
        const buf = await A.readFile(e.target.files[0], 'buffer'); const wb = XLSX.read(buf, { type: 'array', cellDates: true });
        const js = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
        rows = js.map(r => {
          const o = {}; for (const k in HEAD) { const col = Object.keys(r).find(c => HEAD[k].includes(String(c).trim())); o[k] = col ? r[col] : ''; } return o;
        }).filter(o => String(o.name).trim());
        $('#impprev').innerHTML = `<p><b>${rows.length}</b> تلميذ جاهز للاستيراد.</p>` + A.table(['الاسم', 'الجنس', 'مسار', 'ولي الأمر'], rows.slice(0, 5).map(o => [esc(o.name), esc(normGender(o.gender)), esc(o.massar), esc(o.guardian)])) + (rows.length > 5 ? '<div class="mut">… (أول 5 أسطر)</div>' : '');
        $('#impgo').disabled = !rows.length;
      } catch (err) { $('#impprev').innerHTML = `<p class="err">تعذرت قراءة الملف: ${esc(err.message)}</p>`; }
    };
    $('#impgo').onclick = () => {
      const def = $('#impc').value;
      rows.forEach(o => {
        const byName = A.S.classes.find(c => c.name === String(o.cls).trim());
        A.S.students.push({ id: uid(), name: String(o.name).trim(), gender: normGender(o.gender), birth: toIso(o.birth), massar: String(o.massar || '').trim(), classId: byName ? byName.id : def, guardian: String(o.guardian || '').trim(), phone: String(o.phone || '').trim(), notes: String(o.notes || '').trim(), status: STATUS.includes(String(o.status).trim()) ? String(o.status).trim() : 'منتظم', photo: '' });
      });
      A.save('students'); A.closeModal(); A.render(); A.toast(`تم استيراد ${rows.length} تلميذ`);
    };
  };
  ACT.stuTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([['الاسم الكامل', 'الجنس', 'تاريخ الازدياد', 'رقم مسار', 'اسم ولي الأمر', 'رقم هاتف ولي الأمر', 'ملاحظات تربوية', 'الوضعية الدراسية'], ['محمد أمين العلوي', 'ذكر', '15/03/2017', 'R123456789', 'عبد الله العلوي', '0612345678', '', 'منتظم']]);
    ws['!cols'] = Array(8).fill({ wch: 20 }); const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, ws, 'التلاميذ');
    XLSX.writeFile(wb, 'نموذج_لائحة_التلاميذ.xlsx');
  };
  ACT.stuExport = () => {
    const rows = A.students().map(s => ({ 'الاسم الكامل': s.name, 'الجنس': s.gender, 'تاريخ الازدياد': fd(s.birth), 'رقم مسار': s.massar, 'القسم': A.clsName(s.classId), 'اسم ولي الأمر': s.guardian, 'رقم هاتف ولي الأمر': s.phone, 'الوضعية الدراسية': s.status, 'ملاحظات تربوية': s.notes }));
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'التلاميذ'); XLSX.writeFile(wb, 'لائحة_التلاميذ.xlsx');
  };

  /* الملف الشخصي للتلميذ */
  ACT.profileStu = el => {
    const d = A.sd(el.dataset.id), s = d.s, S = A.S;
    const subjAvg = S.settings.subjects.map(sb => { const g = d.grades.filter(x => x.a.subj === sb.id); return [esc(sb.name), g.length, g.length ? r1(avg(g.map(x => x.pct)) / 5) + ' /20' : '—']; });
    const ab = d.abs;
    A.modal(`<h3>${A.avatar(s)} ${esc(s.name)}</h3>
    <div class="f2" style="font-size:14px"><div>🏫 ${esc(A.clsName(s.classId))}</div><div>⚧ ${s.gender}</div><div>🎂 ${fd(s.birth) || '—'}</div><div>🆔 ${esc(s.massar) || '—'}</div><div>👪 ${esc(s.guardian) || '—'}</div><div>📞 <span dir="ltr">${esc(s.phone) || '—'}</span></div><div>الوضعية: ${esc(s.status)}</div></div>
    ${s.notes ? `<p class="mut">📝 ${esc(s.notes)}</p>` : ''}
    <div class="grid stats" style="margin:10px 0"><div class="stat o"><b>${mark(ab, r => r.kind === 'absence' && !r.justified)}</b><span>غياب غير مبرر</span></div><div class="stat"><b>${mark(ab, r => r.kind === 'absence' && r.justified)}</b><span>غياب مبرر</span></div><div class="stat"><b>${mark(ab, r => r.kind === 'late')}</b><span>تأخرات</span></div>
    <div class="stat g"><b>${d.pts}</b><span>نقاط السلوك · ${A.behLabel(d.pts)}</span></div></div>
    <h3>النتائج</h3>${A.table(['المادة', 'عدد التقويمات', 'المعدل'], subjAvg)}
    <h3 style="margin-top:12px">الصعوبات المشخصة</h3><div>${d.diag.length ? d.diag.map(x => `<span class="tag ${x.status === 'overcome' ? 'g' : x.level === 'severe' ? 'r' : 'o'}">${esc(A.subj(x.subj))}: ${esc(A.diffLabel(x.diffId))} (${A.levelName(x.level)})${x.status === 'overcome' ? ' ✔ تم تجاوزها' : ''}</span>`).join('') : '<span class="mut">لا توجد صعوبات مسجلة</span>'}</div>
    <h3 style="margin-top:12px">الدعم</h3><div>${d.groups.length ? d.groups.map(g => { const p = A.numv(g.pre?.[s.id]), q = A.numv(g.post?.[s.id]); return `<span class="tag g">${esc(g.name)}${p != null && q != null ? ` · قبل ${p} ← بعد ${q}` : ''}</span>`; }).join('') : '<span class="mut">غير مدرج في مجموعة دعم</span>'}</div>
    <div class="foot"><button class="btn" data-act="repStu" data-id="${s.id}" data-fmt="pdf">📄 تقرير PDF</button><button class="btn l" data-act="repStu" data-id="${s.id}" data-fmt="docx">Word</button><button class="btn l" data-act="repStu" data-id="${s.id}" data-fmt="xlsx">Excel</button><button class="btn g" data-act="waMenu" data-id="${s.id}">WhatsApp</button><button class="btn l" data-act="stuForm" data-id="${s.id}">✏️ تعديل</button></div>`, true);
  };

  /* ================= الغياب ================= */
  let absTab = 'rec', absSt = { date: today(), session: SESSIONS[0], cls: null };
  V.absences = {
    title: '🗓️ الغياب والمواظبة',
    render(box) {
      if (!A.S.classes.length) { box.innerHTML = '<div class="card empty">أضف قسماً وتلاميذ أولاً.</div>'; return; }
      box.innerHTML = `<div class="tabs"><button data-act="absTab" data-t="rec" class="${absTab === 'rec' ? 'on' : ''}">تسجيل الغياب</button><button data-act="absTab" data-t="log" class="${absTab === 'log' ? 'on' : ''}">السجل والإحصائيات</button></div><div id="abody"></div>`;
      absTab === 'rec' ? absRecord() : absLog();
    }
  };
  ACT.absTab = el => { absTab = el.dataset.t; A.render(); };
  const absRecord = () => {
    const cur = A.curClass(); if (!absSt.cls || !A.cls(absSt.cls)) absSt.cls = cur === 'all' ? A.S.classes[0].id : cur; else if (cur !== 'all') absSt.cls = cur;
    $('#abody').innerHTML = `<div class="card"><div class="row"><label class="f"><span>القسم</span><select id="ac">${A.classOptions(absSt.cls)}</select></label>
    <label class="f"><span>التاريخ</span><input type="date" id="ad" value="${absSt.date}"></label>
    <label class="f"><span>الحصة</span><select id="as">${SESSIONS.map(x => `<option ${x === absSt.session ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <div class="row"><button class="btn l" id="allp">✅ الكل حاضر</button></div><div id="alist"></div><div class="foot"><button class="btn g" id="asave">💾 حفظ التسجيل</button></div></div>`;
    const draw = () => {
      const st = A.students(absSt.cls).filter(s => s.status !== 'منتقل' && s.status !== 'منقطع');
      const ex = {}; A.S.absences.filter(r => r.date === absSt.date && r.session === absSt.session).forEach(r => ex[r.studentId] = r);
      $('#alist').innerHTML = A.table(['التلميذ', 'الحالة', 'ملاحظة'], st.map(s => {
        const r = ex[s.id]; const v = !r ? 'p' : r.kind === 'absence' ? (r.justified ? 'aj' : 'au') : r.kind === 'late' ? 'l' : 'e';
        const opt = (val, lab, cl = '') => `<label class="${cl}"><input type="radio" name="st_${s.id}" value="${val}" ${v === val ? 'checked' : ''}><span>${lab}</span></label>`;
        return [`${A.avatar(s)}${esc(s.name)}`, `<div class="seg">${opt('p', 'حاضر', 'gr')}${opt('au', 'غائب', 'rd')}${opt('aj', 'غياب مبرر', 'or')}${opt('l', 'متأخر', 'or')}${opt('e', 'غادر', 'or')}</div>`, `<input name="nt_${s.id}" value="${esc(r?.note || '')}" placeholder="ملاحظة">`];
      }));
    };
    draw();
    $('#ac').onchange = e => { absSt.cls = e.target.value; draw(); }; $('#ad').onchange = e => { absSt.date = e.target.value; draw(); }; $('#as').onchange = e => { absSt.session = e.target.value; draw(); };
    $('#allp').onclick = () => document.querySelectorAll('#alist input[type=radio][value=p]').forEach(i => i.checked = true);
    $('#asave').onclick = () => {
      const st = A.students(absSt.cls).filter(s => s.status !== 'منتقل' && s.status !== 'منقطع'), ids = new Set(st.map(s => s.id));
      A.S.absences = A.S.absences.filter(r => !(r.date === absSt.date && r.session === absSt.session && ids.has(r.studentId)));
      let n = 0;
      st.forEach(s => {
        const v = (document.querySelector(`input[name=st_${s.id}]:checked`) || {}).value || 'p'; if (v === 'p') return;
        const note = document.querySelector(`input[name=nt_${s.id}]`).value;
        A.S.absences.push({ id: uid(), studentId: s.id, date: absSt.date, session: absSt.session, kind: v === 'l' ? 'late' : v === 'e' ? 'early' : 'absence', justified: v === 'aj', note }); n++;
      });
      A.save('absences'); A.toast(`تم الحفظ — ${n} حالة غير حاضر`);
    };
  };
  let alog = { month: today().slice(0, 7), sid: '', kind: '' };
  const absLog = () => {
    const S = A.S, ids = A.sids(), all = S.absences.filter(r => ids.has(r.studentId));
    const list = all.filter(r => (!alog.month || r.date.startsWith(alog.month)) && (!alog.sid || r.studentId === alog.sid) && (!alog.kind || (alog.kind === 'aj' ? r.kind === 'absence' && r.justified : alog.kind === 'au' ? r.kind === 'absence' && !r.justified : r.kind === alog.kind))).sort((a, b) => b.date.localeCompare(a.date));
    const y = (alog.month || today()).slice(0, 4);
    const per = {}; all.filter(r => r.kind === 'absence').forEach(r => per[r.studentId] = (per[r.studentId] || 0) + 1);
    const top = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 10);
    $('#abody').innerHTML = `<div class="card"><div class="row"><label class="f"><span>الشهر</span><input type="month" id="lm" value="${alog.month}"></label>
    <label class="f"><span>التلميذ</span><select id="ls"><option value="">الكل</option>${A.stuOptions('all' === A.curClass() ? 'all' : A.curClass(), alog.sid)}</select></label>
    <label class="f"><span>النوع</span><select id="lk"><option value="">الكل</option><option value="au" ${alog.kind === 'au' ? 'selected' : ''}>غياب غير مبرر</option><option value="aj" ${alog.kind === 'aj' ? 'selected' : ''}>غياب مبرر</option><option value="late" ${alog.kind === 'late' ? 'selected' : ''}>تأخر</option><option value="early" ${alog.kind === 'early' ? 'selected' : ''}>مغادرة</option></select></label>
    <button class="btn l" data-act="absExport">📤 Excel</button></div>
    <div class="grid stats" style="margin-bottom:10px"><div class="stat o"><b>${mark(list, r => r.kind === 'absence' && !r.justified)}</b><span>غير مبرر</span></div><div class="stat"><b>${mark(list, r => r.kind === 'absence' && r.justified)}</b><span>مبرر</span></div><div class="stat"><b>${mark(list, r => r.kind === 'late')}</b><span>تأخرات</span></div><div class="stat"><b>${mark(list, r => r.kind === 'early')}</b><span>مغادرات</span></div></div>
    ${A.table(['التاريخ', 'التلميذ', 'الحصة', 'النوع', 'ملاحظة', ''], list.map(r => [fd(r.date), esc(A.stuName(r.studentId)), esc(r.session), `<span class="tag ${r.kind === 'absence' && !r.justified ? 'r' : 'o'}">${KIND[r.kind]}${r.kind === 'absence' ? (r.justified ? ' (مبرر)' : ' (غير مبرر)') : ''}</span>`, esc(r.note), `<button class="btn sm g" data-act="waAbs" data-id="${r.id}">WhatsApp</button> <button class="btn sm r" data-act="delAbs" data-id="${r.id}">🗑️</button>`]))}</div>
    <div class="grid g2"><div class="card"><h3>الغيابات الشهرية خلال ${y}</h3><div class="chart-box"><canvas id="ac1"></canvas></div></div>
    <div class="card"><h3>التلاميذ الأكثر غياباً</h3>${A.table(['التلميذ', 'القسم', 'الغيابات'], top.map(([k, v]) => [`<a href="#" data-act="profileStu" data-id="${k}">${esc(A.stuName(k))}</a>`, esc(A.clsName((A.stu(k) || {}).classId)), v]))}</div></div>`;
    const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
    A.chart('ac1', 'bar', MN, [{ label: 'غير مبرر', data: MN.map((_, i) => mark(all, r => r.kind === 'absence' && !r.justified && r.date.startsWith(`${y}-${String(i + 1).padStart(2, '0')}`))) }, { label: 'مبرر', data: MN.map((_, i) => mark(all, r => r.kind === 'absence' && r.justified && r.date.startsWith(`${y}-${String(i + 1).padStart(2, '0')}`))) }], { scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } } } });
    $('#lm').onchange = e => { alog.month = e.target.value; A.render(); }; $('#ls').onchange = e => { alog.sid = e.target.value; A.render(); }; $('#lk').onchange = e => { alog.kind = e.target.value; A.render(); };
  };
  ACT.delAbs = el => { A.S.absences = A.S.absences.filter(r => r.id !== el.dataset.id); A.save('absences'); A.render(); A.toast('تم الحذف'); };
  ACT.absExport = () => {
    const ids = A.sids(); const rows = A.S.absences.filter(r => ids.has(r.studentId)).sort((a, b) => a.date.localeCompare(b.date)).map(r => ({ 'التاريخ': fd(r.date), 'التلميذ': A.stuName(r.studentId), 'القسم': A.clsName((A.stu(r.studentId) || {}).classId), 'الحصة': r.session, 'النوع': KIND[r.kind], 'مبرر': r.kind === 'absence' ? (r.justified ? 'نعم' : 'لا') : '', 'ملاحظة': r.note }));
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'الغياب'); XLSX.writeFile(wb, 'سجل_الغياب.xlsx');
  };

  /* ================= السلوك ================= */
  let bf = { sid: '' };
  V.behavior = {
    title: '⭐ السلوك والحياة المدرسية',
    render(box) {
      const S = A.S, st = A.students(), ids = new Set(st.map(s => s.id));
      const recs = S.behaviors.filter(r => ids.has(r.studentId)).sort((a, b) => b.date.localeCompare(a.date));
      const sum = st.map(s => { const r = recs.filter(x => x.studentId === s.id); const p = r.reduce((a, x) => a + (+x.points || 0), 0); return { s, p, pos: mark(r, x => x.points > 0), neg: mark(r, x => x.points < 0), n: r.length }; }).sort((a, b) => b.p - a.p);
      box.innerHTML = `<div class="row"><button class="btn" data-act="behForm">➕ تسجيل ملاحظة سلوكية</button></div>
      <div class="grid g2"><div class="card"><h3>ملخص نقاط السلوك</h3>${A.table(['التلميذ', 'النقاط', 'المؤشر', 'إيجابي', 'يستدعي مواكبة', ''], sum.map(x => [`<a href="#" data-act="profileStu" data-id="${x.s.id}">${esc(x.s.name)}</a>`, `<b>${x.p}</b>`, `<span class="tag ${x.p >= 4 ? 'g' : x.p >= 0 ? '' : 'r'}">${A.behLabel(x.p)}</span>`, x.pos, x.neg, `<button class="btn sm l" data-act="behForm" data-sid="${x.s.id}">＋</button> <button class="btn sm l" data-act="repStu" data-id="${x.s.id}" data-fmt="pdf">تقرير</button>`]))}</div>
      <div class="card"><h3>آخر التسجيلات</h3>${A.table(['التاريخ', 'التلميذ', 'النوع', 'النقاط', 'ملاحظة', ''], recs.slice(0, 60).map(r => [fd(r.date), esc(A.stuName(r.studentId)), esc((S.settings.btypes.find(t => t.id === r.type) || {}).label || r.type), `<span class="tag ${r.points >= 0 ? 'g' : 'r'}">${r.points > 0 ? '+' : ''}${r.points}</span>`, esc(r.note), `<button class="btn sm r" data-act="delBeh" data-id="${r.id}">🗑️</button>`]))}</div></div>`;
    }
  };
  ACT.behForm = el => {
    const st = A.students(); if (!st.length) { A.toast('لا يوجد تلاميذ'); return; }
    const bt = A.S.settings.btypes;
    A.modal(`<h3>تسجيل ملاحظة سلوكية</h3><form id="bf"><div class="f2">
    <label class="f"><span>التلميذ</span><select name="studentId" required>${A.stuOptions(A.curClass(), el.dataset.sid)}</select></label>
    <label class="f"><span>التاريخ</span><input type="date" name="date" value="${today()}" required></label>
    <label class="f"><span>نوع الملاحظة</span><select name="type" id="btp">${bt.map(t => `<option value="${t.id}">${esc(t.label)}</option>`).join('')}</select></label>
    <label class="f"><span>النقاط (موجبة أو سالبة)</span><input type="number" name="points" id="bpt" value="${bt[0].pts}" required></label></div>
    <label class="f"><span>ملاحظة / وصف الحادثة</span><textarea name="note"></textarea></label>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#btp').onchange = e => $('#bpt').value = (bt.find(t => t.id === e.target.value) || {}).pts;
    $('#bf').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); A.S.behaviors.push({ id: uid(), ...f, points: +f.points }); A.save('behaviors'); A.closeModal(); A.render(); A.toast('تم التسجيل'); };
  };
  ACT.delBeh = el => { A.S.behaviors = A.S.behaviors.filter(r => r.id !== el.dataset.id); A.save('behaviors'); A.render(); A.toast('تم الحذف'); };
})();
