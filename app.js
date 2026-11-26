/* إدارة قسمي | Ma Classe — النواة: قاعدة البيانات، الدخول، الواجهة، التوجيه */
const App = (() => {
  const A = { views: {}, acts: {}, S: null, charts: [] };
  const TABLES = ['classes', 'students', 'absences', 'behaviors', 'assessments', 'diagnoses', 'supports', 'docs'];

  /* ---------- أدوات ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const fd = s => { if (!s) return ''; const [y, m, d] = String(s).slice(0, 10).split('-'); return d ? `${d}/${m}/${y}` : s; };
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
  const avg = a => { const x = a.filter(v => v != null && !isNaN(v)); return x.length ? x.reduce((p, c) => p + c, 0) / x.length : null; };
  const r1 = v => v == null ? '—' : (Math.round(v * 100) / 100).toString();
  const pc = (a, b) => b ? Math.round(a * 1000 / b) / 10 : 0;
  const schoolYear = () => { const d = new Date(); const y = d.getFullYear(); return d.getMonth() >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`; };
  Object.assign(A, { $, esc, uid, today, fd, num, avg, r1, pc });

  /* ---------- الإعدادات الافتراضية ---------- */
  const DIFFS = {
    ar: ['عدم التمييز بين الحروف المتشابهة', 'صعوبة القراءة وفك الرموز', 'ضعف الطلاقة القرائية', 'صعوبة فهم المقروء', 'ضعف الرصيد اللغوي', 'صعوبة تركيب الجمل', 'أخطاء الإملاء', 'صعوبة التعبير الكتابي', 'صعوبة القواعد والتراكيب والصرف', 'ضعف التواصل الشفهي'],
    fr: ['عدم التعرف على الحروف', 'صعوبة الربط بين الحرف والصوت', 'صعوبة قراءة المقاطع والكلمات', 'ضعف الطلاقة القرائية', 'صعوبة فهم النصوص', 'ضعف الرصيد المعجمي', 'صعوبة تركيب الجمل', 'صعوبات الإملاء والكتابة', 'صعوبة التواصل الشفهي'],
    ma: ['صعوبة قراءة وكتابة الأعداد', 'صعوبة التمييز بين الوحدات والعشرات والمئات', 'صعوبة ترتيب ومقارنة الأعداد', 'صعوبة الجمع والطرح', 'صعوبة الضرب والقسمة', 'صعوبة الحساب الذهني', 'صعوبة حل المسائل', 'صعوبة القياس والتحويلات', 'صعوبة التعرف على الأشكال الهندسية', 'صعوبة استثمار المكتسبات الرياضية']
  };
  const defaultSettings = () => ({
    teacher: '', school: '', year: schoolYear(), photo: '', logo: '', primary: '#0f6296', secondary: '#2eb872',
    scale: 10, cur: 'all', autoLock: 0, country: '212', lastBackup: '', demo: false,
    subjects: [{ id: 'ar', name: 'اللغة العربية' }, { id: 'fr', name: 'اللغة الفرنسية' }, { id: 'ma', name: 'الرياضيات' }],
    diffs: Object.entries(DIFFS).flatMap(([s, l]) => l.map((label, i) => ({ id: s + (i + 1), subj: s, label }))),
    btypes: [{ id: 'pos', label: 'سلوك إيجابي', pts: 2 }, { id: 'part', label: 'المشاركة والتفاعل', pts: 1 }, { id: 'disc', label: 'الانضباط واحترام القواعد', pts: 1 }, { id: 'coop', label: 'التعاون مع الزملاء', pts: 1 }, { id: 'hw', label: 'إنجاز الواجبات', pts: 1 }, { id: 'watch', label: 'سلوك يستدعي المواكبة', pts: -1 }, { id: 'inc', label: 'حادثة تربوية', pts: -2 }]
  });

  A.defaults = defaultSettings;

  /* ---------- قاعدة البيانات (IndexedDB، مع احتياط localStorage) ---------- */
  let idb = null;
  const openDB = () => new Promise(res => {
    try {
      const r = indexedDB.open('maclasse', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { idb = r.result; res(); };
      r.onerror = () => res();
    } catch (e) { res(); }
  });
  const kvGet = k => new Promise(res => {
    if (!idb) { try { res(JSON.parse(localStorage.getItem('mc_' + k))); } catch (e) { res(null); } return; }
    const q = idb.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result ?? null); q.onerror = () => res(null);
  });
  const kvSet = (k, v) => new Promise(res => {
    if (!idb) { try { localStorage.setItem('mc_' + k, JSON.stringify(v)); } catch (e) { } res(); return; }
    const t = idb.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => res();
  });
  A.save = (...names) => { names = names.length ? names : [...TABLES, 'settings', 'auth']; return Promise.all(names.map(n => kvSet(n, A.S[n]))); };
  const loadAll = async () => {
    A.S = {};
    for (const t of TABLES) A.S[t] = (await kvGet(t)) || [];
    A.S.settings = Object.assign(defaultSettings(), (await kvGet('settings')) || {});
    A.S.auth = (await kvGet('auth')) || {};
  };
  A.snapshot = () => JSON.stringify(A.S);
  A.restore = async snap => { A.S = JSON.parse(snap); await A.save(); A.render(); };

  /* ---------- مصادقة ---------- */
  const hash = async (pw, salt) => {
    const data = new TextEncoder().encode(salt + '|' + pw);
    if (window.crypto && crypto.subtle) { const b = await crypto.subtle.digest('SHA-256', data); return [...new Uint8Array(b)].map(x => pad(x.toString(16))).join(''); }
    let h = 5381; for (const c of data) h = ((h << 5) + h + c) >>> 0; return 'x' + h;
  };
  A.hash = hash;
  const loggedIn = () => sessionStorage.getItem('mc_in') === '1';
  let lockTimer = null;
  const armLock = () => {
    clearTimeout(lockTimer);
    const m = A.S.settings.autoLock; if (!m || !loggedIn()) return;
    lockTimer = setTimeout(() => { sessionStorage.removeItem('mc_in'); A.render(); }, m * 60000);
  };
  ['click', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, () => armLock(), { passive: true }));

  const authScreen = setup => {
    const s = A.S.settings;
    $('#root').innerHTML = `<div class="login"><div class="box"><img src="logo.svg" alt="">
    <h1>إدارة قسمي</h1><p>منصة ذكية لتدبير القسم وتتبع التعلمات</p>
    <form id="authf">
    ${setup ? `<label class="f"><span>اسم الأستاذ(ة)</span><input name="teacher" required></label>
    <label class="f"><span>المؤسسة</span><input name="school" placeholder="مثال: مجموعة مدارس ..."></label>` : ''}
    <label class="f"><span>${setup ? 'اختر كلمة مرور (4 أحرف على الأقل)' : 'كلمة المرور'}</span><input type="password" name="pw" required minlength="4" autocomplete="${setup ? 'new-password' : 'current-password'}"></label>
    ${setup ? `<label class="f"><span>تأكيد كلمة المرور</span><input type="password" name="pw2" required></label>
    <label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="demo" checked><span style="margin:0">تحميل بيانات تجريبية (يمكن حذفها لاحقاً بنقرة واحدة)</span></label>` : ''}
    <div class="err" id="autherr"></div>
    <button class="btn" style="width:100%">${setup ? 'إنشاء الحساب وبدء الاستعمال' : 'دخول'}</button></form>
    ${setup ? '' : `<p style="margin-top:12px;font-size:12px"><a href="#" id="forgot">نسيت كلمة المرور؟</a></p>`}
    <p style="font-size:11px;margin-top:10px">تُحفظ البيانات داخل هذا الجهاز فقط.</p></div></div>`;
    $('#authf').onsubmit = async e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const err = $('#autherr');
      if (setup) {
        if (f.pw !== f.pw2) { err.textContent = 'كلمتا المرور غير متطابقتين'; return; }
        const salt = uid(); A.S.auth = { salt, hash: await hash(f.pw, salt) };
        s.teacher = f.teacher.trim(); s.school = (f.school || '').trim();
        await A.save('auth', 'settings');
        sessionStorage.setItem('mc_in', '1');
        if (f.demo) { A.loadDemo(); await A.save(); }
        location.hash = '#/dashboard'; A.render();
      } else {
        if (await hash(f.pw, A.S.auth.salt) === A.S.auth.hash) { sessionStorage.setItem('mc_in', '1'); A.render(); }
        else err.textContent = 'كلمة المرور غير صحيحة';
      }
    };
    const fg = $('#forgot');
    if (fg) fg.onclick = async e => {
      e.preventDefault();
      if (confirm('لا يمكن استرجاع كلمة المرور. إعادة الضبط ستحذف كل البيانات المحفوظة في هذا الجهاز نهائياً. هل تريد المتابعة؟') && confirm('تأكيد أخير: حذف جميع البيانات؟')) {
        A.S = null; await loadFresh(); A.render();
      }
    };
  };
  const loadFresh = async () => { A.S = { settings: defaultSettings(), auth: {} }; TABLES.forEach(t => A.S[t] = []); await A.save(); };

  /* ---------- نوافذ وإشعارات ---------- */
  A.modal = (html, wide) => {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="modal ${wide ? 'wide' : ''}"><button class="x" data-act="closeModal" aria-label="إغلاق">✕</button>${html}</div>`;
    m.onmousedown = e => { if (e.target === m) A.closeModal(); };
  };
  A.closeModal = () => { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; };
  A.acts.closeModal = A.closeModal;
  let toastT;
  A.toast = (msg, undoFn) => {
    const t = $('#toast'); t.hidden = false; t.innerHTML = `<span>${esc(msg)}</span>${undoFn ? '<button id="undo">تراجع</button>' : ''}`;
    if (undoFn) $('#undo').onclick = () => { undoFn(); t.hidden = true; };
    clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, undoFn ? 9000 : 2600);
  };
  A.confirm = (msg, fn, label = 'تأكيد') => {
    A.modal(`<h3>تأكيد العملية</h3><p>${esc(msg)}</p><div class="foot"><button class="btn r" id="cfy">${esc(label)}</button><button class="btn l" data-act="closeModal">إلغاء</button></div>`);
    $('#cfy').onclick = () => { A.closeModal(); fn(); };
  };
  A.download = (blob, name) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };
  A.readFile = (file, as = 'dataURL') => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r[as === 'dataURL' ? 'readAsDataURL' : as === 'text' ? 'readAsText' : 'readAsArrayBuffer'](file); });
  A.imgResize = (file, max = 240) => A.readFile(file).then(url => new Promise(res => {
    const i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)); const c = document.createElement('canvas'); c.width = i.width * k; c.height = i.height * k; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); };
    i.onerror = () => res(url); i.src = url;
  }));

  /* ---------- بيانات مساعدة ---------- */
  A.cls = id => A.S.classes.find(c => c.id === id);
  A.clsName = id => { const c = A.cls(id); return c ? c.name : '—'; };
  A.stu = id => A.S.students.find(s => s.id === id);
  A.stuName = id => (A.stu(id) || {}).name || '—';
  A.subj = id => (A.S.settings.subjects.find(s => s.id === id) || {}).name || id;
  A.diffLabel = id => (A.S.settings.diffs.find(d => d.id === id) || {}).label || id;
  A.curClass = () => { const c = A.S.settings.cur; return c !== 'all' && A.cls(c) ? c : 'all'; };
  A.students = (cid = A.curClass()) => A.S.students.filter(s => cid === 'all' || s.classId === cid);
  A.sids = (cid) => new Set(A.students(cid).map(s => s.id));
  A.inScope = (arr, cid) => { const ids = A.sids(cid); return arr.filter(r => ids.has(r.studentId)); };
  A.levelName = l => ({ simple: 'بسيطة', mid: 'متوسطة', severe: 'شديدة' }[l] || l);
  A.initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('');
  A.avatar = s => `<span class="av">${s.photo ? `<img src="${s.photo}" alt="">` : esc(A.initials(s.name))}</span>`;
  A.classOptions = (sel, all) => (all ? `<option value="all">كل الأقسام</option>` : '') + A.S.classes.map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  A.subjOptions = sel => A.S.settings.subjects.map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  A.stuOptions = (cid, sel) => A.students(cid).map(s => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  A.upsert = (table, rec) => { const arr = A.S[table]; const i = arr.findIndex(x => x.id === rec.id); if (i >= 0) arr[i] = rec; else arr.push(rec); return A.save(table); };
  A.formData = f => { const o = {}; new FormData(f).forEach((v, k) => { if (k in o) { o[k] = [].concat(o[k], v); } else o[k] = v; }); return o; };
  A.table = (head, rows, cls = '') => `<div class="tw"><table class="${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c ?? ''}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${head.length}" class="empty">لا توجد بيانات</td></tr>`}</tbody></table></div>`;

  A.removeWithUndo = (label, fn) => {
    const snap = A.snapshot(); fn(); A.save(); A.render();
    A.toast(`تم حذف ${label}`, () => A.restore(snap));
  };
  A.removeStudentData = id => {
    A.S.students = A.S.students.filter(s => s.id !== id);
    ['absences', 'behaviors', 'diagnoses'].forEach(t => A.S[t] = A.S[t].filter(r => r.studentId !== id));
    A.S.assessments.forEach(a => { delete a.scores[id]; });
    A.S.supports.forEach(g => { g.studentIds = g.studentIds.filter(x => x !== id); delete g.pre?.[id]; delete g.post?.[id]; });
  };

  /* ---------- رسوم بيانية ---------- */
  A.palette = () => [A.S.settings.primary, A.S.settings.secondary, '#f0a030', '#d9534f', '#8e6bbf', '#3bb3c4', '#a0b84d', '#e07aa0'];
  A.chart = (id, type, labels, datasets, opt = {}) => {
    const el = document.getElementById(id); if (!el || !window.Chart) return;
    const pal = A.palette();
    datasets.forEach((d, i) => {
      if (type === 'doughnut' || type === 'pie') d.backgroundColor = d.backgroundColor || labels.map((_, j) => pal[j % pal.length]);
      else { d.backgroundColor = d.backgroundColor || pal[i % pal.length]; d.borderColor = d.borderColor || pal[i % pal.length]; }
    });
    Chart.defaults.font.family = 'Cairo, Tahoma';
    const c = new Chart(el, {
      type, data: { labels, datasets },
      options: Object.assign({ responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: datasets.length > 1 || type === 'doughnut' || type === 'pie', rtl: true, labels: { font: { family: 'Cairo' } } } }, scales: (type === 'doughnut' || type === 'pie') ? {} : { y: { beginAtZero: true, ticks: { precision: 0 } } } }, opt)
    });
    A.charts.push(c); return c;
  };
  A.destroyCharts = () => { A.charts.forEach(c => { try { c.destroy(); } catch (e) { } }); A.charts = []; };

  /* ---------- تنبيهات ---------- */
  A.alerts = () => {
    const out = [], S = A.S; const ids = A.sids('all');
    const since = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const cnt = {};
    S.absences.filter(a => a.kind === 'absence' && !a.justified && a.date >= since).forEach(a => cnt[a.studentId] = (cnt[a.studentId] || 0) + 1);
    Object.entries(cnt).filter(([k, v]) => v >= 3 && ids.has(k)).forEach(([k, v]) => out.push({ t: `${A.stuName(k)}: ${v} غيابات غير مبررة خلال 30 يوماً`, go: 'absences' }));
    const supported = new Set(S.supports.flatMap(g => g.studentIds));
    A.urgent().filter(u => !supported.has(u.studentId)).slice(0, 8).forEach(u => out.push({ t: `${A.stuName(u.studentId)}: يحتاج إلى دعم مستعجل في ${A.subj(u.subj)}`, go: 'diagnosis' }));
    const lim = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    S.supports.filter(g => g.status !== 'done' && !(g.sessions || []).some(s => s.date >= lim) && (g.created || '') < lim).forEach(g => out.push({ t: `مجموعة الدعم «${g.name}» بدون حصة منذ أسبوعين`, go: 'support' }));
    if (S.students.length && (!S.settings.lastBackup || S.settings.lastBackup < new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10))) out.push({ t: 'يُنصح بإنجاز نسخة احتياطية (آخر نسخة قبل أكثر من شهر)', go: 'settings' });
    return out;
  };
  // تلاميذ يحتاجون دعماً مستعجلاً: صعوبة شديدة نشطة، أو 3 صعوبات نشطة فأكثر في مادة واحدة
  A.urgent = (cid = 'all') => {
    const ids = A.sids(cid), by = {};
    A.S.diagnoses.filter(d => d.status !== 'overcome' && ids.has(d.studentId)).forEach(d => { const k = d.studentId + '|' + d.subj; (by[k] = by[k] || { studentId: d.studentId, subj: d.subj, n: 0, severe: 0 }); by[k].n++; if (d.level === 'severe') by[k].severe++; });
    return Object.values(by).filter(x => x.severe >= 1 || x.n >= 3);
  };

  /* ---------- الواجهة ---------- */
  const NAV = [['dashboard', '📊', 'لوحة القيادة'], ['classes', '🏫', 'الأقسام'], ['students', '👩‍🎓', 'التلاميذ'], ['absences', '🗓️', 'الغياب'], ['behavior', '⭐', 'السلوك'], ['grades', '📝', 'النتائج'], ['diagnosis', '🔍', 'التشخيص'], ['support', '🤝', 'الدعم'], ['reports', '📄', 'التقارير'], ['library', '📁', 'الوثائق']];
  A.route = () => (location.hash.replace(/^#\/?/, '') || 'dashboard');
  A.go = r => { location.hash = '#/' + r; };

  A.applyTheme = () => { const s = A.S.settings; document.documentElement.style.setProperty('--p', s.primary); document.documentElement.style.setProperty('--s', s.secondary); };

  A.render = () => {
    A.destroyCharts();
    if (!A.S.auth.hash) return authScreen(true);
    if (!loggedIn()) return authScreen(false);
    A.applyTheme(); armLock();
    const s = A.S.settings, r = A.route(), n = A.alerts().length;
    const v = A.views[r] || A.views.dashboard;
    $('#root').innerHTML = `
    <header class="top"><div class="top-in">
      <div class="icons"><button class="ibtn" data-act="notes" title="الإشعارات" aria-label="الإشعارات">🔔${n ? `<span class="badge">${n}</span>` : ''}</button>
        <button class="ibtn" data-act="profile" title="الملف الشخصي" aria-label="الملف الشخصي">${s.photo ? `<img src="${s.photo}" alt="">` : '👤'}</button></div>
      <div class="brand"><img src="${s.logo || 'logo.svg'}" alt="شعار"><h1>إدارة قسمي</h1><p>منصة ذكية لتدبير القسم وتتبع التعلمات</p></div>
      <div class="icons end">${A.installEvt && !A.standalone() ? '<button class="ibtn" data-act="installApp" title="تثبيت التطبيق" aria-label="تثبيت التطبيق">📲</button>' : ''}<button class="ibtn" data-act="goto" data-r="settings" title="الإعدادات" aria-label="الإعدادات">⚙️</button>
        <button class="ibtn" data-act="goto" data-r="about" title="حول التطبيق" aria-label="حول التطبيق">ℹ️</button></div>
    </div>
    <div class="scope"><span>القسم:</span><select id="scopeSel">${A.classOptions(A.curClass(), true)}</select><span style="margin-inline-start:auto;opacity:.9">${esc(s.year)}</span></div></header>
    <div class="shell"><nav class="nav">${NAV.map(([k, i, t]) => `<a href="#/${k}" class="${r === k ? 'on' : ''}"><span>${i}</span>${t}</a>`).join('')}</nav>
    <main id="view"></main></div>
    <nav class="bnav">${NAV.map(([k, i, t]) => `<a href="#/${k}" class="${r === k ? 'on' : ''}"><b>${i}</b>${t}</a>`).join('')}</nav>`;
    $('#scopeSel').onchange = e => { s.cur = e.target.value; A.save('settings'); A.render(); };
    const main = $('#view'); main.innerHTML = `<h2 class="pt">${v.title || ''}</h2>`;
    const box = document.createElement('div'); main.appendChild(box);
    try { v.render(box); } catch (e) { console.error(e); box.innerHTML = `<div class="card">حدث خطأ أثناء عرض الصفحة: ${esc(e.message)}</div>`; }
    window.scrollTo(0, 0);
  };

  A.acts.goto = el => A.go(el.dataset.r);
  A.acts.notes = el => {
    const old = $('.notes'); if (old) { old.remove(); return; }
    const al = A.alerts(); const d = document.createElement('div'); d.className = 'notes';
    d.innerHTML = al.length ? al.map(a => `<div><a href="#/${a.go}">${esc(a.t)}</a></div>`).join('') : '<div class="mut">لا توجد إشعارات جديدة ✅</div>';
    el.parentElement.style.position = 'relative'; el.parentElement.appendChild(d);
  };
  A.acts.profile = () => {
    const s = A.S.settings;
    A.modal(`<h3>الملف الشخصي للأستاذ</h3><div style="text-align:center"><span class="av" style="width:90px;height:90px;font-size:32px">${s.photo ? `<img src="${s.photo}">` : '👤'}</span>
    <h3 style="margin:6px 0 0">${esc(s.teacher || 'الأستاذ')}</h3><div class="mut">${esc(s.school)}</div><div class="mut">السنة الدراسية ${esc(s.year)}</div>
    <p>الأقسام: <b>${A.S.classes.length}</b> · التلاميذ: <b>${A.S.students.length}</b></p></div>
    <div class="foot"><button class="btn" data-act="goto" data-r="settings" onclick="App.closeModal()">تعديل الملف</button><button class="btn r" id="lg">تسجيل الخروج</button></div>`);
    $('#lg').onclick = () => { sessionStorage.removeItem('mc_in'); A.closeModal(); A.render(); };
  };

  document.addEventListener('click', e => {
    const n = $('.notes'); if (n && !e.target.closest('.notes') && !e.target.closest('[data-act=notes]')) n.remove();
    const el = e.target.closest('[data-act]'); if (!el) return;
    const f = A.acts[el.dataset.act]; if (f) { e.preventDefault(); f(el, e); }
  });
  window.addEventListener('hashchange', () => { if (A.S && loggedIn()) A.render(); });

  A.standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); A.installEvt = e; if (A.S && sessionStorage.getItem('mc_in') === '1') A.render(); });
  window.addEventListener('appinstalled', () => { A.installEvt = null; A.toast('تم تثبيت التطبيق بنجاح'); if (A.S) A.render(); });
  A.acts.installApp = async () => {
    if (A.installEvt) { A.installEvt.prompt(); await A.installEvt.userChoice; A.installEvt = null; A.render(); }
    else A.go('settings');
  };

  A.boot = async () => {
    await openDB(); await loadAll();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) A.toast('يتوفر إصدار جديد من التطبيق', () => { w.postMessage('skip'); location.reload(); }); }); });
    }).catch(() => { });
    A.render();
  };
  return A;
})();
