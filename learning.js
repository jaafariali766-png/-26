/* النتائج، التشخيص، الدعم */
(() => {
  const A = App, { $, esc, uid, today, fd, num, avg, r1, pc } = A;
  const V = A.views, ACT = A.acts;
  const mark = (arr, f) => arr.filter(f).length;
  A.numv = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
  const LV = { simple: 'بسيطة', mid: 'متوسطة', severe: 'شديدة' };
  const lvCls = l => l === 'severe' ? 'r' : l === 'mid' ? 'o' : '';

  /* ================= النتائج ================= */
  A.scoreStats = a => {
    const ents = Object.entries(a.scores).filter(([k, v]) => v !== '' && v != null && A.stu(k)).map(([k, v]) => ({ sid: k, v: +v }));
    const vals = ents.map(e => e.v);
    const hi = ents.length ? ents.reduce((p, c) => c.v > p.v ? c : p) : null, lo = ents.length ? ents.reduce((p, c) => c.v < p.v ? c : p) : null;
    const ok = mark(ents, e => e.v >= a.scale / 2);
    return { ents, n: ents.length, avg: avg(vals), hi, lo, ok, ko: ents.length - ok, rate: pc(ok, ents.length), rank: [...ents].sort((x, y) => y.v - x.v) };
  };
  let gs = { subj: '', aid: '' };
  V.grades = {
    title: '📝 النتائج والتقويمات',
    render(box) {
      const S = A.S, cid = A.curClass();
      const list = S.assessments.filter(a => (cid === 'all' || a.classId === cid) && (!gs.subj || a.subj === gs.subj)).sort((a, b) => b.date.localeCompare(a.date));
      box.innerHTML = `<div class="card"><div class="row"><button class="btn" data-act="asmForm">➕ تقويم جديد</button>
      <select id="gsub"><option value="">كل المواد</option>${A.subjOptions(gs.subj)}</select></div>
      ${A.table(['التاريخ', 'العنوان', 'القسم', 'المادة', 'النوع', 'السلم', 'المدخلة', 'المعدل', 'النجاح', ''], list.map(a => { const st = A.scoreStats(a); return [fd(a.date), esc(a.title), esc(A.clsName(a.classId)), esc(A.subj(a.subj)), esc(a.type), a.scale, `${st.n}/${A.students(a.classId).length}`, r1(st.avg), st.n ? st.rate + '%' : '—', `<button class="btn sm" data-act="scoreForm" data-id="${a.id}">إدخال النقط</button> <button class="btn sm l" data-act="asmStats" data-id="${a.id}">📊</button> <button class="btn sm l" data-act="asmForm" data-id="${a.id}">✏️</button> <button class="btn sm r" data-act="delAsm" data-id="${a.id}">🗑️</button>`]; }))}</div>
      <div id="gdet"></div><div class="card"><h3>تتبع تلميذ ومقارنة تقويمين</h3>
      <div class="row"><select id="ps">${A.stuOptions(cid, '')}</select><select id="pb">${A.subjOptions('')}</select></div><div id="pdet"></div></div>`;
      $('#gsub').onchange = e => { gs.subj = e.target.value; A.render(); };
      if (gs.aid && A.S.assessments.find(a => a.id === gs.aid)) showStats(gs.aid);
      const prog = () => {
        const sid = $('#ps').value, sb = $('#pb').value; if (!sid) { $('#pdet').innerHTML = '<div class="empty">اختر تلميذاً</div>'; return; }
        const g = A.sd(sid).grades.filter(x => x.a.subj === sb);
        if (!g.length) { $('#pdet').innerHTML = '<div class="empty">لا توجد نقط لهذا التلميذ في المادة</div>'; return; }
        const opts = g.map((x, i) => `<option value="${i}">${fd(x.a.date)} — ${esc(x.a.title)}</option>`).join('');
        $('#pdet').innerHTML = `<div class="chart-box" style="height:220px"><canvas id="pc"></canvas></div><div class="row" style="margin-top:10px"><select id="c1">${opts}</select><select id="c2">${opts}</select></div><div id="cmp"></div>`;
        A.destroyCharts(); A.chart('pc', 'line', g.map(x => fd(x.a.date)), [{ label: 'نسبة التحصيل %', data: g.map(x => Math.round(x.pct * 10) / 10), tension: .3 }], { scales: { y: { beginAtZero: true, max: 100 } } });
        $('#c2').value = g.length - 1;
        const cmp = () => { const a = g[$('#c1').value], b = g[$('#c2').value], d = b.pct - a.pct; $('#cmp').innerHTML = `<p>${esc(a.a.title)}: <b>${a.v}/${a.a.scale}</b> ← ${esc(b.a.title)}: <b>${b.v}/${b.a.scale}</b> — <span class="tag ${d > 0 ? 'g' : d < 0 ? 'r' : ''}">${d > 0 ? 'تحسن' : d < 0 ? 'تراجع' : 'استقرار'} ${r1(Math.abs(d))} نقطة مئوية</span></p>`; };
        $('#c1').onchange = $('#c2').onchange = cmp; cmp();
      };
      $('#ps').onchange = $('#pb').onchange = prog; prog();
    }
  };
  const showStats = id => {
    const a = A.S.assessments.find(x => x.id === id), st = A.scoreStats(a); gs.aid = id;
    const bins = Array(5).fill(0); st.ents.forEach(e => bins[Math.min(4, Math.floor(e.v / a.scale * 5))]++);
    $('#gdet').innerHTML = `<div class="card"><h3>إحصائيات: ${esc(a.title)} — ${esc(A.clsName(a.classId))} (${esc(A.subj(a.subj))})</h3>
    <div class="grid stats" style="margin-bottom:10px"><div class="stat"><b>${r1(st.avg)}</b><span>المعدل / ${a.scale}</span></div><div class="stat g"><b>${st.hi ? st.hi.v : '—'}</b><span>أعلى نقطة ${st.hi ? '· ' + esc(A.stuName(st.hi.sid)) : ''}</span></div><div class="stat r"><b>${st.lo ? st.lo.v : '—'}</b><span>أدنى نقطة ${st.lo ? '· ' + esc(A.stuName(st.lo.sid)) : ''}</span></div><div class="stat g"><b>${st.rate}%</b><span>نسبة النجاح (${st.ok})</span></div><div class="stat o"><b>${st.n ? r1(100 - st.rate) : 0}%</b><span>نسبة التعثر (${st.ko})</span></div></div>
    <div class="grid g2"><div>${A.table(['الرتبة', 'التلميذ', 'النقطة'], st.rank.map((e, i) => [i + 1, esc(A.stuName(e.sid)), `<span class="tag ${e.v >= a.scale / 2 ? 'g' : 'r'}">${e.v}</span>`]))}</div>
    <div class="chart-box"><canvas id="gdc"></canvas></div></div></div>`;
    const w = a.scale / 5; A.chart('gdc', 'bar', bins.map((_, i) => `${r1(i * w)}–${r1((i + 1) * w)}`), [{ label: 'عدد التلاميذ', data: bins }]);
  };
  ACT.asmStats = el => { showStats(el.dataset.id); $('#gdet').scrollIntoView({ behavior: 'smooth' }); };
  ACT.asmForm = el => {
    if (!A.S.classes.length) { A.toast('أضف قسماً أولاً'); return; }
    const cur = A.curClass(), a = el.dataset.id ? A.S.assessments.find(x => x.id === el.dataset.id) : { classId: cur === 'all' ? A.S.classes[0].id : cur, subj: A.S.settings.subjects[0].id, title: '', type: 'تقويم', date: today(), scale: A.S.settings.scale, scores: {} };
    A.modal(`<h3>${a.id ? 'تعديل التقويم' : 'تقويم جديد'}</h3><form id="af"><div class="f2">
    <label class="f"><span>القسم</span><select name="classId">${A.classOptions(a.classId)}</select></label>
    <label class="f"><span>المادة</span><select name="subj">${A.subjOptions(a.subj)}</select></label>
    <label class="f"><span>العنوان</span><input name="title" required value="${esc(a.title)}" placeholder="مثال: تقويم الوحدة 2"></label>
    <label class="f"><span>النوع</span><select name="type">${['تقويم', 'فرض', 'اختبار', 'تقويم تشخيصي', 'تقويم بعدي'].map(t => `<option ${a.type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f"><span>التاريخ</span><input type="date" name="date" value="${a.date}" required></label>
    <label class="f"><span>السلم (النقطة القصوى)</span><input type="number" name="scale" min="1" step="any" value="${a.scale}" required list="scl"><datalist id="scl"><option value="10"><option value="20"></datalist></label></div>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#af').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); const rec = { ...a, id: a.id || uid(), ...f, scale: +f.scale }; if (a.id) Object.keys(rec.scores).forEach(k => { if (+rec.scores[k] > rec.scale) delete rec.scores[k]; });
      A.upsert('assessments', rec).then(() => { A.closeModal(); A.render(); if (!a.id) A.acts.scoreForm({ dataset: { id: rec.id } }); }); };
  };
  ACT.scoreForm = el => {
    const a = A.S.assessments.find(x => x.id === el.dataset.id), st = A.students(a.classId);
    A.modal(`<h3>إدخال النقط: ${esc(a.title)} <span class="mut">(من ${a.scale})</span></h3><p class="mut">${esc(A.clsName(a.classId))} · ${esc(A.subj(a.subj))} — أدخل النقط فردياً، أو الصق عموداً من Excel (نقطة في كل سطر بترتيب اللائحة).</p>
    <div class="row"><button class="btn l sm" id="pastebtn">📋 لصق عمود نقط</button></div><div id="pastebox" class="hidden"><textarea id="pasta" placeholder="الصق النقط هنا"></textarea><button class="btn sm g" id="pgo" type="button">تطبيق</button></div>
    <form id="sc">${A.table(['#', 'التلميذ', 'النقطة'], st.map((s, i) => [i + 1, esc(s.name), `<input type="number" step="any" min="0" max="${a.scale}" name="${s.id}" value="${a.scores[s.id] ?? ''}" style="max-width:110px">`]))}
    <div class="foot"><button class="btn g">💾 حفظ النقط</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`, true);
    $('#pastebtn').onclick = () => $('#pastebox').classList.toggle('hidden');
    $('#pgo').onclick = () => { const L = $('#pasta').value.split(/\r?\n/).map(x => x.trim().replace(',', '.')); const ins = [...document.querySelectorAll('#sc input')]; L.forEach((v, i) => { if (ins[i] && v !== '' && !isNaN(+v)) ins[i].value = v; }); $('#pastebox').classList.add('hidden'); };
    $('#sc').onsubmit = e => {
      e.preventDefault(); const f = A.formData(e.target); const sc = {}; let bad = 0;
      Object.entries(f).forEach(([k, v]) => { if (v === '') return; const n = num(v); if (n == null || n < 0 || n > a.scale) { bad++; return; } sc[k] = n; });
      if (bad) { A.toast(`${bad} نقطة خارج السلم لم تُحفظ`); }
      a.scores = sc; A.save('assessments'); A.closeModal(); gs.aid = a.id; A.render(); A.toast('تم حفظ النقط');
    };
  };
  ACT.delAsm = el => { const a = A.S.assessments.find(x => x.id === el.dataset.id); A.confirm(`حذف التقويم «${a.title}» ونقطه؟`, () => A.removeWithUndo('التقويم', () => { A.S.assessments = A.S.assessments.filter(x => x.id !== a.id); if (gs.aid === a.id) gs.aid = ''; }), 'حذف'); };

  /* ================= التشخيص ================= */
  let dtab = 'rec', df = { subj: '', sid: '', status: '' };
  V.diagnosis = {
    title: '🔍 التشخيص الذكي لصعوبات التعلم',
    render(box) {
      box.innerHTML = `<div class="tabs"><button data-act="dTab" data-t="rec" class="${dtab === 'rec' ? 'on' : ''}">سجل التشخيص</button><button data-act="dTab" data-t="ana" class="${dtab === 'ana' ? 'on' : ''}">التحليل الآلي</button></div><div id="dbody"></div>`;
      dtab === 'rec' ? diagList() : diagAnalysis();
    }
  };
  ACT.dTab = el => { dtab = el.dataset.t; A.render(); };
  const diagList = () => {
    const ids = A.sids(), list = A.S.diagnoses.filter(d => ids.has(d.studentId) && (!df.subj || d.subj === df.subj) && (!df.sid || d.studentId === df.sid) && (!df.status || (df.status === 'ov') === (d.status === 'overcome'))).sort((a, b) => b.date.localeCompare(a.date));
    $('#dbody').innerHTML = `<div class="card"><div class="row"><button class="btn" data-act="diagForm">➕ تشخيص جديد</button>
    <select id="dfs"><option value="">كل المواد</option>${A.subjOptions(df.subj)}</select><select id="dft"><option value="">كل التلاميذ</option>${A.stuOptions(A.curClass(), df.sid)}</select>
    <select id="dfst"><option value="">كل الحالات</option><option value="ac" ${df.status === 'ac' ? 'selected' : ''}>ما تزال قائمة</option><option value="ov" ${df.status === 'ov' ? 'selected' : ''}>تم تجاوزها</option></select></div>
    ${A.table(['التاريخ', 'التلميذ', 'المادة', 'الصعوبة', 'الدرجة', 'الكفاية المستهدفة', 'ملاحظات', 'الحالة', ''], list.map(d => [fd(d.date), esc(A.stuName(d.studentId)), esc(A.subj(d.subj)), esc(A.diffLabel(d.diffId)), `<span class="tag ${lvCls(d.level)}">${LV[d.level]}</span>`, esc(d.target), esc(d.note), d.status === 'overcome' ? '<span class="tag g">تم تجاوزها</span>' : '<span class="tag o">قائمة</span>', `<button class="btn sm l" data-act="togDiag" data-id="${d.id}">${d.status === 'overcome' ? 'إعادة فتح' : '✔ تجاوزها'}</button> <button class="btn sm r" data-act="delDiag" data-id="${d.id}">🗑️</button>`]))}</div>`;
    $('#dfs').onchange = e => { df.subj = e.target.value; A.render(); }; $('#dft').onchange = e => { df.sid = e.target.value; A.render(); }; $('#dfst').onchange = e => { df.status = e.target.value; A.render(); };
  };
  ACT.togDiag = el => { const d = A.S.diagnoses.find(x => x.id === el.dataset.id); d.status = d.status === 'overcome' ? 'active' : 'overcome'; A.save('diagnoses'); A.render(); };
  ACT.delDiag = el => { A.S.diagnoses = A.S.diagnoses.filter(x => x.id !== el.dataset.id); A.save('diagnoses'); A.render(); A.toast('تم الحذف'); };
  ACT.diagForm = el => {
    const st = A.students(); if (!st.length) { A.toast('لا يوجد تلاميذ'); return; }
    const S = A.S.settings;
    A.modal(`<h3>تشخيص صعوبات التعلم</h3><form id="dg"><div class="f2">
    <label class="f"><span>التلميذ</span><select name="studentId" required>${A.stuOptions(A.curClass(), el.dataset.sid)}</select></label>
    <label class="f"><span>المادة</span><select name="subj" id="dsub">${A.subjOptions(S.subjects[0].id)}</select></label>
    <label class="f"><span>تاريخ التشخيص</span><input type="date" name="date" value="${today()}" required></label>
    <label class="f"><span>الكفاية / التعلم المستهدف</span><input name="target" placeholder="مثال: قراءة نص قصير بطلاقة"></label></div>
    <label class="f"><span>اختر الصعوبة أو الصعوبات وحدد درجتها</span></label><div id="dlist"></div>
    <label class="f"><span>ملاحظات</span><textarea name="note"></textarea></label>
    <div class="foot"><button class="btn">حفظ التشخيص</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    const draw = () => { const sb = $('#dsub').value; $('#dlist').innerHTML = S.diffs.filter(d => d.subj === sb).map(d => `<div class="row" style="margin-bottom:4px"><label style="flex:1 1 60%"><input type="checkbox" name="dif" value="${d.id}"> ${esc(d.label)}</label><select name="lv_${d.id}" style="flex:0 0 110px"><option value="simple">بسيطة</option><option value="mid" selected>متوسطة</option><option value="severe">شديدة</option></select></div>`).join('') || '<div class="mut">لا توجد صعوبات لهذه المادة — أضفها من الإعدادات.</div>'; };
    draw(); $('#dsub').onchange = draw;
    $('#dg').onsubmit = e => {
      e.preventDefault(); const f = A.formData(e.target); const sel = [].concat(f.dif || []); if (!sel.length) { A.toast('اختر صعوبة واحدة على الأقل'); return; }
      sel.forEach(id => {
        const lv = f['lv_' + id], ex = A.S.diagnoses.find(d => d.studentId === f.studentId && d.diffId === id && d.status !== 'overcome');
        if (ex) Object.assign(ex, { level: lv, date: f.date, note: f.note, target: f.target });
        else A.S.diagnoses.push({ id: uid(), studentId: f.studentId, subj: f.subj, diffId: id, level: lv, date: f.date, note: f.note, target: f.target, status: 'active' });
      });
      A.save('diagnoses'); A.closeModal(); A.render(); A.toast('تم تسجيل التشخيص');
    };
  };
  A.diagData = (cid = A.curClass()) => {
    const S = A.S, st = A.students(cid), ids = new Set(st.map(s => s.id)), act = S.diagnoses.filter(d => d.status !== 'overcome' && ids.has(d.studentId));
    const perSubj = S.settings.subjects.map(sb => ({ sb, n: new Set(act.filter(d => d.subj === sb.id).map(d => d.studentId)).size }));
    const byDiff = {}; act.forEach(d => (byDiff[d.diffId] = byDiff[d.diffId] || new Set()).add(d.studentId));
    const prev = Object.entries(byDiff).map(([k, v]) => ({ id: k, n: v.size, pct: pc(v.size, st.length), sids: [...v], subj: (S.settings.diffs.find(x => x.id === k) || {}).subj })).sort((a, b) => b.n - a.n);
    const byClass = S.classes.filter(c => cid === 'all' || c.id === cid).map(c => { const cs = A.students(c.id), ci = new Set(cs.map(s => s.id)); return { c, n: cs.length, per: S.settings.subjects.map(sb => new Set(S.diagnoses.filter(d => d.status !== 'overcome' && d.subj === sb.id && ci.has(d.studentId)).map(d => d.studentId)).size) }; });
    return { st, perSubj, prev, shared: prev.filter(p => p.n >= 2), urgent: A.urgent(cid), byClass };
  };
  const diagAnalysis = () => {
    const D = A.diagData(), S = A.S;
    $('#dbody').innerHTML = `<div class="grid stats" style="margin-bottom:12px">${D.perSubj.map(x => `<div class="stat r"><b>${x.n}</b><span>متعثرون في ${esc(x.sb.name)} (${pc(x.n, D.st.length)}%)</span></div>`).join('')}<div class="stat o"><b>${D.urgent.length}</b><span>حالات تحتاج دعماً مستعجلاً</span></div></div>
    <div class="grid g2"><div class="card"><h3>المتعثرون في كل مادة</h3><div class="chart-box"><canvas id="dc1"></canvas></div></div>
    <div class="card"><h3>أكثر الصعوبات انتشاراً</h3><div class="chart-box"><canvas id="dc2"></canvas></div></div></div>
    <div class="card"><h3>نسبة انتشار كل صعوبة</h3>${A.table(['الصعوبة', 'المادة', 'عدد التلاميذ', 'النسبة', ''], D.prev.map(p => [esc(A.diffLabel(p.id)), esc(A.subj(p.subj)), p.n, `${p.pct}%`, `<div class="bar"><i style="width:${Math.min(100, p.pct)}%"></i></div>`]))}</div>
    <div class="card"><h3>الصعوبات المشتركة (تلميذان فأكثر) — أساس تكوين مجموعات الدعم</h3>${D.shared.length ? D.shared.map(p => `<p><b>${esc(A.subj(p.subj))} — ${esc(A.diffLabel(p.id))}</b> (${p.n}): ${p.sids.map(s => `<span class="tag">${esc(A.stuName(s))}</span>`).join('')}</p>`).join('') : '<div class="empty">لا توجد صعوبات مشتركة بعد</div>'}
    <button class="btn g" data-act="autoGroups">🤝 اقتراح مجموعات دعم تلقائياً</button></div>
    <div class="card"><h3>🚨 تلاميذ يحتاجون دعماً مستعجلاً</h3><p class="mut">المعيار: صعوبة شديدة واحدة على الأقل، أو 3 صعوبات نشطة فأكثر في مادة واحدة.</p>${A.table(['التلميذ', 'القسم', 'المادة', 'عدد الصعوبات', 'الشديدة', 'مدرج في دعم؟'], D.urgent.map(u => { const inG = S.supports.some(g => g.studentIds.includes(u.studentId) && g.subj === u.subj); return [`<a href="#" data-act="profileStu" data-id="${u.studentId}">${esc(A.stuName(u.studentId))}</a>`, esc(A.clsName((A.stu(u.studentId) || {}).classId)), esc(A.subj(u.subj)), u.n, u.severe, inG ? '<span class="tag g">نعم</span>' : '<span class="tag r">لا</span>']; }))}</div>
    <div class="card"><h3>مقارنة الصعوبات حسب الأقسام والمستويات</h3>${A.table(['القسم', 'المستوى', 'التلاميذ', ...S.settings.subjects.map(s => 'متعثرون: ' + esc(s.name))], D.byClass.map(x => [esc(x.c.name), (A.LEVELS[x.c.level - 1] || '') + ' ابتدائي', x.n, ...x.per.map(v => `${v} (${pc(v, x.n)}%)`)]))}
    <div class="chart-box" style="margin-top:10px"><canvas id="dc3"></canvas></div></div>`;
    A.chart('dc1', 'bar', D.perSubj.map(x => x.sb.name), [{ label: 'عدد المتعثرين', data: D.perSubj.map(x => x.n) }]);
    const top = D.prev.slice(0, 8); A.chart('dc2', 'bar', top.map(p => A.diffLabel(p.id)), [{ label: 'عدد التلاميذ', data: top.map(p => p.n) }], { indexAxis: 'y', scales: { x: { beginAtZero: true, ticks: { precision: 0 } } } });
    A.chart('dc3', 'bar', D.byClass.map(x => x.c.name), S.settings.subjects.map((s, i) => ({ label: s.name, data: D.byClass.map(x => x.per[i]) })));
  };

  /* ================= الدعم ================= */
  A.improvement = cid => {
    const ids = A.sids(cid); let n = 0, up = 0;
    A.S.supports.forEach(g => g.studentIds.filter(s => ids.has(s)).forEach(s => { const p = A.numv(g.pre?.[s]), q = A.numv(g.post?.[s]); if (p != null && q != null) { n++; if (q > p) up++; } }));
    return n ? Math.round(up * 100 / n) : null;
  };
  const gInfo = g => {
    const done = (g.sessions || []).length; const rows = g.studentIds.map(s => { const p = A.numv(g.pre?.[s]), q = A.numv(g.post?.[s]); return { s, p, q, d: p != null && q != null ? (q - p) / (g.scale || 10) * 100 : null }; });
    const dd = rows.filter(r => r.d != null);
    const ov = Object.values(g.outcomes || {}).flatMap(o => Object.values(o));
    return { done, rows, impr: dd.length ? Math.round(mark(dd, r => r.d > 0) * 100 / dd.length) : null, mean: dd.length ? avg(dd.map(r => r.d)) : null, overcome: mark(ov, v => v === 'overcome'), remain: mark(ov, v => v !== 'overcome') };
  };
  A.gInfo = gInfo;
  V.support = {
    title: '🤝 الدعم التربوي وتتبع أثره',
    render(box) {
      const cid = A.curClass(), gl = A.S.supports.filter(g => cid === 'all' || g.classId === cid);
      box.innerHTML = `<div class="row"><button class="btn" data-act="grpForm">➕ مجموعة / خطة دعم</button><button class="btn g" data-act="autoGroups">✨ اقتراح مجموعات من التشخيص</button></div>
      <div class="grid g2">${gl.map(g => { const i = gInfo(g); return `<div class="card"><h3>${esc(g.name)} <span class="tag">${g.studentIds.length === 1 ? 'خطة فردية' : 'مجموعة'}</span></h3>
      <div class="mut">${esc(A.subj(g.subj))} · ${esc(A.clsName(g.classId))} · الكفاية: ${esc(g.target) || '—'}</div>
      <div style="margin:8px 0">${g.diffIds.map(d => `<span class="tag o">${esc(A.diffLabel(d))}</span>`).join('')}</div>
      <div class="grid stats" style="margin:8px 0"><div class="stat"><b>${g.studentIds.length}</b><span>متعلمون</span></div><div class="stat g"><b>${i.done}/${g.planned || 0}</b><span>الحصص المنجزة</span></div><div class="stat g"><b>${i.impr == null ? '—' : i.impr + '%'}</b><span>نسبة التحسن</span></div></div>
      <div class="row"><button class="btn sm" data-act="grpOpen" data-id="${g.id}">فتح الخطة</button><button class="btn sm l" data-act="grpForm" data-id="${g.id}">تعديل</button><button class="btn sm r" data-act="delGrp" data-id="${g.id}">حذف</button></div></div>`; }).join('') || '<div class="card empty">لا توجد مجموعات دعم. أنشئ مجموعة أو اقترح مجموعات تلقائياً من نتائج التشخيص.</div>'}</div>`;
    }
  };
  ACT.delGrp = el => { const g = A.S.supports.find(x => x.id === el.dataset.id); A.confirm(`حذف خطة الدعم «${g.name}»؟`, () => A.removeWithUndo('الخطة', () => A.S.supports = A.S.supports.filter(x => x.id !== g.id)), 'حذف'); };
  ACT.autoGroups = () => {
    const cid = A.curClass(), D = A.diagData(cid);
    const cand = D.shared.filter(p => !A.S.supports.some(g => g.diffIds.includes(p.id) && p.sids.every(s => g.studentIds.includes(s))));
    if (!cand.length) { A.toast('لا توجد اقتراحات جديدة: لا صعوبات مشتركة غير مغطاة بالدعم'); return; }
    A.modal(`<h3>مجموعات الدعم المقترحة</h3><p class="mut">كل اقتراح يجمع التلاميذ الذين يشتركون في الصعوبة نفسها. حدد ما تريد إنشاءه.</p><form id="ag">${cand.map((p, i) => `<label class="card" style="display:block"><input type="checkbox" name="g" value="${i}" checked> <b>${esc(A.subj(p.subj))} — ${esc(A.diffLabel(p.id))}</b><div>${p.sids.map(s => `<span class="tag">${esc(A.stuName(s))}</span>`).join('')}</div></label>`).join('')}
    <div class="foot"><button class="btn g">إنشاء المجموعات المحددة</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`);
    $('#ag').onsubmit = e => {
      e.preventDefault(); const sel = [].concat(A.formData(e.target).g || []);
      sel.forEach(i => { const p = cand[i], cl = (A.stu(p.sids[0]) || {}).classId; A.S.supports.push({ id: uid(), name: `دعم ${A.subj(p.subj)}: ${A.diffLabel(p.id)}`, classId: cl, subj: p.subj, diffIds: [p.id], target: '', activities: '', start: today(), weeks: 4, planned: 8, scale: A.S.settings.scale, studentIds: p.sids, sessions: [], pre: {}, post: {}, outcomes: {}, notes: '', created: today() }); });
      A.save('supports'); A.closeModal(); A.render(); A.toast(`تم إنشاء ${sel.length} مجموعة`);
    };
  };
  ACT.grpForm = el => {
    if (!A.S.classes.length) { A.toast('أضف قسماً أولاً'); return; }
    const cur = A.curClass(), g = el.dataset.id ? A.S.supports.find(x => x.id === el.dataset.id) : { name: '', classId: cur === 'all' ? A.S.classes[0].id : cur, subj: A.S.settings.subjects[0].id, diffIds: [], target: '', activities: '', start: today(), weeks: 4, planned: 8, scale: A.S.settings.scale, studentIds: [], sessions: [], pre: {}, post: {}, outcomes: {}, notes: '' };
    A.modal(`<h3>${g.id ? 'تعديل خطة الدعم' : 'خطة دعم جديدة'}</h3><form id="gf"><div class="f2">
    <label class="f"><span>اسم المجموعة / الخطة</span><input name="name" required value="${esc(g.name)}"></label>
    <label class="f"><span>القسم</span><select name="classId" id="gcl">${A.classOptions(g.classId)}</select></label>
    <label class="f"><span>المادة</span><select name="subj" id="gsb">${A.subjOptions(g.subj)}</select></label>
    <label class="f"><span>الكفاية / التعلم المستهدف</span><input name="target" value="${esc(g.target)}"></label>
    <label class="f"><span>تاريخ البداية</span><input type="date" name="start" value="${g.start}"></label>
    <label class="f"><span>المدة (بالأسابيع)</span><input type="number" name="weeks" min="1" value="${g.weeks}"></label>
    <label class="f"><span>عدد الحصص المبرمجة</span><input type="number" name="planned" min="1" value="${g.planned}"></label>
    <label class="f"><span>سلم التقويم القبلي/البعدي</span><input type="number" name="scale" min="1" value="${g.scale}"></label></div>
    <label class="f"><span>الصعوبات المستهدفة</span></label><div id="gdf"></div>
    <label class="f"><span>الأنشطة والتمارين المقترحة</span><textarea name="activities">${esc(g.activities)}</textarea></label>
    <label class="f"><span>المتعلمون (الذين لديهم صعوبة مستهدفة نشطة مؤشر عليهم تلقائياً عند اختيار الصعوبات)</span></label><div id="gst"></div>
    <div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" data-act="closeModal">إلغاء</button></div></form>`, true);
    let dsel = new Set(g.diffIds), ssel = new Set(g.studentIds);
    const diffs = () => { const sb = $('#gsb').value; $('#gdf').innerHTML = A.S.settings.diffs.filter(d => d.subj === sb).map(d => `<label style="display:block"><input type="checkbox" class="dd" value="${d.id}" ${dsel.has(d.id) ? 'checked' : ''}> ${esc(d.label)}</label>`).join(''); document.querySelectorAll('.dd').forEach(c => c.onchange = () => { c.checked ? dsel.add(c.value) : dsel.delete(c.value); stu(true); }); };
    const stu = auto => {
      const cl = $('#gcl').value; const sts = A.students(cl);
      if (auto) sts.forEach(s => { if (A.S.diagnoses.some(d => d.studentId === s.id && d.status !== 'overcome' && dsel.has(d.diffId))) ssel.add(s.id); });
      $('#gst').innerHTML = sts.map(s => `<label style="display:inline-block;margin:2px 8px"><input type="checkbox" class="ds" value="${s.id}" ${ssel.has(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('');
      document.querySelectorAll('.ds').forEach(c => c.onchange = () => c.checked ? ssel.add(c.value) : ssel.delete(c.value));
    };
    diffs(); stu(); $('#gsb').onchange = () => { dsel = new Set(); diffs(); }; $('#gcl').onchange = () => { ssel = new Set(); stu(true); };
    $('#gf').onsubmit = e => {
      e.preventDefault(); const f = A.formData(e.target); if (!ssel.size) { A.toast('اختر متعلماً واحداً على الأقل'); return; }
      A.upsert('supports', { ...g, id: g.id || uid(), ...f, weeks: +f.weeks, planned: +f.planned, scale: +f.scale, diffIds: [...dsel], studentIds: [...ssel], created: g.created || today() }).then(() => { A.closeModal(); A.render(); A.toast('تم الحفظ'); });
    };
  };
  let gtab = 'info';
  ACT.grpOpen = el => { gtab = 'info'; grpModal(el.dataset.id); };
  const grpModal = id => {
    const g = A.S.supports.find(x => x.id === id), i = gInfo(g);
    const T = (k, l) => `<button data-act="gTab" data-t="${k}" data-id="${id}" class="${gtab === k ? 'on' : ''}">${l}</button>`;
    let body = '';
    if (gtab === 'info') {
      body = `<p class="mut">${esc(A.subj(g.subj))} · ${esc(A.clsName(g.classId))} · ${fd(g.start)} · ${g.weeks} أسابيع · ${g.planned} حصة</p><p>الكفاية: ${esc(g.target) || '—'}</p><p>الأنشطة: ${esc(g.activities) || '—'}</p>
      <div class="grid stats"><div class="stat g"><b>${i.done}/${g.planned}</b><span>الحصص المنجزة</span></div><div class="stat g"><b>${i.impr == null ? '—' : i.impr + '%'}</b><span>نسبة المتحسنين</span></div><div class="stat"><b>${i.mean == null ? '—' : r1(i.mean) + ' نقطة'}</b><span>متوسط التطور</span></div><div class="stat g"><b>${i.overcome}</b><span>صعوبات تم تجاوزها</span></div><div class="stat r"><b>${i.remain}</b><span>ما تزال قائمة</span></div></div>
      <label class="f" style="margin-top:10px"><span>ملاحظات الأستاذ</span><textarea id="gnote">${esc(g.notes)}</textarea></label><button class="btn sm" id="gnsave">حفظ الملاحظات</button>`;
    } else if (gtab === 'ses') {
      body = `<button class="btn sm" data-act="sesForm" data-id="${id}">➕ تسجيل حصة</button>${A.table(['التاريخ', 'النشاط المنجز', 'الحاضرون', 'ملاحظات', ''], (g.sessions || []).slice().sort((a, b) => b.date.localeCompare(a.date)).map(s => [fd(s.date), esc(s.activity), `${mark(Object.values(s.att || {}), v => v)}/${g.studentIds.length}`, esc(s.note), `<button class="btn sm r" data-act="delSes" data-id="${id}" data-sid="${s.id}">🗑️</button>`]))}`;
    } else if (gtab === 'eval') {
      body = `<p class="mut">أدخل نقط التقويم القبلي والبعدي (من ${g.scale}). يمكنك جلب النقط القبلية من آخر تقويم في المادة قبل تاريخ بداية الدعم.</p><button class="btn sm l" id="fetchpre">⬇️ جلب القبلي من التقويمات</button>
      <form id="evf">${A.table(['المتعلم', 'قبلي', 'بعدي', 'التطور', 'المؤشر'], i.rows.map(r => [esc(A.stuName(r.s)), `<input type="number" step="any" name="pre_${r.s}" value="${r.p ?? ''}" style="max-width:90px">`, `<input type="number" step="any" name="post_${r.s}" value="${r.q ?? ''}" style="max-width:90px">`, r.d == null ? '—' : (r.d > 0 ? '+' : '') + r1(r.d) + ' نقطة', r.d == null ? '' : `<span class="tag ${r.d > 0 ? 'g' : r.d < 0 ? 'r' : ''}">${r.d > 0 ? 'تحسن' : r.d < 0 ? 'تراجع' : 'استقرار'}</span>`]))}<div class="foot"><button class="btn g">💾 حفظ التقويم</button></div></form><div class="chart-box" style="height:220px"><canvas id="evc"></canvas></div>`;
    } else {
      body = `<p class="mut">حدد لكل متعلم ما إذا تم تجاوز الصعوبة. يُحدَّث سجل التشخيص تلقائياً.</p><form id="ouf">${g.studentIds.map(s => `<h3 style="margin:10px 0 4px">${esc(A.stuName(s))}</h3>${g.diffIds.map(d => { const ds = A.S.diagnoses.find(x => x.studentId === s && x.diffId === d); const v = g.outcomes?.[s]?.[d] || (ds && ds.status === 'overcome' ? 'overcome' : 'remain'); return `<div class="row"><span style="flex:1 1 60%">${esc(A.diffLabel(d))}${ds ? '' : ' <span class="mut">(غير مشخصة)</span>'}</span><select name="o_${s}_${d}" style="flex:0 0 160px"><option value="remain" ${v === 'remain' ? 'selected' : ''}>ما تزال تحتاج تدخلاً</option><option value="overcome" ${v === 'overcome' ? 'selected' : ''}>تم تجاوزها ✔</option></select></div>`; }).join('')}`).join('')}<div class="foot"><button class="btn g">💾 حفظ</button></div></form>`;
    }
    A.modal(`<h3>🤝 ${esc(g.name)}</h3><div class="tabs">${T('info', 'نظرة عامة')}${T('ses', 'الحصص والحضور')}${T('eval', 'التقويم القبلي/البعدي')}${T('out', 'الصعوبات المتجاوزة')}<button data-act="repGrp" data-id="${id}" data-fmt="pdf">📄 تقرير</button></div>${body}`, true);
    if (gtab === 'info') $('#gnsave').onclick = () => { g.notes = $('#gnote').value; A.save('supports'); A.toast('تم الحفظ'); };
    if (gtab === 'eval') {
      A.chart('evc', 'bar', i.rows.map(r => A.stuName(r.s)), [{ label: 'قبلي', data: i.rows.map(r => r.p ?? 0), backgroundColor: '#f0a030' }, { label: 'بعدي', data: i.rows.map(r => r.q ?? 0) }]);
      $('#fetchpre').onclick = () => {
        g.studentIds.forEach(s => { const prev = A.sd(s).grades.filter(x => x.a.subj === g.subj && x.a.date <= g.start && x.a.type !== 'تقويم بعدي').pop(); if (prev) document.querySelector(`[name=pre_${s}]`).value = r1(prev.pct * g.scale / 100); });
        A.toast('تم جلب النقط القبلية — اضغط حفظ');
      };
      $('#evf').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); g.pre = {}; g.post = {}; g.studentIds.forEach(s => { const p = num(f['pre_' + s]), q = num(f['post_' + s]); if (p != null) g.pre[s] = p; if (q != null) g.post[s] = q; }); A.save('supports'); grpModal(id); A.toast('تم حفظ التقويم'); };
    }
    if (gtab === 'out') $('#ouf').onsubmit = e => {
      e.preventDefault(); const f = A.formData(e.target); g.outcomes = g.outcomes || {};
      g.studentIds.forEach(s => { g.outcomes[s] = g.outcomes[s] || {}; g.diffIds.forEach(d => { const v = f[`o_${s}_${d}`]; g.outcomes[s][d] = v; const ds = A.S.diagnoses.find(x => x.studentId === s && x.diffId === d); if (ds) ds.status = v === 'overcome' ? 'overcome' : 'active'; }); });
      A.save('supports', 'diagnoses'); grpModal(id); A.toast('تم تحديث التشخيص');
    };
  };
  ACT.gTab = el => { gtab = el.dataset.t; grpModal(el.dataset.id); };
  ACT.sesForm = el => {
    const g = A.S.supports.find(x => x.id === el.dataset.id);
    A.modal(`<h3>تسجيل حصة دعم</h3><form id="sf"><div class="f2"><label class="f"><span>التاريخ</span><input type="date" name="date" value="${today()}" required></label><label class="f"><span>النشاط المنجز</span><input name="activity" required></label></div>
    ${A.table(['المتعلم', 'حاضر', 'الإنجاز'], g.studentIds.map(s => [esc(A.stuName(s)), `<input type="checkbox" name="att_${s}" checked>`, `<select name="dn_${s}"><option value="yes">تحقق</option><option value="part">تحقق جزئياً</option><option value="no">لم يتحقق</option></select>`]))}
    <label class="f"><span>ملاحظات</span><textarea name="note"></textarea></label><div class="foot"><button class="btn">حفظ</button><button type="button" class="btn l" id="sback">رجوع</button></div></form>`);
    $('#sback').onclick = () => { gtab = 'ses'; grpModal(g.id); };
    $('#sf').onsubmit = e => { e.preventDefault(); const f = A.formData(e.target); const att = {}, done = {}; g.studentIds.forEach(s => { att[s] = !!f['att_' + s]; done[s] = f['dn_' + s]; }); (g.sessions = g.sessions || []).push({ id: uid(), date: f.date, activity: f.activity, note: f.note, att, done }); A.save('supports'); gtab = 'ses'; grpModal(g.id); };
  };
  ACT.delSes = el => { const g = A.S.supports.find(x => x.id === el.dataset.id); g.sessions = g.sessions.filter(s => s.id !== el.dataset.sid); A.save('supports'); grpModal(g.id); };
})();
