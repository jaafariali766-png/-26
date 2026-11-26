/* مركز التقارير، التصدير (PDF/DOCX/XLSX)، WhatsApp */
(() => {
  const A = App, { $, esc, uid, today, fd, num, avg, r1, pc } = A;
  const V = A.views, ACT = A.acts;
  const mark = (arr, f) => arr.filter(f).length;
  const KIND = { absence: 'غياب', late: 'تأخر', early: 'مغادرة مبكرة' };
  const LV = { simple: 'بسيطة', mid: 'متوسطة', severe: 'شديدة' };
  const ev = d => d.status === 'overcome' ? 'تم تجاوزها' : 'قائمة';

  /* ---------- نماذج التقارير ---------- */
  const clsLabel = cid => cid === 'all' ? 'كل الأقسام' : A.clsName(cid);
  const lvlLabel = cid => { const L = cid === 'all' ? [...new Set(A.S.classes.map(c => c.level))] : [(A.cls(cid) || {}).level]; return L.filter(Boolean).sort().map(l => (A.LEVELS[l - 1] || '') + ' ابتدائي').join(' / ') || '—'; };
  const baseMeta = (cid, extra = []) => [['الأستاذ', A.S.settings.teacher || '—'], ['المؤسسة', A.S.settings.school || '—'], ['المستوى', lvlLabel(cid)], ['القسم', clsLabel(cid)], ['السنة الدراسية', A.S.settings.year], ['تاريخ الإعداد', fd(today())], ...extra];
  const inR = r => d => (!r.from || d >= r.from) && (!r.to || d <= r.to);
  const avg20 = (sid, subj, inRange = () => true) => avg(A.sd(sid).grades.filter(x => (!subj || x.a.subj === subj) && inRange(x.a.date)).map(x => x.pct / 5));

  const B = {};
  B.student = (sid) => {
    const d = A.sd(sid), s = d.s, S = A.S, cid = s.classId;
    const dates = [...new Set(d.grades.map(g => g.a.date))].sort();
    const gAvg = avg(d.grades.map(g => g.pct / 5));
    return {
      title: `تقرير فردي: ${s.name}`, meta: baseMeta(cid, [['التلميذ', s.name]]),
      kpis: [['غيابات غير مبررة', mark(d.abs, r => r.kind === 'absence' && !r.justified)], ['غيابات مبررة', mark(d.abs, r => r.kind === 'absence' && r.justified)], ['تأخرات', mark(d.abs, r => r.kind === 'late')], ['نقاط السلوك', `${d.pts} (${A.behLabel(d.pts)})`], ['المعدل العام /20', r1(gAvg)]],
      sections: [
        { h: 'معلومات التلميذ', head: ['البيان', 'القيمة'], rows: [['الاسم الكامل', s.name], ['الجنس', s.gender], ['تاريخ الازدياد', fd(s.birth)], ['رقم مسار', s.massar], ['القسم', A.clsName(cid)], ['ولي الأمر', s.guardian], ['هاتف ولي الأمر', s.phone], ['الوضعية الدراسية', s.status], ['ملاحظات تربوية', s.notes]] },
        { h: 'النتائج الدراسية', head: ['التاريخ', 'التقويم', 'المادة', 'النقطة', 'السلم', 'النسبة %'], rows: d.grades.map(g => [fd(g.a.date), g.a.title, A.subj(g.a.subj), g.v, g.a.scale, r1(g.pct)]), chart: d.grades.length ? { type: 'line', labels: dates.map(fd), datasets: S.settings.subjects.map(sb => ({ label: sb.name, spanGaps: true, tension: .3, data: dates.map(dt => { const g = d.grades.find(x => x.a.date === dt && x.a.subj === sb.id); return g ? Math.round(g.pct) : null; }) })), opts: { scales: { y: { beginAtZero: true, max: 100 } } } } : null },
        { h: 'الغياب والمواظبة', head: ['التاريخ', 'الحصة', 'النوع', 'مبرر', 'ملاحظة'], rows: d.abs.sort((a, b) => b.date.localeCompare(a.date)).map(r => [fd(r.date), r.session, KIND[r.kind], r.kind === 'absence' ? (r.justified ? 'نعم' : 'لا') : '', r.note]) },
        { h: 'السلوك والحياة المدرسية', head: ['التاريخ', 'النوع', 'النقاط', 'ملاحظة'], rows: d.beh.sort((a, b) => b.date.localeCompare(a.date)).map(r => [fd(r.date), (S.settings.btypes.find(t => t.id === r.type) || {}).label || r.type, r.points, r.note]) },
        { h: 'صعوبات التعلم المشخصة', head: ['المادة', 'الصعوبة', 'الدرجة', 'تاريخ التشخيص', 'الكفاية المستهدفة', 'الحالة'], rows: d.diag.map(x => [A.subj(x.subj), A.diffLabel(x.diffId), LV[x.level], fd(x.date), x.target, ev(x)]) },
        { h: 'الدعم التربوي', head: ['المجموعة', 'المادة', 'قبلي', 'بعدي', 'التطور'], rows: d.groups.map(g => { const p = A.numv(g.pre?.[sid]), q = A.numv(g.post?.[sid]); return [g.name, A.subj(g.subj), p ?? '—', q ?? '—', p != null && q != null ? r1((q - p) / g.scale * 100) + ' نقطة مئوية' : '—']; }) }
      ]
    };
  };
  B.cls = (cid) => {
    const S = A.S, st = A.students(cid), ids = new Set(st.map(s => s.id)), sb = S.settings.subjects;
    const asm = S.assessments.filter(a => cid === 'all' || a.classId === cid), stat = asm.map(a => A.scoreStats(a));
    const allp = asm.flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale));
    const ab = S.absences.filter(r => ids.has(r.studentId));
    const D = A.diagData(cid);
    return {
      title: `تقرير شامل عن القسم: ${clsLabel(cid)}`, meta: baseMeta(cid),
      kpis: [['التلاميذ', st.length], ['ذكور / إناث', `${mark(st, s => s.gender === 'ذكر')} / ${mark(st, s => s.gender === 'أنثى')}`], ['المعدل العام /20', r1(avg(allp) == null ? null : avg(allp) * 20)], ['الغيابات', mark(ab, r => r.kind === 'absence')], ['متعثرون', new Set(S.diagnoses.filter(d => d.status !== 'overcome' && ids.has(d.studentId)).map(d => d.studentId)).size]],
      sections: [
        { h: 'لائحة التلاميذ ومؤشراتهم', head: ['#', 'التلميذ', 'الجنس', 'الغياب', 'التأخر', 'نقاط السلوك', ...sb.map(x => 'معدل ' + x.name + ' /20'), 'صعوبات قائمة'], rows: st.map((s, i) => { const d = A.sd(s.id); return [i + 1, s.name, s.gender, mark(d.abs, r => r.kind === 'absence'), mark(d.abs, r => r.kind === 'late'), d.pts, ...sb.map(x => r1(avg20(s.id, x.id))), mark(d.diag, x => x.status !== 'overcome')]; }) },
        { h: 'نتائج المواد', head: ['المادة', 'عدد التقويمات', 'المعدل /20', 'نسبة النجاح %'], rows: sb.map(x => { const as = asm.filter(a => a.subj === x.id), ss = as.map(a => A.scoreStats(a)); const tot = ss.reduce((p, c) => p + c.n, 0), ok = ss.reduce((p, c) => p + c.ok, 0); const m = avg(as.flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20))); return [x.name, as.length, r1(m), tot ? pc(ok, tot) : '—']; }), chart: { type: 'bar', labels: sb.map(x => x.name), datasets: [{ label: 'المعدل /20', data: sb.map(x => Math.round((avg(asm.filter(a => a.subj === x.id).flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20))) || 0) * 100) / 100) }], opts: { scales: { y: { beginAtZero: true, max: 20 } } } } },
        { h: 'أكثر الصعوبات انتشاراً', head: ['الصعوبة', 'المادة', 'التلاميذ', 'النسبة %'], rows: D.prev.slice(0, 10).map(p => [A.diffLabel(p.id), A.subj(p.subj), p.n, p.pct]) }
      ]
    };
  };
  B.abs = (cid, r) => {
    const S = A.S, st = A.students(cid), ids = new Set(st.map(s => s.id)), f = inR(r), recs = S.absences.filter(x => ids.has(x.studentId) && f(x.date));
    const per = st.map(s => { const x = recs.filter(q => q.studentId === s.id); return { s, u: mark(x, q => q.kind === 'absence' && !q.justified), j: mark(x, q => q.kind === 'absence' && q.justified), l: mark(x, q => q.kind === 'late'), e: mark(x, q => q.kind === 'early') }; }).sort((a, b) => (b.u + b.j) - (a.u + a.j));
    const months = [...new Set(recs.map(x => x.date.slice(0, 7)))].sort();
    return {
      title: 'تقرير الغياب والمواظبة', meta: baseMeta(cid, [['الفترة', periodLbl(r)]]),
      kpis: [['غير مبرر', mark(recs, x => x.kind === 'absence' && !x.justified)], ['مبرر', mark(recs, x => x.kind === 'absence' && x.justified)], ['تأخرات', mark(recs, x => x.kind === 'late')], ['مغادرات', mark(recs, x => x.kind === 'early')]],
      sections: [
        { h: 'الغياب حسب التلميذ (الأكثر غياباً أولاً)', head: ['التلميذ', 'غياب غير مبرر', 'غياب مبرر', 'تأخرات', 'مغادرات', 'المجموع'], rows: per.map(x => [x.s.name, x.u, x.j, x.l, x.e, x.u + x.j + x.l + x.e]) },
        { h: 'التطور الشهري', head: ['الشهر', 'غير مبرر', 'مبرر', 'تأخرات'], rows: months.map(m => [m, mark(recs, x => x.date.startsWith(m) && x.kind === 'absence' && !x.justified), mark(recs, x => x.date.startsWith(m) && x.kind === 'absence' && x.justified), mark(recs, x => x.date.startsWith(m) && x.kind === 'late')]), chart: months.length ? { type: 'bar', labels: months, datasets: [{ label: 'غير مبرر', data: months.map(m => mark(recs, x => x.date.startsWith(m) && x.kind === 'absence' && !x.justified)) }, { label: 'مبرر', data: months.map(m => mark(recs, x => x.date.startsWith(m) && x.kind === 'absence' && x.justified)) }] } : null },
        { h: 'سجل مفصل', head: ['التاريخ', 'التلميذ', 'الحصة', 'النوع', 'مبرر', 'ملاحظة'], rows: recs.sort((a, b) => a.date.localeCompare(b.date)).map(x => [fd(x.date), A.stuName(x.studentId), x.session, KIND[x.kind], x.kind === 'absence' ? (x.justified ? 'نعم' : 'لا') : '', x.note]) }
      ]
    };
  };
  B.beh = (cid, r) => {
    const S = A.S, st = A.students(cid), ids = new Set(st.map(s => s.id)), f = inR(r), recs = S.behaviors.filter(x => ids.has(x.studentId) && f(x.date));
    const per = st.map(s => { const x = recs.filter(q => q.studentId === s.id), p = x.reduce((a, q) => a + (+q.points || 0), 0); return { s, p, pos: mark(x, q => q.points > 0), neg: mark(x, q => q.points < 0) }; }).sort((a, b) => b.p - a.p);
    return {
      title: 'تقرير السلوك والحياة المدرسية', meta: baseMeta(cid, [['الفترة', periodLbl(r)]]),
      kpis: [['التسجيلات', recs.length], ['إيجابية', mark(recs, x => x.points > 0)], ['تستدعي مواكبة', mark(recs, x => x.points < 0)]],
      sections: [
        { h: 'مؤشر السلوك حسب التلميذ', head: ['التلميذ', 'النقاط', 'المؤشر', 'إيجابي', 'يستدعي مواكبة'], rows: per.map(x => [x.s.name, x.p, A.behLabel(x.p), x.pos, x.neg]), chart: { type: 'bar', labels: per.map(x => x.s.name), datasets: [{ label: 'نقاط السلوك', data: per.map(x => x.p) }] } },
        { h: 'الملاحظات والحوادث', head: ['التاريخ', 'التلميذ', 'النوع', 'النقاط', 'ملاحظة'], rows: recs.sort((a, b) => a.date.localeCompare(b.date)).map(x => [fd(x.date), A.stuName(x.studentId), (S.settings.btypes.find(t => t.id === x.type) || {}).label || x.type, x.points, x.note]) }
      ]
    };
  };
  B.grades = (cid, r) => {
    const S = A.S, f = inR(r), asm = S.assessments.filter(a => (cid === 'all' || a.classId === cid) && f(a.date)).sort((a, b) => a.date.localeCompare(b.date)), sb = S.settings.subjects, st = A.students(cid);
    return {
      title: 'تقرير نتائج التقويمات', meta: baseMeta(cid, [['الفترة', periodLbl(r)]]), kpis: [['عدد التقويمات', asm.length]],
      sections: [
        { h: 'ملخص التقويمات', head: ['التاريخ', 'القسم', 'المادة', 'العنوان', 'السلم', 'المعدل', 'أعلى', 'أدنى', 'النجاح %', 'التعثر %'], rows: asm.map(a => { const s = A.scoreStats(a); return [fd(a.date), A.clsName(a.classId), A.subj(a.subj), a.title, a.scale, r1(s.avg), s.hi ? s.hi.v : '—', s.lo ? s.lo.v : '—', s.n ? s.rate : '—', s.n ? r1(100 - s.rate) : '—']; }), chart: asm.length ? { type: 'bar', labels: asm.map(a => a.title), datasets: [{ label: 'نسبة النجاح %', data: asm.map(a => A.scoreStats(a).rate) }], opts: { scales: { y: { beginAtZero: true, max: 100 } } } } : null },
        { h: 'المعدلات حسب التلميذ (من 20)', head: ['الرتبة', 'التلميذ', ...sb.map(x => x.name), 'المعدل العام'], rows: st.map(s => ({ s, v: sb.map(x => avg20(s.id, x.id, f)), g: avg20(s.id, null, f) })).sort((a, b) => (b.g ?? -1) - (a.g ?? -1)).map((x, i) => [i + 1, x.s.name, ...x.v.map(r1), r1(x.g)]) }
      ]
    };
  };
  B.diag = cid => {
    const D = A.diagData(cid), S = A.S;
    return {
      title: 'تقرير تشخيص التعثرات حسب المواد', meta: baseMeta(cid), kpis: [...D.perSubj.map(x => ['متعثرون في ' + x.sb.name, `${x.n} (${pc(x.n, D.st.length)}%)`]), ['دعم مستعجل', D.urgent.length]],
      sections: [
        { h: 'المتعثرون في كل مادة', head: ['المادة', 'عدد المتعثرين', 'النسبة %'], rows: D.perSubj.map(x => [x.sb.name, x.n, pc(x.n, D.st.length)]), chart: { type: 'bar', labels: D.perSubj.map(x => x.sb.name), datasets: [{ label: 'المتعثرون', data: D.perSubj.map(x => x.n) }] } },
        { h: 'نسبة انتشار الصعوبات', head: ['المادة', 'الصعوبة', 'التلاميذ', 'النسبة %'], rows: D.prev.map(p => [A.subj(p.subj), A.diffLabel(p.id), p.n, p.pct]), chart: D.prev.length ? { type: 'bar', labels: D.prev.slice(0, 8).map(p => A.diffLabel(p.id)), datasets: [{ label: 'التلاميذ', data: D.prev.slice(0, 8).map(p => p.n) }], opts: { indexAxis: 'y' } } : null },
        { h: 'الصعوبات المشتركة', head: ['المادة', 'الصعوبة', 'التلاميذ'], rows: D.shared.map(p => [A.subj(p.subj), A.diffLabel(p.id), p.sids.map(A.stuName).join('، ')]) },
        { h: 'تلاميذ يحتاجون دعماً مستعجلاً', head: ['التلميذ', 'القسم', 'المادة', 'عدد الصعوبات', 'الشديدة'], rows: D.urgent.map(u => [A.stuName(u.studentId), A.clsName((A.stu(u.studentId) || {}).classId), A.subj(u.subj), u.n, u.severe]) },
        { h: 'مقارنة حسب الأقسام والمستويات', head: ['القسم', 'المستوى', 'التلاميذ', ...S.settings.subjects.map(s => 'متعثرون: ' + s.name)], rows: D.byClass.map(x => [x.c.name, (A.LEVELS[x.c.level - 1] || '') + ' ابتدائي', x.n, ...x.per]) },
        { h: 'سجل التشخيص التفصيلي', head: ['التلميذ', 'المادة', 'الصعوبة', 'الدرجة', 'التاريخ', 'الحالة'], rows: S.diagnoses.filter(d => A.sids(cid).has(d.studentId)).map(d => [A.stuName(d.studentId), A.subj(d.subj), A.diffLabel(d.diffId), LV[d.level], fd(d.date), ev(d)]) }
      ]
    };
  };
  const supList = cid => A.S.supports.filter(g => cid === 'all' || g.classId === cid);
  B.sup = cid => {
    const gl = supList(cid);
    return {
      title: 'تقرير مجموعات الدعم', meta: baseMeta(cid), kpis: [['المجموعات', gl.length], ['المستفيدون', new Set(gl.flatMap(g => g.studentIds)).size], ['نسبة التحسن', A.improvement(cid) == null ? '—' : A.improvement(cid) + '%']],
      sections: [{ h: 'مجموعات الدعم', head: ['المجموعة', 'القسم', 'المادة', 'الصعوبات المستهدفة', 'المتعلمون', 'الحصص المنجزة/المبرمجة', 'نسبة التحسن %'], rows: gl.map(g => { const i = A.gInfo(g); return [g.name, A.clsName(g.classId), A.subj(g.subj), g.diffIds.map(A.diffLabel).join('، '), g.studentIds.map(A.stuName).join('، '), `${i.done}/${g.planned}`, i.impr ?? '—']; }) },
      ...gl.map(g => ({ h: 'تفاصيل: ' + g.name, head: ['المتعلم', 'الحصص الحاضرة', 'صعوبات تم تجاوزها', 'ما تزال قائمة'], rows: g.studentIds.map(s => { const o = g.outcomes?.[s] || {}; return [A.stuName(s), mark(g.sessions || [], x => x.att?.[s]) + '/' + (g.sessions || []).length, mark(Object.values(o), v => v === 'overcome'), mark(Object.values(o), v => v !== 'overcome')]; }) }))]
    };
  };
  B.group = id => {
    const g = A.S.supports.find(x => x.id === id), i = A.gInfo(g);
    return {
      title: 'خطة الدعم: ' + g.name, meta: baseMeta(g.classId, [['المادة', A.subj(g.subj)], ['الكفاية المستهدفة', g.target || '—']]),
      kpis: [['المتعلمون', g.studentIds.length], ['الحصص المنجزة', `${i.done}/${g.planned}`], ['نسبة المتحسنين', i.impr == null ? '—' : i.impr + '%'], ['صعوبات تم تجاوزها', i.overcome]],
      sections: [
        { h: 'معطيات الخطة', head: ['البيان', 'القيمة'], rows: [['الصعوبات المستهدفة', g.diffIds.map(A.diffLabel).join('، ')], ['الأنشطة المقترحة', g.activities], ['تاريخ البداية', fd(g.start)], ['المدة', g.weeks + ' أسابيع'], ['ملاحظات الأستاذ', g.notes]] },
        { h: 'مقارنة النتائج قبل الدعم وبعده', head: ['المتعلم', 'قبلي', 'بعدي', 'التطور (نقطة مئوية)', 'المؤشر'], rows: i.rows.map(r => [A.stuName(r.s), r.p ?? '—', r.q ?? '—', r.d == null ? '—' : r1(r.d), r.d == null ? '' : r.d > 0 ? 'تحسن' : r.d < 0 ? 'تراجع' : 'استقرار']), chart: { type: 'bar', labels: i.rows.map(r => A.stuName(r.s)), datasets: [{ label: 'قبلي', data: i.rows.map(r => r.p ?? 0), backgroundColor: '#f0a030' }, { label: 'بعدي', data: i.rows.map(r => r.q ?? 0) }] } },
        { h: 'الحصص', head: ['التاريخ', 'النشاط', 'الحاضرون', 'ملاحظات'], rows: (g.sessions || []).map(s => [fd(s.date), s.activity, mark(Object.values(s.att || {}), v => v) + '/' + g.studentIds.length, s.note]) },
        { h: 'الصعوبات المتجاوزة والمتبقية', head: ['المتعلم', 'الصعوبة', 'الوضعية'], rows: g.studentIds.flatMap(s => g.diffIds.map(d => [A.stuName(s), A.diffLabel(d), (g.outcomes?.[s]?.[d] || 'remain') === 'overcome' ? 'تم تجاوزها' : 'تحتاج إلى تدخل'])) }
      ]
    };
  };
  B.prepost = cid => {
    const gl = supList(cid), rows = gl.flatMap(g => A.gInfo(g).rows.map(r => ({ g, r })));
    return {
      title: 'تقرير مقارنة النتائج قبل الدعم وبعده', meta: baseMeta(cid), kpis: [['نسبة المتحسنين', A.improvement(cid) == null ? '—' : A.improvement(cid) + '%'], ['متعلمون مقيَّمون', mark(rows, x => x.r.d != null)]],
      sections: [{ h: 'النتائج', head: ['المجموعة', 'المتعلم', 'قبلي', 'بعدي', 'السلم', 'التطور (نقطة مئوية)', 'المؤشر'], rows: rows.map(x => [x.g.name, A.stuName(x.r.s), x.r.p ?? '—', x.r.q ?? '—', x.g.scale, x.r.d == null ? '—' : r1(x.r.d), x.r.d == null ? '' : x.r.d > 0 ? 'تحسن' : x.r.d < 0 ? 'تراجع' : 'استقرار']), chart: rows.some(x => x.r.d != null) ? { type: 'bar', labels: rows.filter(x => x.r.d != null).map(x => A.stuName(x.r.s)), datasets: [{ label: 'التطور (نقطة مئوية)', data: rows.filter(x => x.r.d != null).map(x => Math.round(x.r.d * 10) / 10) }] } : null }]
    };
  };
  const periodLbl = r => r.from || r.to ? `${r.from ? fd(r.from) : '…'} → ${r.to ? fd(r.to) : '…'}` : 'كل السنة الدراسية';
  B.period = (cid, r, title) => {
    const S = A.S, f = inR(r), ids = A.sids(cid), st = A.students(cid);
    const ab = S.absences.filter(x => ids.has(x.studentId) && f(x.date)), bh = S.behaviors.filter(x => ids.has(x.studentId) && f(x.date)), asm = S.assessments.filter(a => (cid === 'all' || a.classId === cid) && f(a.date));
    const dg = S.diagnoses.filter(d => ids.has(d.studentId) && f(d.date));
    const top = st.map(s => ({ s, n: mark(ab, x => x.studentId === s.id && x.kind === 'absence') })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 8);
    return {
      title, meta: baseMeta(cid, [['الفترة', periodLbl(r)]]),
      kpis: [['التلاميذ', st.length], ['الغيابات', mark(ab, x => x.kind === 'absence')], ['التأخرات', mark(ab, x => x.kind === 'late')], ['التقويمات', asm.length], ['تشخيصات جديدة', dg.length], ['نسبة التحسن بعد الدعم', A.improvement(cid) == null ? '—' : A.improvement(cid) + '%']],
      sections: [
        { h: 'نتائج المواد', head: ['المادة', 'التقويمات', 'المعدل /20', 'نسبة النجاح %'], rows: S.settings.subjects.map(x => { const as = asm.filter(a => a.subj === x.id), ss = as.map(a => A.scoreStats(a)); const tot = ss.reduce((p, c) => p + c.n, 0), ok = ss.reduce((p, c) => p + c.ok, 0); return [x.name, as.length, r1(avg(as.flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20)))), tot ? pc(ok, tot) : '—']; }), chart: { type: 'bar', labels: S.settings.subjects.map(x => x.name), datasets: [{ label: 'المعدل /20', data: S.settings.subjects.map(x => Math.round((avg(asm.filter(a => a.subj === x.id).flatMap(a => Object.values(a.scores).filter(v => v !== '' && v != null).map(v => v / a.scale * 20))) || 0) * 100) / 100) }], opts: { scales: { y: { beginAtZero: true, max: 20 } } } } },
        { h: 'الغياب والمواظبة', head: ['المؤشر', 'العدد'], rows: [['غياب غير مبرر', mark(ab, x => x.kind === 'absence' && !x.justified)], ['غياب مبرر', mark(ab, x => x.kind === 'absence' && x.justified)], ['تأخرات', mark(ab, x => x.kind === 'late')], ['مغادرات', mark(ab, x => x.kind === 'early')]] },
        { h: 'التلاميذ الأكثر غياباً', head: ['التلميذ', 'الغيابات'], rows: top.map(x => [x.s.name, x.n]) },
        { h: 'السلوك', head: ['المؤشر', 'العدد'], rows: [['ملاحظات إيجابية', mark(bh, x => x.points > 0)], ['ملاحظات تستدعي مواكبة', mark(bh, x => x.points < 0)]] },
        { h: 'التشخيص والدعم', head: ['المادة', 'متعثرون حاليا'], rows: A.diagData(cid).perSubj.map(x => [x.sb.name, x.n]) },
        { h: 'مجموعات الدعم', head: ['المجموعة', 'المتعلمون', 'الحصص', 'نسبة التحسن %'], rows: supList(cid).map(g => { const i = A.gInfo(g); return [g.name, g.studentIds.length, `${i.done}/${g.planned}`, i.impr ?? '—']; }) }
      ]
    };
  };
  const yearRange = () => { const y = parseInt(A.S.settings.year) || new Date().getFullYear(); return { from: `${y}-09-01`, to: `${y + 1}-08-31` }; };
  A.buildReport = (type, o = {}) => {
    const cid = o.cid || A.curClass(), r = { from: o.from || '', to: o.to || '' };
    switch (type) {
      case 'student': return B.student(o.sid);
      case 'cls': return B.cls(cid);
      case 'abs': return B.abs(cid, r);
      case 'beh': return B.beh(cid, r);
      case 'grades': return B.grades(cid, r);
      case 'diag': return B.diag(cid);
      case 'sup': return B.sup(cid);
      case 'prepost': return B.prepost(cid);
      case 'group': return B.group(o.gid);
      case 'monthly': { const m = o.month || today().slice(0, 7); const [y, mo] = m.split('-').map(Number); const last = new Date(y, mo, 0).getDate(); return B.period(cid, { from: m + '-01', to: m + '-' + String(last).padStart(2, '0') }, `التقرير الشهري — ${m}`); }
      case 'periodic': return B.period(cid, r, 'التقرير المرحلي');
      case 'annual': return B.period(cid, yearRange(), `التقرير السنوي — ${A.S.settings.year}`);
    }
  };

  /* ---------- رسوم إلى صور ---------- */
  const chartImg = c => {
    if (!c || !window.Chart) return null;
    const cv = document.createElement('canvas'); cv.width = 760; cv.height = 340;
    const pal = A.palette();
    c.datasets.forEach((d, i) => { d.backgroundColor = d.backgroundColor || pal[i % pal.length]; d.borderColor = d.borderColor || pal[i % pal.length]; });
    const bg = { id: 'bg', beforeDraw: ch => { const x = ch.ctx; x.save(); x.fillStyle = '#fff'; x.fillRect(0, 0, ch.width, ch.height); x.restore(); } };
    const ch = new Chart(cv, { type: c.type, data: { labels: c.labels, datasets: c.datasets }, plugins: [bg], options: Object.assign({ responsive: false, animation: false, plugins: { legend: { display: c.datasets.length > 1, rtl: true } }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }, c.opts || {}) });
    const url = cv.toDataURL('image/png'); ch.destroy(); return url;
  };
  const prep = m => { m.sections.forEach(s => { if (s.chart && !s.img) { try { s.img = chartImg(s.chart); } catch (e) { s.img = null; } } }); return m; };

  /* ---------- HTML (معاينة وPDF) ---------- */
  A.reportHTML = m => {
    prep(m); const S = A.S.settings;
    return `<div class="rep"><div class="hd"><img src="${S.logo || 'logo.svg'}" alt=""><div><h1>${esc(m.title)}</h1><div>${esc(S.school)} — إدارة قسمي</div></div></div>
    <div class="meta">${m.meta.map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(v)}</div>`).join('')}</div>
    ${m.kpis && m.kpis.length ? `<div class="kp">${m.kpis.map(([k, v]) => `<div><b>${esc(v)}</b>${esc(k)}</div>`).join('')}</div>` : ''}
    ${m.sections.map(s => `<h2>${esc(s.h)}</h2>${s.img ? `<img class="ch" src="${s.img}" alt="">` : ''}<table><thead><tr>${s.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${s.head.length}" style="text-align:center;color:#888">لا توجد بيانات</td></tr>`}</tbody></table>`).join('')}
    <div class="sign"><div>توقيع الأستاذ(ة): ${esc(S.teacher)}</div><div>الإدارة / ولي الأمر</div></div>
    <div class="foot2">أُعدّ بواسطة «إدارة قسمي | Ma Classe» — ${fd(today())}</div></div>`;
  };
  A.exportPDF = m => {
    let pa = $('#printarea'); if (!pa) { pa = document.createElement('div'); pa.id = 'printarea'; document.body.appendChild(pa); }
    pa.innerHTML = A.reportHTML(m); const t = document.title; document.title = m.title;
    const imgs = [...pa.querySelectorAll('img')]; Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }))).then(() => {
      window.print(); setTimeout(() => { document.title = t; pa.innerHTML = ''; }, 800);
    });
    libAdd(m.title + '.html', new Blob([`<!DOCTYPE html><html dir="rtl" lang="ar"><meta charset="utf-8"><title>${esc(m.title)}</title><body style="font-family:Tahoma,Arial">${A.reportHTML(m)}</body></html>`], { type: 'text/html' }), m, 'ملفات مصدرة');
  };

  /* ---------- DOCX ---------- */
  const b64 = url => { const s = atob(url.split(',')[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  A.buildDocx = async m => {
    prep(m); const D = docx, F = 'Arial';
    const P = (t, o = {}) => new D.Paragraph({ bidirectional: true, spacing: { after: o.after ?? 80 }, children: [new D.TextRun({ text: String(t ?? ''), rightToLeft: true, font: F, bold: o.bold, size: o.size || 22, color: o.color })] });
    const cell = (t, head) => new D.TableCell({ shading: head ? { type: D.ShadingType.CLEAR, fill: 'DCEBF4', color: 'auto' } : undefined, margins: { top: 40, bottom: 40, left: 60, right: 60 }, children: [P(t, { bold: head, size: 18, after: 0 })] });
    const ch = [P(m.title, { bold: true, size: 36, color: '0F6296', after: 120 }), ...m.meta.map(([k, v]) => P(`${k}: ${v}`, { size: 20, after: 20 })), P('')];
    if (m.kpis && m.kpis.length) ch.push(P(m.kpis.map(([k, v]) => `${k}: ${v}`).join('   |   '), { bold: true, color: '0B4B73' }), P(''));
    m.sections.forEach(s => {
      ch.push(P(s.h, { bold: true, size: 26, color: '0F6296', after: 80 }));
      if (s.img) ch.push(new D.Paragraph({ bidirectional: true, children: [new D.ImageRun({ type: 'png', data: b64(s.img), transformation: { width: 520, height: 233 } })] }));
      if (s.rows.length) ch.push(new D.Table({ visuallyRightToLeft: true, width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: [new D.TableRow({ tableHeader: true, children: s.head.map(h => cell(h, true)) }), ...s.rows.map(r => new D.TableRow({ children: r.map(c => cell(c)) }))] }));
      else ch.push(P('لا توجد بيانات', { color: '888888' }));
      ch.push(P(''));
    });
    ch.push(P(`توقيع الأستاذ(ة): ${A.S.settings.teacher}`), P(`أُعدّ بواسطة «إدارة قسمي | Ma Classe» — ${fd(today())}`, { size: 16, color: '777777' }));
    const doc = new D.Document({ sections: [{ properties: { page: { margin: { top: 800, bottom: 800, left: 800, right: 800 } } }, children: ch }] });
    return D.Packer.toBlob(doc);
  };
  A.exportDocx = async m => { const b = await A.buildDocx(m); A.exportBlob(b, m.title + '.docx', m); return b; };

  /* ---------- XLSX ---------- */
  A.exportXlsx = m => {
    const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
    const first = [[m.title], [], ...m.meta, [], ...(m.kpis || []).map(([k, v]) => [k, v])];
    const ws0 = XLSX.utils.aoa_to_sheet(first); ws0['!cols'] = [{ wch: 28 }, { wch: 40 }]; XLSX.utils.book_append_sheet(wb, ws0, 'ملخص');
    const used = new Set(['ملخص']);
    m.sections.forEach((s, i) => {
      let n = s.h.replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 28) || 'ورقة' + i; while (used.has(n)) n += i; used.add(n);
      const ws = XLSX.utils.aoa_to_sheet([s.head, ...s.rows]); ws['!cols'] = s.head.map(() => ({ wch: 22 })); XLSX.utils.book_append_sheet(wb, ws, n);
    });
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    A.exportBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), m.title + '.xlsx', m);
  };
  const libAdd = async (name, blob, m, cat) => {
    try { if (blob.size > 6e6) return; const data = await A.readFile(blob); A.S.docs.push({ id: uid(), title: name, cat: cat || 'ملفات مصدرة', classId: '', subj: '', year: A.S.settings.year, date: today(), size: blob.size, mime: blob.type, data, auto: true }); A.save('docs'); } catch (e) { }
  };
  A.libAdd = libAdd;
  A.exportBlob = (blob, name, m) => { A.download(blob, name.replace(/[\\\/:*?"<>|]/g, '-')); libAdd(name, blob, m, 'ملفات مصدرة'); };
  A.exportAs = async (m, fmt) => { if (fmt === 'pdf') A.exportPDF(m); else if (fmt === 'docx') { await A.exportDocx(m); A.toast('تم تنزيل ملف Word'); } else { A.exportXlsx(m); A.toast('تم تنزيل ملف Excel'); } };

  ACT.repStu = el => A.exportAs(A.buildReport('student', { sid: el.dataset.id }), el.dataset.fmt || 'pdf');
  ACT.repGrp = el => A.exportAs(A.buildReport('group', { gid: el.dataset.id }), el.dataset.fmt || 'pdf');

  /* ---------- مركز التقارير ---------- */
  const RT = [['student', 'تقرير فردي عن تلميذ'], ['cls', 'تقرير شامل عن القسم'], ['abs', 'تقرير الغياب والمواظبة'], ['beh', 'تقرير السلوك'], ['grades', 'تقرير نتائج التقويمات'], ['diag', 'تقرير تشخيص التعثرات حسب المواد'], ['sup', 'تقرير مجموعات الدعم'], ['prepost', 'مقارنة النتائج قبل الدعم وبعده'], ['monthly', 'تقرير شهري'], ['periodic', 'تقرير مرحلي'], ['annual', 'تقرير سنوي']];
  let rs = { type: 'cls', sid: '', month: today().slice(0, 7), from: '', to: '' }, lastModel = null;
  V.reports = {
    title: '📄 مركز التقارير',
    render(box) {
      if (!A.S.classes.length) { box.innerHTML = '<div class="card empty">أضف قسماً وتلاميذ لإنشاء التقارير.</div>'; return; }
      box.innerHTML = `<div class="card"><div class="f2"><label class="f"><span>نوع التقرير</span><select id="rt">${RT.map(([k, l]) => `<option value="${k}" ${rs.type === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="f ${rs.type === 'student' ? '' : 'hidden'}"><span>التلميذ</span><select id="rsid">${A.stuOptions(A.curClass(), rs.sid)}</select></label>
      <label class="f ${rs.type === 'monthly' ? '' : 'hidden'}"><span>الشهر</span><input type="month" id="rmo" value="${rs.month}"></label>
      <label class="f ${['abs', 'beh', 'grades', 'periodic'].includes(rs.type) ? '' : 'hidden'}"><span>من تاريخ</span><input type="date" id="rfr" value="${rs.from}"></label>
      <label class="f ${['abs', 'beh', 'grades', 'periodic'].includes(rs.type) ? '' : 'hidden'}"><span>إلى تاريخ</span><input type="date" id="rto" value="${rs.to}"></label></div>
      <p class="mut">النطاق: ${esc(clsLabel(A.curClass()))} (غيّره من القائمة أعلى الصفحة). ${rs.type === 'student' ? '' : ''}</p>
      <div class="row"><button class="btn" id="rgo">📑 إنشاء المعاينة</button></div></div><div id="rprev"></div>`;
      $('#rt').onchange = e => { rs.type = e.target.value; A.render(); };
      const sv = () => { if ($('#rsid')) rs.sid = $('#rsid').value; rs.month = $('#rmo').value; rs.from = $('#rfr').value; rs.to = $('#rto').value; };
      $('#rgo').onclick = () => {
        sv(); if (rs.type === 'student' && !rs.sid) { A.toast('اختر تلميذاً'); return; }
        lastModel = A.buildReport(rs.type, { sid: rs.sid, month: rs.month, from: rs.from, to: rs.to });
        $('#rprev').innerHTML = `<div class="card"><div class="row"><button class="btn" id="e1">🖨️ PDF (طباعة / حفظ)</button><button class="btn l" id="e2">Word DOCX</button><button class="btn l" id="e3">Excel XLSX</button></div><div style="background:#fff;overflow:auto;border:1px solid var(--bd);padding:10px">${A.reportHTML(lastModel)}</div></div>`;
        $('#e1').onclick = () => A.exportPDF(lastModel); $('#e2').onclick = () => A.exportAs(lastModel, 'docx'); $('#e3').onclick = () => A.exportAs(lastModel, 'xlsx');
        $('#rprev').scrollIntoView({ behavior: 'smooth' });
      };
    }
  };

  /* ---------- WhatsApp ---------- */
  A.waPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = A.S.settings.country + d.slice(1); return d; };
  const KINDS = [['results', 'نتائج التقويمات'], ['progress', 'تقرير تطور المستوى'], ['absence', 'إشعار غياب'], ['note', 'ملاحظة تربوية'], ['diag', 'نتائج تشخيص الصعوبات'], ['support', 'برنامج الدعم التربوي'], ['report', 'تقرير المتابعة الفردية']];
  const msg = (kind, lang, sid, rec) => {
    const d = A.sd(sid), s = d.s, S = A.S.settings, ar = lang === 'ar', nm = s.name, sg = S.subjects;
    const head = ar ? `السلام عليكم ورحمة الله،\nالسيد(ة) ولي أمر التلميذ(ة) ${nm}،\n` : `Bonjour,\nCher parent de l'élève ${nm},\n`;
    const tail = ar ? `\nمع أطيب التحيات،\nالأستاذ(ة) ${S.teacher}${S.school ? ' — ' + S.school : ''}` : `\nCordialement,\n${S.teacher}${S.school ? ' — ' + S.school : ''}`;
    const sn = id => ar ? A.subj(id) : ({ ar: 'Arabe', fr: 'Français', ma: 'Mathématiques' }[id] || A.subj(id));
    let b = '';
    if (kind === 'results') { const last = d.grades.slice(-5).reverse(); b = ar ? `نُطلعكم على نتائج آخر التقويمات:\n${last.map(g => `• ${A.subj(g.a.subj)} (${g.a.title}، ${fd(g.a.date)}): ${g.v}/${g.a.scale}`).join('\n') || 'لا توجد نتائج مسجلة بعد.'}` : `Voici les derniers résultats :\n${last.map(g => `• ${sn(g.a.subj)} (${g.a.title}, ${fd(g.a.date)}) : ${g.v}/${g.a.scale}`).join('\n') || 'Aucun résultat enregistré.'}`; }
    else if (kind === 'progress') { const l = sg.map(x => { const g = d.grades.filter(y => y.a.subj === x.id); const t = g.length > 1 ? g[g.length - 1].pct - g[0].pct : null; return [x, g.length ? r1(avg(g.map(y => y.pct / 5))) : null, t]; }); b = ar ? `تقرير تطور مستوى التلميذ(ة):\n${l.map(([x, m, t]) => `• ${x.name}: المعدل ${m ?? '—'}/20${t == null ? '' : t > 0 ? ' (في تحسن)' : t < 0 ? ' (يحتاج إلى مزيد من العناية)' : ' (مستقر)'}`).join('\n')}\nالسلوك: ${A.behLabel(d.pts)}` : `Évolution du niveau :\n${l.map(([x, m, t]) => `• ${sn(x.id)} : moyenne ${m ?? '—'}/20${t == null ? '' : t > 0 ? ' (en progrès)' : t < 0 ? ' (à renforcer)' : ' (stable)'}`).join('\n')}`; }
    else if (kind === 'absence') {
      const r = rec || d.abs.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
      b = r ? (ar ? `نُعلمكم بأن ${s.gender === 'أنثى' ? 'ابنتكم' : 'ابنكم'} ${nm} سُجّل ${r.kind === 'absence' ? 'غيابه' : r.kind === 'late' ? 'تأخره' : 'مغادرته القسم قبل نهاية الحصة'} بتاريخ ${fd(r.date)} (${r.session}).\n${r.kind === 'absence' && !r.justified ? 'المرجو تبرير الغياب في أقرب وقت.' : 'المرجو الحرص على المواظبة والانضباط.'}` : `Nous vous informons que votre enfant ${nm} a été signalé(e) (${r.kind === 'absence' ? 'absence' : r.kind === 'late' ? 'retard' : 'départ anticipé'}) le ${fd(r.date)}.\n${r.kind === 'absence' && !r.justified ? 'Merci de justifier cette absence.' : 'Merci de veiller à l\'assiduité.'}`) : (ar ? 'لا توجد غيابات مسجلة.' : 'Aucune absence enregistrée.');
    }
    else if (kind === 'note') { const l = d.beh.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3); b = ar ? `ملاحظات تربوية:\n${l.map(r => `• ${fd(r.date)}: ${(S.btypes.find(t => t.id === r.type) || {}).label || ''}${r.note ? ' — ' + r.note : ''}`).join('\n') || '• ...'}` : `Observations pédagogiques :\n${l.map(r => `• ${fd(r.date)} : ${r.note || (S.btypes.find(t => t.id === r.type) || {}).label}`).join('\n') || '• ...'}`; }
    else if (kind === 'diag') { const l = d.diag.filter(x => x.status !== 'overcome'); b = ar ? `نتائج تشخيص صعوبات التعلم:\n${l.map(x => `• ${A.subj(x.subj)}: ${A.diffLabel(x.diffId)} (${LV[x.level]})`).join('\n') || 'لم تُسجَّل صعوبات.'}\nسنعمل على معالجتها عبر برنامج دعم، ونرجو مواكبتكم.` : `Résultats du diagnostic :\n${l.map(x => `• ${sn(x.subj)} : difficulté ${LV[x.level] ? ({ simple: 'légère', mid: 'moyenne', severe: 'importante' }[x.level]) : ''} n°${x.diffId}`).join('\n') || 'Aucune difficulté enregistrée.'}\nUn programme de soutien sera mis en place.`; }
    else if (kind === 'support') { b = ar ? `برنامج الدعم التربوي:\n${d.groups.map(g => `• ${g.name} (${A.subj(g.subj)}) — ${g.planned} حصة ابتداءً من ${fd(g.start)}\n  الأنشطة: ${g.activities || '—'}`).join('\n') || 'لم يُدرج بعد في برنامج دعم.'}` : `Programme de soutien :\n${d.groups.map(g => `• ${g.name} (${sn(g.subj)}) — ${g.planned} séances dès le ${fd(g.start)}`).join('\n') || 'Pas encore inclus dans un programme.'}`; }
    else { const u = mark(d.abs, r => r.kind === 'absence' && !r.justified), g = avg(d.grades.map(x => x.pct / 5)); b = ar ? `تقرير المتابعة الفردية:\n• المعدل العام: ${r1(g)}/20\n• الغيابات غير المبررة: ${u}\n• السلوك: ${A.behLabel(d.pts)}\n• الصعوبات القائمة: ${mark(d.diag, x => x.status !== 'overcome')}\n• الدعم: ${d.groups.length ? 'مستفيد من ' + d.groups.length + ' برنامج' : 'غير مدرج'}` : `Suivi individuel :\n• Moyenne générale : ${r1(g)}/20\n• Absences non justifiées : ${u}\n• Difficultés en cours : ${mark(d.diag, x => x.status !== 'overcome')}`; }
    return head + '\n' + b + '\n' + tail;
  };
  A.waMsg = msg;
  const openWA = (sid, kind = 'results', rec = null) => {
    const s = A.stu(sid); let lang = 'ar';
    A.modal(`<h3>💬 مراسلة ولي أمر ${esc(s.name)} عبر WhatsApp</h3><div class="f2"><label class="f"><span>نوع الرسالة</span><select id="wk">${KINDS.map(([k, l]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="f"><span>اللغة</span><select id="wl"><option value="ar">العربية</option><option value="fr">Français</option></select></label></div>
    <label class="f"><span>رقم ولي الأمر</span><input id="wp" dir="ltr" value="${esc(s.phone)}" placeholder="0612345678"></label>
    <label class="f"><span>نص الرسالة (قابل للتعديل)</span><textarea id="wm" style="min-height:190px"></textarea></label>
    <div class="foot"><button class="btn g" id="wgo">فتح WhatsApp بالرسالة</button><button class="btn l" id="wcp">نسخ النص</button></div>
    <h3 style="margin-top:14px">إرفاق تقرير</h3><p class="mut">لا يرسل التطبيق أي رسالة أو ملف تلقائياً (هذا يتطلب تكاملاً رسمياً مع WhatsApp Business API). يفتح WhatsApp برسالة جاهزة، وتضغط أنت «إرسال». لإرفاق تقرير: نزّله أولاً ثم أرفقه يدوياً في المحادثة.</p>
    <div class="foot" style="margin-top:0"><button class="btn l" id="wpdf">🖨️ تقرير PDF</button><button class="btn l" id="wdoc">⬇️ تنزيل Word</button><button class="btn l" id="wsh">📎 مشاركة الملف</button></div>`);
    const fill = () => { $('#wm').value = msg($('#wk').value, $('#wl').value, sid, $('#wk').value === 'absence' ? rec : null); };
    fill(); $('#wk').onchange = $('#wl').onchange = fill;
    $('#wgo').onclick = () => { const ph = A.waPhone($('#wp').value); window.open(`https://wa.me/${ph}?text=${encodeURIComponent($('#wm').value)}`, '_blank', 'noopener'); };
    $('#wcp').onclick = () => { try { navigator.clipboard.writeText($('#wm').value).then(() => A.toast('تم نسخ الرسالة')); } catch (e) { $('#wm').select(); A.toast('حدد النص وانسخه'); } };
    $('#wpdf').onclick = () => A.exportPDF(B.student(sid));
    $('#wdoc').onclick = () => A.exportDocx(B.student(sid)).then(() => A.toast('تم التنزيل — أرفقه من داخل WhatsApp'));
    $('#wsh').onclick = async () => { const m = B.student(sid), b = await A.buildDocx(m), f = new File([b], m.title + '.docx', { type: b.type }); if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: $('#wm').value }); } catch (e) { } } else { A.exportBlob(b, f.name, m); A.toast('المشاركة المباشرة غير متاحة على هذا الجهاز: تم تنزيل الملف لإرفاقه يدوياً'); } };
  };
  ACT.waMenu = el => openWA(el.dataset.id);
  ACT.waAbs = el => { const r = A.S.absences.find(x => x.id === el.dataset.id); openWA(r.studentId, 'absence', r); };
})();
