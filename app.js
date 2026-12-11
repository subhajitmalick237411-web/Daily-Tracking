(() => {
'use strict';
const P = window.PLAN;
const KEY = 'cgl-daily-tracker-v1';
const SUBJ = {
  GS:{name:'General Studies',c:'var(--gs)'}, ENG:{name:'English',c:'var(--eng)'},
  REA:{name:'Reasoning',c:'var(--rea)'}, MATH:{name:'Mathematics',c:'var(--math)'}};
const SLOT_TIME = ['8:45–10:25 AM','10:40 AM–12:20 PM','2:10–3:50 PM'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

// ---------- state
let st = {done:{}, score:{}};
try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast('Could not save: browser storage is blocked.'); } };

// ---------- dates
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const clamp = s => s < P.start ? P.start : s > P.end ? P.end : s;
const realToday = iso(new Date());
let cur = clamp(realToday), tab = 'today', calMonth = cur.slice(0,7);
const idx = {}; P.days.forEach((d,i) => idx[d[0]] = i);
const longDate = s => { const d = parse(s); return `${DOW[(d.getDay()+6)%7]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };

// ---------- tasks per day
function tasks(date) {
  const day = P.days[idx[date]];
  if (!day) return [];
  const [, slots, flag] = day;
  const T = [];
  if (!slots) {
    return [
      ['gs','General Studies revision (this week\u2019s lectures)','8:00–9:00 AM','var(--gs)'],
      ['math','Mathematics problem-solving','9:00–10:00 AM','var(--math)'],
      ['eng','English vocabulary and grammar revision','10:30–11:30 AM','var(--eng)'],
      ['rea','Reasoning practice','11:30 AM–12:30 PM','var(--rea)'],
      ['backlog','Backlog make-up lecture (skip if no backlog)','2:30–4:10 PM','var(--mute)'],
      ['mock','Weekly mock test','5:00–6:00 PM','var(--ink)'],
      ['analysis','Mock analysis and error notebook','6:00–6:45 PM','var(--ink)'],
      ['ma','M.A. English Literature','7:00–8:30 PM','var(--ma)']
    ].map(([k,t,time,c]) => ({id:`${date}:${k}`, title:t, meta:time, c, k}));
  }
  const lec = i => {
    const s = slots[i];
    if (!s) return {id:`${date}:s${i}`, free:true, title:'Free slot: rest or PYQ review', meta:SLOT_TIME[i], c:'var(--mute)', k:'free'};
    return {id:`${date}:s${i}`, lec:s, title:`${SUBJ[s[0]].name} · Lecture ${s[1]}`, sub:s[2], meta:`${SLOT_TIME[i]} · 100 min`, c:SUBJ[s[0]].c, k:'lec', star:(flag&2)&&i===2};
  };
  T.push(lec(0), lec(1),
    {id:`${date}:ma`, title:'M.A. English Literature', meta:'12:20–1:50 PM · 90 min', c:'var(--ma)', k:'ma'},
    lec(2),
    {id:`${date}:pyq`, title:'SSC practice and PYQs', meta:'8:30–9:30 PM · 60 min', c:'var(--pyq)', k:'pyq'});
  return T;
}
const real = date => tasks(date).filter(t => !t.free);
const isDone = id => !!st.done[id];
const dayFrac = date => { const r = real(date); return r.length ? r.filter(t => isDone(t.id)).length / r.length : 0; };
const dayFull = date => dayFrac(date) === 1;

// ---------- lecture registry
const lecs = {GS:[],ENG:[],REA:[],MATH:[]};
P.days.forEach(([d, slots]) => (slots||[]).forEach((s,i) => { if (s) lecs[s[0]][s[1]-1] = {date:d, id:`${d}:s${i}`, topic:s[2]}; }));
const doneCount = k => lecs[k].filter(l => isDone(l.id)).length;

function summary() {
  const t = realToday < P.start ? P.start : realToday;
  let done = 0, behind = 0, ahead = 0;
  for (const k in lecs) for (const l of lecs[k]) {
    const d = isDone(l.id);
    if (d) { done++; if (l.date > t) ahead++; }
    else if (l.date < t) behind++;
  }
  return {done, behind, ahead};
}
function streak() {
  let d = parse(clamp(realToday));
  if (!dayFull(iso(d))) d.setDate(d.getDate()-1);
  let n = 0;
  while (iso(d) >= P.start && dayFull(iso(d))) { n++; d.setDate(d.getDate()-1); }
  return n;
}

// ---------- views
const $ = s => document.querySelector(s);
const app = $('#app');
const check = '<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg>';

function viewToday() {
  const T = tasks(cur), R = real(cur), n = R.filter(t => isDone(t.id)).length;
  const day = P.days[idx[cur]], sun = !day[1];
  const sm = summary(), sk = streak();
  const lecToday = T.filter(t => t.lec).length;
  const badges = sun ? '<span class="badge">Sunday: revision, mock, recovery</span>'
    : `<span class="badge">${lecToday} lectures</span>${day[2]&1 ? '<span class="badge light">Lighter day</span>' : ''}${day[2]&2 ? '<span class="badge">† rotation adjustment</span>' : ''}`;
  const pct = R.length ? Math.round(n / R.length * 100) : 0;
  const behindCls = sm.behind ? 'bad' : 'good';
  return `
  <div class="daynav">
    <button data-nav="-1" aria-label="Previous day">‹ Prev</button>
    <button data-nav="today">Today</button>
    <span class="spacer"></span>
    <button data-nav="1" aria-label="Next day">Next ›</button>
  </div>
  <h1>${longDate(cur)}</h1>
  <p class="sub">${badges}${cur === realToday ? '' : ''}</p>
  <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Day progress"><i style="width:${pct}%"></i></div>
  <p class="sub">${n} of ${R.length} done${n === R.length && R.length ? ' · day complete' : ''}</p>
  <ul class="tasks">${T.map(t => `
    <li class="task${isDone(t.id)?' done':''}${t.free?' free':''}">
      <label>
        <input type="checkbox" data-id="${t.id}" ${isDone(t.id)?'checked':''} ${t.free?'disabled':''}>
        <span class="bub" style="--c:${t.c}">${check}</span>
        <span><span class="t">${t.lec ? `<span class="chip">${t.lec[0]} ${t.lec[1]}${t.star?'†':''}</span> ${t.sub === SUBJ[t.lec[0]].name ? 'Lecture ' + t.lec[1] : t.sub}` : t.title}</span>
        <br><span class="m">${t.lec ? SUBJ[t.lec[0]].name + ' · ' : ''}${t.meta}</span></span>
      </label>
    </li>`).join('')}</ul>
  ${sun ? `<div class="mock"><label for="score">Mock test score</label><input id="score" inputmode="decimal" placeholder="e.g. 142.5" value="${st.score[cur] ?? ''}"></div>` : ''}
  <h2>Overall</h2>
  <div class="stats">
    <div class="stat"><b>${sm.done}/${P.total}</b><span>lectures done</span></div>
    <div class="stat ${behindCls}"><b>${sm.behind}</b><span>${sm.behind ? 'backlog (due before today)' : 'no backlog'}</span></div>
    <div class="stat"><b>${sk}</b><span>day streak</span></div>
  </div>
  ${Object.keys(SUBJ).map(k => subjBar(k)).join('')}`;
}
function subjBar(k) {
  const d = doneCount(k), t = P.totals[k];
  return `<div class="subj" style="--c:${SUBJ[k].c}"><div class="row"><b>${SUBJ[k].name}</b><span class="sub">${d} / ${t}</span></div><div class="bar"><i style="width:${d/t*100}%"></i></div></div>`;
}

function viewSheet() {
  const t = realToday < P.start ? P.start : realToday;
  const sm = summary();
  return `<h1>Answer sheet</h1>
  <p class="sub">All ${P.total} lectures, one bubble each. Fill them in as you go. Tap a bubble to see its lecture and date.</p>
  <div class="legend"><span class="l1">Done</span><span class="l2">Overdue</span><span>Not yet due</span></div>
  <p class="sub"><b>${sm.done}</b> of ${P.total} filled${sm.behind ? ` · ${sm.behind} overdue` : ''}</p>
  ${Object.keys(SUBJ).map(k => `
    <section class="omr" style="--c:${SUBJ[k].c}">
      <h3>${SUBJ[k].name} (${doneCount(k)}/${P.totals[k]})</h3>
      <div class="grid">${lecs[k].map((l,i) => {
        const d = isDone(l.id), od = !d && l.date < t, now = l.date === t;
        return `<button class="dot${d?' d':''}${od?' od':''}${now?' now':''}" data-lec="${k}:${i}" aria-label="${SUBJ[k].name} lecture ${i+1}, ${d?'done':od?'overdue':'not done'}"></button>`;
      }).join('')}</div>
    </section>`).join('')}`;
}

function viewMonth() {
  const [y, m] = calMonth.split('-').map(Number);
  const first = new Date(y, m-1, 1), days = new Date(y, m, 0).getDate(), lead = (first.getDay()+6)%7;
  let cells = DOW.map(d => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const s = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const inR = s >= P.start && s <= P.end;
    if (!inR) { cells += `<button disabled>${d}</button>`; continue; }
    const f = dayFrac(s), past = s < realToday;
    const cls = [f === 1 ? 'full' : f > 0 ? 'part' : past ? 'miss' : '', P.days[idx[s]][1] ? '' : 'sun', s === realToday ? 'today' : ''].join(' ');
    cells += `<button class="${cls}" style="--p:${Math.round(f*100)}%" data-go="${s}" aria-label="${longDate(s)}, ${Math.round(f*100)}% done">${d}</button>`;
  }
  const prevOk = `${y}-${String(m).padStart(2,'0')}` > P.start.slice(0,7), nextOk = `${y}-${String(m).padStart(2,'0')}` < P.end.slice(0,7);
  return `<h1>Calendar</h1>
  <p class="sub">Green = day complete, partial fill = in progress, red outline = missed. Italic = Sunday.</p>
  <div class="mnav"><button data-m="-1" ${prevOk?'':'disabled'}>‹</button><h2 style="margin:0">${MONTHS[m-1]} ${y}</h2><button data-m="1" ${nextOk?'':'disabled'}>›</button></div>
  <div class="cal">${cells}</div>`;
}

function viewData() {
  return `<h1>Backup</h1>
  <p class="sub">Progress is saved in this browser only. Export a backup file regularly, and import it to move to another phone or computer.</p>
  <h2>Export and import</h2>
  <button class="btn" data-act="export">Export backup</button>
  <button class="btn ghost" data-act="import">Import backup</button>
  <input type="file" id="file" accept="application/json" hidden>
  <h2>Reset</h2>
  <p class="sub">Clears every tick and mock score from this browser.</p>
  <button class="btn danger" data-act="reset">Reset all progress</button>
  <h2>About</h2>
  <p class="sub">Plan: SSC CGL 2027 + M.A. English Literature, 11 Dec 2026 to 30 Nov 2027. 893 lectures: GS 193, English 207, Reasoning 200, Mathematics 293.</p>`;
}

function render() {
  app.innerHTML = {today:viewToday, sheet:viewSheet, month:viewMonth, data:viewData}[tab]();
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
}
function go(t) { tab = t; render(); window.scrollTo(0,0); }
function shift(n) { const d = parse(cur); d.setDate(d.getDate()+n); cur = clamp(iso(d)); render(); }

// ---------- events
let tt;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) return go(b.dataset.tab);
  if (b.dataset.nav) { if (b.dataset.nav === 'today') { cur = clamp(realToday); render(); } else shift(+b.dataset.nav); return; }
  if (b.dataset.go) { cur = b.dataset.go; return go('today'); }
  if (b.dataset.m) { const [y,m] = calMonth.split('-').map(Number), d = new Date(y, m-1+(+b.dataset.m), 1); calMonth = iso(d).slice(0,7); return render(); }
  if (b.dataset.lec) { const [k,i] = b.dataset.lec.split(':'), l = lecs[k][+i];
    return toast(`${SUBJ[k].name} ${+i+1} · ${l.topic} · ${longDate(l.date)}${isDone(l.id)?' · done':''}`); }
  if (b.dataset.act === 'export') {
    const blob = new Blob([JSON.stringify({app:'cgl-daily-tracker', version:1, saved:new Date().toISOString(), ...st}, null, 2)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cgl-tracker-backup-${realToday}.json`; a.click(); URL.revokeObjectURL(a.href);
    return toast('Backup exported.');
  }
  if (b.dataset.act === 'import') return $('#file').click();
  if (b.dataset.act === 'reset') { if (confirm('Delete all progress from this browser? This cannot be undone.')) { st = {done:{}, score:{}}; save(); render(); toast('Progress reset.'); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.id) { if (t.checked) st.done[t.dataset.id] = 1; else delete st.done[t.dataset.id]; save(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if (t.id === 'score') { if (t.value.trim()) st.score[cur] = t.value.trim(); else delete st.score[cur]; save(); toast('Score saved.'); return; }
  if (t.id === 'file' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => { try { const j = JSON.parse(r.result); if (j.app !== 'cgl-daily-tracker' || typeof j.done !== 'object') throw 0;
        st = {done:j.done, score:j.score || {}}; save(); render(); toast('Backup imported.'); } catch (x) { toast('That file is not a CGL Daily Tracker backup.'); } };
    r.readAsText(t.files[0]);
  }
});
document.addEventListener('keydown', e => { if (tab === 'today' && !/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'ArrowLeft') shift(-1); if (e.key === 'ArrowRight') shift(1); } });

render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
