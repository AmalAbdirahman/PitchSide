/* KPI row: five cards over match time, up to the replay clock (never ahead of it). The cards are
   figures; only Facts verified carries marks, one per drafted fact, coloured by the verifier's
   outcome (the win-probability trend is the ribbon below). npxG, field tilt and win probability
   come from hero.json series; the verified count from the bundle's facts; aired from this
   session's decisions. The page computes no statistic itself. */

import { D, S, $, esc, idxAt } from './data.js';
import { actionable } from './state.js';

const pct = v => (v === null || v === undefined ? '–' : Math.round(v) + '%');

function renderNpxg(i, home, away) {
  const h = D.series.teams[home].npxg_sum, a = D.series.teams[away].npxg_sum;
  $('#k-npxg-h').textContent = (h[i] || 0).toFixed(2);
  $('#k-npxg-a').textContent = (a[i] || 0).toFixed(2);
}

function renderTilt(i, home) {
  const v = D.series.teams[home].field_tilt;
  $('#k-tilt').textContent = pct(v[i]);
  $('#k-tilt-s').textContent = `${home}, last ${D.series.tilt_window_s / 60} min`;
}

function renderWinProb(i, home) {
  // The whole percentage the result-probability bar shows (series.result_pct), so both agree.
  $('#k-wp').textContent = D.series.result_pct[i][0] + '%';
  $('#k-wp-s').textContent = `${home} · model estimate`;
}

function renderVerified() {
  $('#k-ver').textContent = S.c.verified + S.c.corrected;
  $('#k-ver-n').textContent = '/ ' + S.c.drafts;
  $('#k-ver-s').textContent = `${S.c.rejected} rejected`;
  const marks = D.items.filter(it => S.rt[it.id])
    .map(it => (it.rejected ? 'rejected' : it.status === 'corrected' ? 'corrected' : 'verified'));
  const html = marks.map(m => `<i class="${m}"></i>`).join('');
  if ($('#tk-ver').innerHTML !== html) $('#tk-ver').innerHTML = html;
}

function renderAired() {
  const waiting = D.items.filter(actionable).length;
  $('#k-air').textContent = S.c.aired;
  $('#k-air-s').textContent = `${waiting} waiting · ${S.c.vetoed + S.c.declined} vetoed`;
}

export function renderKpis() {
  const i = idxAt(S.t), { home, away } = D.meta;
  renderNpxg(i, home, away);
  renderTilt(i, home);
  renderWinProb(i, home);
  renderVerified();
  renderAired();
}

/* Static parts: team codes and the bundle date. */
export function setupKpis() {
  const { home, away, match_id: id, built } = D.meta;
  $('#k-npxg-s').innerHTML = `<span class="c-home">${esc(home)}</span> v <span class="c-away">${esc(away)}</span>`;
  $('#match-id').textContent = id;
  $('#built').textContent = built || '–';
  if (built) $('#built').setAttribute('datetime', built);
}
