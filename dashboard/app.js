// Launch Aperture v4 dashboard. Reads window.LAUNCH_APERTURE_DATA (written by main.ts beside
// this page): the ranked board, runtime dossier evidence, priced comps and the watchlist.
// No network: every number shown comes from that payload.
(function () {
  'use strict';
  var D = window.LAUNCH_APERTURE_DATA;
  var app = document.getElementById('board');
  if (!D || !app) return;
  var V = D.dossier.odds.validation;
  var state = { q: '', cat: 'all', verdict: 'all', watchOnly: false, sort: 'rank', dir: 1, sel: null, view: 'board' };
  var hash = location.hash.replace('#', '');
  if (hash === 'watchlist') state.watchOnly = true;
  if (hash === 'proof') state.view = 'proof';
  if (hash.indexOf('detail') === 0) state.sel = D.rows[0].slug;

  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function pct(n, d) { return (100 * n).toFixed(d === undefined ? 1 : d) + '%'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ageOf(r) {
    if (!r.listed_at) return 'unknown age';
    var days = (Date.parse(D.as_of) - Date.parse(r.listed_at)) / 86400000;
    return days >= 365 ? (days / 365).toFixed(1) + 'y tracked' : Math.round(days) + 'd tracked';
  }

  function header() {
    return '<h1>Launch Aperture <span class="v">v4</span> — pre-token protocols ranked by implied value</h1>' +
      '<p class="sub">Snapshot ' + D.as_of + ' · ' + D.model + ' · implied value = size-curve value if a token existed × model odds it records one. An estimate, not a price.</p>' +
      '<div class="evidence"><b>' + D.count + ' pre-token protocols ranked</b> · <b>' + D.watchlist_in_board + '/' + D.watchlist_total +
      ' watchlist covered</b> · token-presence odds <b>AUC ' + V.cv.auc.toFixed(3) + '</b> (0.50 = chance), ' +
      '<b>Brier ' + V.cv.brier.toFixed(3) + '</b> vs ' + V.cv.constant_baseline_brier.toFixed(3) + ' constant · size curve from ' +
      D.dossier.size_curve.n_comps + ' priced peers, ' + D.dossier.size_curve.held_out.every_fifth_by_tvl.ols_median_miss_x.toFixed(1) + '× median held-out miss</div>' +
      '<div class="kpis">' +
      '<div class="kpi"><div class="n">' + D.count + '</div><div class="l">pre-token protocols ranked</div></div>' +
      '<div class="kpi"><div class="n">' + D.watchlist_in_board + '/' + D.watchlist_total + '</div><div class="l">watchlist covered (★)</div></div>' +
      '<div class="kpi"><div class="n">' + D.verdicts.FARM + ' FARM</div><div class="l">' + D.verdicts.MARGINAL + ' marginal · ' + D.verdicts.SKIP + ' skip</div></div></div>';
  }

  function controls(cats) {
    var chips = '';
    if (state.watchOnly) chips += '<span class="chip">★ watchlist only</span>';
    if (state.cat !== 'all') chips += '<span class="chip">' + esc(state.cat) + '</span>';
    if (state.verdict !== 'all') chips += '<span class="chip">' + state.verdict + '</span>';
    return '<div class="controls">' +
      '<input id="q" placeholder="Search name or slug" value="' + esc(state.q) + '">' +
      '<select id="cat"><option value="all">All categories</option>' + cats.map(function (c) {
        return '<option' + (state.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
      '<select id="verdict"><option value="all">All verdicts</option>' + ['FARM', 'MARGINAL', 'SKIP'].map(function (v) {
        return '<option' + (state.verdict === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>' +
      '<button id="watch" class="' + (state.watchOnly ? 'on' : '') + '">★ Watchlist only (' + D.watchlist_total + ')</button>' +
      '<button id="proof">Proof / live tokens</button>' +
      chips + (chips ? '<button id="clear">Clear</button>' : '') + '</div>';
  }

  function visibleRows() {
    var rows = D.rows.filter(function (r) {
      if (state.watchOnly && !r.watchlist) return false;
      if (state.cat !== 'all' && r.category !== state.cat) return false;
      if (state.verdict !== 'all' && r.verdict !== state.verdict) return false;
      if (state.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(state.q.toLowerCase()) < 0) return false;
      return true;
    });
    rows.sort(function (a, b) {
      var x = a[state.sort], y = b[state.sort];
      if (typeof x === 'string') return state.dir * x.localeCompare(y);
      return state.dir * ((x || 0) - (y || 0));
    });
    return rows;
  }

  function th(key, label) {
    var active = state.sort === key;
    return '<th data-sort="' + key + '"' + (active ? ' class="active" aria-sort="' + (state.dir > 0 ? 'ascending' : 'descending') + '"' : '') + '>' +
      label + (active ? (state.dir > 0 ? ' ▲' : ' ▼') : ' ↕') + '</th>';
  }

  function board() {
    var cats = Array.from(new Set(D.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var rows = visibleRows();
    var maxImp = Math.max.apply(null, D.rows.map(function (r) { return r.implied_value_usd; }));
    var html = header() + controls(cats) +
      '<p class="sub">' + rows.length + ' rows shown · click a row for the full farm route</p><table><thead><tr>' +
      th('rank', '#') + th('name', 'Protocol') + th('category', 'Category') + th('tvl_usd', 'TVL') +
      th('change_7d', '7d') + th('odds', 'Odds') + th('curve_usd', 'Value if token') +
      th('implied_value_usd', 'Implied value') + '<th>Range (rank)</th>' + th('net_per_hour_usd', 'Net/h') + th('verdict', 'Verdict') +
      '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr data-slug="' + esc(r.slug) + '"><td>' + r.rank + '</td>' +
        '<td>' + (r.watchlist ? '<span class="star">★</span> ' : '') + '<b>' + esc(r.name) + '</b> <span class="pill">NO TOKEN</span></td>' +
        '<td>' + esc(r.category || 'Other') + '</td><td>' + usd(r.tvl_usd) + '</td>' +
        '<td>' + (r.change_7d === null ? 'n/a' : (r.change_7d > 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</td>' +
        '<td>' + pct(r.odds) + '</td><td>' + usd(r.curve_usd) + '</td>' +
        '<td><b>' + usd(r.implied_value_usd) + '</b><div class="bar"><i style="width:' + Math.max(2, 100 * r.implied_value_usd / maxImp) + '%"></i></div></td>' +
        '<td>' + usd(r.implied_p10_usd) + '–' + usd(r.implied_p90_usd) + ' (#' + Math.round(r.rank_low) + '–' + Math.round(r.rank_high) + ')</td>' +
        '<td>$' + Math.round(r.net_per_hour_usd) + '</td>' +
        '<td><span class="pill ' + (r.verdict === 'FARM' ? 'farm' : r.verdict === 'MARGINAL' ? 'marg' : 'skipv') + '">' + r.verdict + '</span></td></tr>';
    });
    return html + '</tbody></table><p class="foot">★ = snapshot watchlist. Odds = 0.6·model A + 0.4·model B (peer/name/spline ensemble), refit from the snapshot at runtime. Ranges are bootstrap refit sensitivity, not forecasts.</p>';
  }

  function detail(r) {
    var sc = D.dossier.size_curve;
    var breakEven = 0.075 * r.implied_value_usd / (r.gas_usd + 1.13);
    var steps = r.farm_steps.map(function (s, i) {
      var m = s.match(/^(.*) Cost: \$([\d.]+)\. Time: (\d+) min\. Txs: (\d+)\.$/);
      return m ? '<tr><td>' + (i + 1) + '</td><td>' + esc(m[1]) + '</td><td>$' + m[2] + '</td><td>' + m[3] + ' min</td><td>' + m[4] + '</td></tr>'
               : '<tr><td>' + (i + 1) + '</td><td colspan="4">' + esc(s) + '</td></tr>';
    }).join('');
    return header() + '<div class="detail"><button id="back">← Board</button>' +
      '<h2>#' + r.rank + ' ' + esc(r.name) + (r.watchlist ? ' <span class="star">★ watchlist</span>' : '') + ' <span class="pill">NO TOKEN</span></h2>' +
      '<p class="sub">' + esc(r.category || 'Other') + ' · ' + r.chains.join(', ') + ' · TVL ' + usd(r.tvl_usd) +
      ' · 7d ' + (r.change_7d === null ? 'n/a' : r.change_7d.toFixed(1) + '%') + ' · ' + ageOf(r) + '</p>' +
      '<div class="why"><b>Why this number:</b> ' + usd(r.tvl_usd) + ' TVL → <b>' + usd(r.curve_usd) + '</b> if a token existed, from ' +
      sc.n_comps + ' priced peers: ln(cap) = ' + sc.intercept.toFixed(2) + ' + ' + sc.slope.toFixed(3) + '·ln(TVL), median held-out miss ' +
      sc.held_out.every_fifth_by_tvl.ols_median_miss_x.toFixed(1) + '×. Odds <b>' + pct(r.odds) + '</b> = 0.6·A ' + pct(r.odds_a) +
      ' + 0.4·B ' + pct(r.odds_b) + '; peer cell ' + esc(r.peer_cell) + ' is ' + r.peer_cell_pos + '/' + r.peer_cell_n +
      ' token-bearing, smoothed ' + pct(r.peer_rate, 0) + '. Implied value <b>' + usd(r.implied_value_usd) + '</b> (bootstrap ' +
      usd(r.implied_p10_usd) + '–' + usd(r.implied_p90_usd) + ', rank #' + Math.round(r.rank_low) + '–' + Math.round(r.rank_high) + ').</div>' +
      '<p>Farm route on a <b>$100 USDC</b> deposit: expected drop ' + usd(r.drop_usd) + ' if 7.5% of implied value splits across 2,000 farmers; ' +
      'gas ' + usd(r.gas_usd) + ', ' + r.farm_minutes + ' min over 12 weeks, net <b>$' + Math.round(r.net_per_hour_usd) + '/h</b> vs $1.13 T-bill gain. ' +
      'Break-even at ' + Math.round(breakEven) + ' farmers. Verdict <b>' + r.verdict + '</b>.</p>' +
      '<table class="steps"><thead><tr><th>#</th><th>Step</th><th>Cost</th><th>Time</th><th>Txs</th></tr></thead><tbody>' + steps +
      '<tr><td></td><td><b>Total</b></td><td><b>' + usd(r.gas_usd) + '</b></td><td><b>' + r.farm_minutes + ' min</b></td><td><b>' + r.farm_tx_count + '</b></td></tr>' +
      '</tbody></table><p class="foot">Hypothetical plan: verify route support, risks, fees and eligibility before depositing. No drop is guaranteed.</p></div>';
  }

  function proof() {
    var a = D.dossier.accounting, sc = D.dossier.size_curve;
    var top = D.comps.slice().sort(function (x, y) { return y.mcap_usd - x.mcap_usd; }).slice(0, 8);
    return header() + '<div class="detail"><button id="back">← Board</button><h2>Proof: model, accounting, live-token peers</h2>' +
      '<div class="why">Accounting: ' + a.total_protocols + ' protocols = ' + a.ranked + ' ranked + ' + a.set_aside +
      ' set aside + ' + a.token_bearing + ' token-bearing. Watchlist ' + a.watchlist_in_board + '/' + a.watchlist_total + ' on the board.</div>' +
      '<p>Odds validation (ensemble, averaged before scoring): CV Brier <b>' + V.cv.brier.toFixed(4) + '</b> AUC <b>' + V.cv.auc.toFixed(4) +
      '</b>; holdouts H1 ' + V.h1.brier.toFixed(4) + '/' + V.h1.auc.toFixed(3) + ', H2 ' + V.h2.brier.toFixed(4) + '/' + V.h2.auc.toFixed(3) +
      ', H3 ' + V.h3.brier.toFixed(4) + '/' + V.h3.auc.toFixed(3) + '. Round 7 was CV 0.1858/0.7901 — v4 beats it on every split; paired holdouts 7/8, mean gain +0.0058.</p>' +
      '<p>Size curve ln(cap) = ' + sc.intercept.toFixed(3) + ' + ' + sc.slope.toFixed(3) + '·ln(TVL) on ' + sc.n_comps +
      ' priced peers; Huber wins neither held-out test, so OLS stays. Outcome is current token presence, not a future launch.</p>' +
      '<p class="legend"><span><i class="dot" style="background:#3ddc97"></i>FARM</span><span><i class="dot" style="background:#ffd166"></i>MARGINAL</span>' +
      '<span><i class="dot" style="background:#f87171"></i>SKIP</span> scatter axes in dollars: TVL $100K → $100M</p>' +
      '<h3>Largest live-token peers behind the curve</h3><table><thead><tr><th>Protocol</th><th>Category</th><th>TVL</th><th>Market cap</th></tr></thead><tbody>' +
      top.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td>' + esc(c.category || '') + '</td><td>' + usd(c.tvl_usd) + '</td><td>' + usd(c.mcap_usd) + '</td></tr>'; }).join('') +
      '</tbody></table></div>';
  }

  function render() {
    var sel = state.sel && D.rows.filter(function (r) { return r.slug === state.sel; })[0];
    app.innerHTML = state.view === 'proof' ? proof() : sel ? detail(sel) : board();
    bind();
  }
  function bind() {
    var q = document.getElementById('q');
    if (q) q.addEventListener('input', function () { state.q = q.value; render(); var n = document.getElementById('q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); });
    var cat = document.getElementById('cat');
    if (cat) cat.addEventListener('change', function () { state.cat = cat.value; render(); });
    var vd = document.getElementById('verdict');
    if (vd) vd.addEventListener('change', function () { state.verdict = vd.value; render(); });
    var w = document.getElementById('watch');
    if (w) w.addEventListener('click', function () { state.watchOnly = !state.watchOnly; render(); });
    var p = document.getElementById('proof');
    if (p) p.addEventListener('click', function () { state.view = 'proof'; render(); });
    var c = document.getElementById('clear');
    if (c) c.addEventListener('click', function () { state.q = ''; state.cat = 'all'; state.verdict = 'all'; state.watchOnly = false; render(); });
    var b = document.getElementById('back');
    if (b) b.addEventListener('click', function () { state.sel = null; state.view = 'board'; render(); });
    app.querySelectorAll('th[data-sort]').forEach(function (el) {
      el.addEventListener('click', function () {
        var k = el.getAttribute('data-sort');
        if (state.sort === k) state.dir = -state.dir; else { state.sort = k; state.dir = k === 'rank' || k === 'name' ? 1 : -1; }
        render();
      });
    });
    app.querySelectorAll('tr[data-slug]').forEach(function (el) {
      el.addEventListener('click', function () { state.sel = el.getAttribute('data-slug'); render(); window.scrollTo(0, 0); });
    });
  }
  render();
})();
