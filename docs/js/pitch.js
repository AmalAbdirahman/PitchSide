/* Broadcast view: pitch, ball trail, lane overload zones, event feed, clock and win-probability ribbon. */

import { D, S, UI, $, esc, clock, minute, nameOf, teamCol, teamInk, teamSide, idxAt, toScreen, LANES, COL } from './data.js';

export function pitchLines(op, ink = COL.pitchLine) {
  const p = D.meta.pitch, L = p.length, W = p.width, my = W / 2;
  const s = `fill="none" stroke="${ink}" stroke-opacity="${op}" stroke-width=".3"`;
  return `<rect x="0" y="0" width="${L}" height="${W}" ${s}/><line x1="${L / 2}" y1="0" x2="${L / 2}" y2="${W}" ${s}/>
    <circle cx="${L / 2}" cy="${my}" r="9.15" ${s}/><circle cx="${L / 2}" cy="${my}" r=".5" fill="${ink}" fill-opacity="${op}"/>
    <rect x="0" y="${my - 20.15}" width="16.5" height="40.3" ${s}/><rect x="${L - 16.5}" y="${my - 20.15}" width="16.5" height="40.3" ${s}/>
    <rect x="0" y="${my - 9.15}" width="5.5" height="18.3" ${s}/><rect x="${L - 5.5}" y="${my - 9.15}" width="5.5" height="18.3" ${s}/>
    <rect x="-1.6" y="${my - 3.66}" width="1.6" height="7.32" ${s}/><rect x="${L}" y="${my - 3.66}" width="1.6" height="7.32" ${s}/>`;
}

/* The broadcast pitch is an on-air graphic: grass, white lines and air team colours in both themes.
   The Analysis pitch maps keep the themed --pitch. */
const airCol = team => (team === D.meta.home ? COL.airHome : COL.airAway);

export function drawPitch() {
  const p = D.meta.pitch, d = `stroke="${COL.airPitchLine}" stroke-opacity=".25" stroke-dasharray="1 1" stroke-width=".25"`;
  const grid = [p.own_third_x, p.final_third_x].map(x => `<line x1="${x}" y1="0" x2="${x}" y2="${p.width}" ${d}/>`)
    .concat([1, 2].map(k => `<line x1="0" y1="${p.width * k / 3}" x2="${p.length}" y2="${p.width * k / 3}" ${d}/>`)).join('');
  const band = p.length / 10;
  const stripes = [1, 3, 5, 7, 9].map(k => `<rect class="stripe" x="${k * band}" y="0" width="${band}" height="${p.width}"/>`).join('');
  $('#pitch').innerHTML = `<rect x="-2" y="-2" width="${p.length + 4}" height="${p.width + 4}" fill="${COL.airPitch}"/>${stripes}
    <g id="zones"></g><g id="lanegrid" opacity="0">${grid}</g>${pitchLines(0.5, COL.airPitchLine)}
    <text x="${p.length - 1}" y="${p.width + 1.6}" text-anchor="end" font-size="1.6" font-weight="600" fill="${COL.airText}">${esc(D.meta.home)} attack →</text>
    <text x="1" y="${p.width + 1.6}" font-size="1.6" font-weight="600" fill="${COL.airText}">← ${esc(D.meta.away)} attack</text>
    <g id="trail"></g><circle id="ring" r="2.6" fill="none" stroke="${COL.airText}" stroke-width=".35" stroke-dasharray="1 .8" opacity="0"/>
    <circle id="ballsh" class="ballsh" r="1.3" opacity="0"/><circle id="ball" r="1.1" fill="${COL.airText}" opacity="0"/>
    <g id="tag" opacity="0"><rect id="tag-bg" height="3.4" fill="${COL.airBg}"/><rect width=".5" height="3.4" fill="${COL.airAccent}"/>
      <text id="tag-tx" x="1.3" y="2.35" font-size="1.8" font-weight="600" fill="${COL.airText}"></text></g>`;
}

function eventTag(e) {
  let label = `${e.player.toUpperCase()} · ${e.type.replace('_', ' ').toUpperCase()}`;
  if (UI.depth !== 'analyst') return label;
  if (e.type === 'shot') label += ` · ${e.shot_speed} KM/H · xG ${e.xg.toFixed(2)}`;
  else if (e.type === 'pass') label += ` · ${e.ball_speed} KM/H · DIFF ${e.pass_difficulty.toFixed(2)}`;
  else if (e.type === 'carry') label += ` · ${e.player_speed} KM/H`;
  return label;
}

function trailMarks(recent) {
  return recent.map((e, i) => {
    const op = (0.25 + 0.75 * (recent.length > 1 ? i / (recent.length - 1) : 1)).toFixed(2), col = airCol(e.team), [x1, y1] = toScreen(e.team, e.x, e.y);
    let g = `<circle cx="${x1}" cy="${y1}" r=".8" fill="${col}" opacity="${op}"/>`;
    if ('end_x' in e) {
      const [x2, y2] = toScreen(e.team, e.end_x, e.end_y), dash = e.type === 'carry' ? ' stroke-dasharray=".8 .6"' : '';
      g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width=".35" opacity="${op}"${dash}/>`;
    }
    return g;
  }).join('');
}

function setAttrs(sel, attrs) {
  const el = $(sel);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
}

export function renderPitch() {
  const recent = D.events.slice(Math.max(0, S.evNext - 6), S.evNext).filter(e => 'x' in e);
  $('#trail').innerHTML = trailMarks(recent);
  $('#lanegrid').setAttribute('opacity', UI.depth === 'analyst' ? 1 : 0);
  for (const id of ['#ball', '#ballsh', '#tag', '#ring']) $(id).setAttribute('opacity', 0);
  const cur = recent[recent.length - 1], p = D.meta.pitch;
  if (!cur) return;
  const [bx, by] = 'end_x' in cur ? toScreen(cur.team, cur.end_x, cur.end_y) : toScreen(cur.team, cur.x, cur.y);
  setAttrs('#ball', { cx: bx, cy: by, opacity: 1 });
  setAttrs('#ballsh', { cx: bx + 0.3, cy: by + 0.4, opacity: 1 });
  const label = eventTag(cur), w = label.length * 1.08 + 2.4;
  $('#tag-tx').textContent = label;
  $('#tag-bg').setAttribute('width', w);
  const tx = Math.min(Math.max(bx - w / 2, 0.5), p.length - w - 0.5), ty = by > 8 ? by - 6.5 : by + 3;
  setAttrs('#tag', { transform: `translate(${tx.toFixed(1)} ${ty.toFixed(1)})`, opacity: 1 });
  if (UI.follow && cur.player_id === UI.follow) setAttrs('#ring', { cx: bx, cy: by, opacity: 1 });
}

function zoneFor(team, lanes) {
  const p = D.meta.pitch, band = p.width / 3, k = LANES.indexOf(lanes.overload), home = team === D.meta.home;
  const x0 = home ? p.length / 2 : 0, y0 = home ? k * band : p.width - (k + 1) * band;
  const pct = Math.round(lanes[lanes.overload].share * 100), mins = D.series.lane_window_s / 60;
  const text = `${team} ${lanes.overload.toUpperCase()} OVERLOAD · ${pct}% · ${mins} MIN`;
  const ty = y0 + band / 2 + 0.6, tx = home ? p.length / 2 + 1.5 : p.length / 2 - 1.5;  // clear of the corner graphics
  return `<rect x="${x0}" y="${y0}" width="${p.length / 2}" height="${band}" fill="${airCol(team)}" opacity=".18"/>` +
    `<text x="${tx}" y="${ty}" text-anchor="${home ? 'start' : 'end'}" font-size="1.7" font-weight="600" fill="${COL.airText}">${esc(text)}</text>`;
}

export function renderZones() {
  const i = idxAt(S.t);
  $('#zones').innerHTML = [D.meta.home, D.meta.away]
    .map(team => (D.series.lanes[team][i].overload ? zoneFor(team, D.series.lanes[team][i]) : '')).join('');
}

/* Win-probability ribbon, drawn at its real pixel width (redrawn on resize) so text is never stretched.
   Rows: event labels at the top, the plot, the minute axis at the bottom. Nothing past the replay clock. */
let RW = 900, watching = false;
const RH = 120, TOP = 32, BOT = 102, LEFT = 36, RIGHT = 12;
const ribX = t => LEFT + (t / D.end) * (RW - LEFT - RIGHT);
const ribY = p => BOT - p * (BOT - TOP);

function firstT(m) {
  const k = D.series.t.findIndex(t => Math.floor(t / 60) >= m);
  return k < 0 ? null : D.series.t[k];
}

function ribbonAxes() {
  // One reference line, at 50%: above it the home side is favoured.
  const y = ribY(0.5).toFixed(1);
  let g = `<line x1="${LEFT}" x2="${RW - RIGHT}" y1="${y}" y2="${y}" stroke="${COL.line2}" stroke-dasharray="3 3"/>`;
  g += `<text x="${LEFT - 6}" y="${+y + 4}" text-anchor="end" class="rl">50%</text>`;
  g += `<line x1="${LEFT}" x2="${RW - RIGHT}" y1="${BOT}" y2="${BOT}" stroke="${COL.line}"/>`;
  for (const m of [0, 15, 30, 45, 60, 75, 90]) {
    const t = m ? firstT(m) : 0;
    if (t !== null) g += `<text x="${ribX(t).toFixed(1)}" y="${RH - 4}" text-anchor="middle" class="rl">${m}'</text>`;
  }
  return g;
}

const CH = 6.6;  // width of one 11px mono character, for label spans

/* Where a label goes: right of its mark, or left of it when the right side would cross a goal
   line; null when both sides run into the previous label of its row (the mark stays). */
function labelSpan(x, text, goals, lastEnd) {
  const w = text.length * CH, right = [x + 4, x + 4 + w], left = [x - 4 - w, x - 4];
  const crosses = ([a, b]) => goals.some(g => g > a - 2 && g < b + 2);
  for (const [span, anchor] of [[right, 'start'], [left, 'end']]) {
    if (span[0] > lastEnd + 8 && span[1] < RW - RIGHT && !crosses(span)) return { span, anchor };
  }
  return null;
}

function ribbonEvents() {
  /* Goals in the scorer's team colour; the status colours stay for verifier outcomes. */
  const short = { goal: '', substitution: 'sub', card: 'card' };
  const events = D.events.filter(x => x.type in short), goals = events.filter(e => e.type === 'goal').map(e => ribX(e.t));
  let g = '', labels = '', lastGoal = -1e9, lastOther = -1e9;
  for (const e of events) {
    const x = ribX(e.t), goal = e.type === 'goal';
    const stroke = goal ? `stroke="${teamCol(e.team)}" stroke-width="2"` : `stroke="${COL.muted}" stroke-dasharray="2 3"`;
    g += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${goal ? 4 : 30}" y2="${BOT}" ${stroke}/>`;
    const text = goal ? `${minute(e.t)} ${e.player}` : `${minute(e.t)} ${short[e.type]}`;
    const at = labelSpan(x, text, goal ? [] : goals, goal ? lastGoal : lastOther);
    if (!at) continue;
    if (goal) lastGoal = at.span[1]; else lastOther = at.span[1];
    const lx = at.anchor === 'start' ? at.span[0] : at.span[1];
    const ink = goal ? ` style="fill:${teamInk(e.team)}"` : '';
    labels += `<text data-t="${e.t}" x="${lx.toFixed(1)}" y="${goal ? 12 : 26}" text-anchor="${at.anchor}" class="rl${goal ? ' ev' : ''}"${ink} visibility="hidden">${esc(text)}</text>`;
  }
  return { marks: g, labels };
}

function winPath() {
  const pts = D.series.win_prob.map((r, i) => `${ribX(D.series.t[i]).toFixed(1)} ${ribY(r[0]).toFixed(1)}`);
  const last = ribX(D.series.t[D.series.t.length - 1]).toFixed(1);
  return { line: 'M' + pts.join('L'), area: `M${LEFT} ${BOT}L${pts.join('L')}L${last} ${BOT}Z` };
}

export function drawRibbon() {
  const svg = $('#ribbon');
  RW = Math.max(240, Math.round(svg.clientWidth || 900));
  svg.setAttribute('viewBox', `0 0 ${RW} ${RH}`);
  const wp = winPath();
  let g = `<defs><clipPath id="rc"><rect id="rcr" x="0" y="0" width="${LEFT}" height="${RH}"/></clipPath></defs>`;
  const ev = ribbonEvents();
  g += ribbonAxes() + `<g clip-path="url(#rc)">${ev.marks}`;
  g += `<path d="${wp.area}" class="ribbon-area"/><path d="${wp.line}" fill="none" stroke="${COL.text}" stroke-width="2" stroke-linejoin="round"/></g>`;
  g += `<g id="riblabels">${ev.labels}</g>`;  // on top, with a halo, so a crossing line never cuts a label
  g += `<line id="head" x1="${LEFT}" x2="${LEFT}" y1="${TOP - 6}" y2="${BOT}" stroke="${COL.muted}" stroke-width="1"/>`;
  svg.innerHTML = g;
  if (!watching && 'ResizeObserver' in window) {
    watching = true;
    let w = RW;
    new ResizeObserver(() => { if (Math.round(svg.clientWidth) !== w) { w = Math.round(svg.clientWidth); drawRibbon(); renderClock(); } }).observe(svg);
  }
}

function scoreAt(t) {
  let s = D.scores[0];
  for (const x of D.scores) if (x.t <= t) s = x;
  return `${s[D.meta.home]}–${s[D.meta.away]}`;
}

export function renderClock() {
  const sc = scoreAt(S.t);
  if ($('#score').textContent !== sc) $('#score').textContent = $('#bug-s').textContent = sc;
  $('#clock').textContent = clock(S.t);
  $('#bug-m').textContent = minute(S.t);
  const x = ribX(S.t);
  $('#rcr').setAttribute('width', x);
  $('#head').setAttribute('x1', x);
  $('#head').setAttribute('x2', x);
  for (const el of $('#riblabels').children) el.setAttribute('visibility', +el.dataset.t <= S.t ? 'visible' : 'hidden');
}

function eventLine(e) {
  let who = e.player;
  if (e.type === 'substitution' && e.player_off) who += ' on for ' + nameOf(e.player_off);
  if (e.outcome) who += ' · ' + e.outcome.replace('_', ' ');
  const type = e.type.replace('_', ' ');
  return `<time>${clock(e.t)}</time><span class="ty">${esc(type[0].toUpperCase() + type.slice(1))}</span><span class="who">${esc(who)}</span>`;
}

export function renderFeed() {
  S.feedDirty = false;
  const recent = D.events.slice(Math.max(0, S.evNext - 4), S.evNext).reverse();  // newest first
  $('#feed').innerHTML = recent.map(e => `<li class="${teamSide(e.team)}">${eventLine(e)}</li>`).join('');
  renderPitch();
}

export function flash() {
  const el = $('#flash');
  el.classList.remove('go');
  void el.offsetWidth;
  el.classList.add('go');
}

export function popScore() {
  for (const el of [$('#score'), $('#bug-s')]) {
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }
}
