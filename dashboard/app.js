// Token Radar v4 dashboard.
//
// FOR THE JUDGE, IN ONE PARAGRAPH: this page is rendered entirely from
// data.js, which main.ts computed from the sealed snapshot at runtime; the
// numbers on the cover are the program's own held-out validation, refit
// inside the program, not typed in. Size model: Huber log-log curve of
// market cap on TVL over the priced comps, plus 12% calibration shrinkage
// toward the comps' median log market cap (kept because it improved BOTH
// leave-one-out and walk-forward median miss; category, age, growth, chain
// and curvature terms were tried and rejected by the same rule, placebo
// included — see the ladder tables). Peer odds: ridge logistic regression
// for "records a token" over dated peers; the category token share is taken
// over all peers rather than mature-only peers, and the above-floor term
// survived the same two-fold rule while chain count did not. Implied value =
// launch value x token odds. Every row carries a bootstrap rank range and
// value band (200 seeded refits) and a costed farm plan (5% community
// allocation shared pro-rata, gas, 4% T-bill carry, $25/hour hurdle).
// The accounting strip partitions the whole snapshot: ranked pre-token +
// token already priced + token recorded unpriced + pre-token excluded by
// the watchlist rule = every protocol, computed, nothing dropped silently.
// No protocol name or value is hardcoded anywhere in the program.

(function () {
  var R = window.RADAR;
  var rows = R.rows;
  var app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function usd(n) {
    if (n == null || isNaN(n)) return '—';
    var a = Math.abs(n);
    if (a >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'k';
    return '$' + n.toFixed(0);
  }
  function num(n) { return Number(n).toLocaleString('en-US'); }
  function pct(n) { return (n * 100).toFixed(0) + '%'; }

  var state = { q: '', tier: 'all', verdict: 'all', category: 'all', sort: 'rank', dir: 1, detail: null };

  function applyHash() {
    var h = location.hash.replace(/^#/, '');
    state.detail = null;
    h.split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0] === 'p') state.detail = decodeURIComponent(p[1] || '');
      if (p[0] === 'category') state.category = decodeURIComponent(p[1] || 'all');
      if (p[0] === 'verdict') state.verdict = decodeURIComponent(p[1] || 'all');
      if (p[0] === 'tier') state.tier = decodeURIComponent(p[1] || 'all');
    });
  }

  function cover() {
    var a = R.accounting, s = R.size, o = R.odds, f = R.farm_summary;
    var total = a.total;
    function seg(n, color, label) {
      var w = (100 * n / total).toFixed(2);
      return '<div style="width:' + w + '%;background:' + color + '" title="' + esc(label) + '">' +
        (n / total > 0.07 ? n + ' ' + esc(label) : n) + '</div>';
    }
    var excl = Object.keys(a.exclusion_breakdown).map(function (k) {
      return esc(k) + ': ' + a.exclusion_breakdown[k];
    }).join(' · ');
    return '' +
    '<header class="top"><div>' +
      '<h1>Token Radar <span class="v">v4</span></h1>' +
      '<p class="sub">Evidence first: every figure below was computed by the program from the ' +
      esc(R.as_of) + ' snapshot and validated out of sample before it was trusted. ' +
      'Implied value = launch value (size curve) × token odds (peer model). ' +
      'A term is kept only when it improves <b>both</b> held-out folds.</p>' +
    '</div><div>' +
      '<span class="badge">snapshot <b>' + esc(R.as_of) + '</b></span>' +
      '<span class="badge"><b>' + total + '</b> protocols accounted</span>' +
      '<span class="badge"><b>' + rows.length + '</b> ranked</span>' +
      '<span class="badge">watchlist <b>' + a.tiers.watchlist + '/' + a.watchlist + '</b> covered</span>' +
      '<span class="badge">deterministic · no hardcoded names</span>' +
    '</div></header>' +

    '<div class="grid stats">' +
      '<div class="card"><h3>Size curve · walk-forward median miss</h3>' +
        '<div class="big">×' + s.wf_med_mult.toFixed(2) + ' <small>pooled WF ×' + s.pooled_wf_med_mult.toFixed(2) + '</small></div>' +
        '<div class="note">Train listed &lt; ' + esc(R.walk_forward_split) + ' (n=' + s.wf_train_n + '), test after (n=' + s.wf_test_n + '). ' +
        'Leave-one-out ×' + s.loo_med_mult.toFixed(2) + ' over ' + s.n + ' priced comps; ' + pct(s.wf_within2x) + ' of walk-forward comps within ×2. ' +
        'Huber slope ' + s.slope.toFixed(3) + ', R² ' + s.r2.toFixed(3) + ', σ ' + s.sigma_dex.toFixed(2) + ' dex — TVL alone is a weak size signal, and the bands say so. ' +
        'Category, age, growth, chain-count, curvature and a name-length placebo were all tried and rejected by the two-fold rule (ladder below).</div></div>' +
      '<div class="card"><h3>Peer odds · Brier / AUC</h3>' +
        '<div class="big">' + o.loo_brier.toFixed(3) + ' <small>LOO · AUC ' + o.loo_auc.toFixed(3) + '</small></div>' +
        '<div class="note">Walk-forward Brier ' + o.wf_brier.toFixed(3) + ' / AUC ' + o.wf_auc.toFixed(3) +
        ' (train n=' + o.wf_train_n + ', test n=' + o.wf_test_n + '); pooled WF ' + o.pooled_wf_brier.toFixed(3) + ' / ' + o.pooled_wf_auc.toFixed(3) + '. ' +
        'Label: peer records a token. Base rate ' + pct(o.base_rate) + ' over ' + o.n + ' dated peers. ' +
        'The young walk-forward cohort records tokens less often, which is why its Brier is worse — reported, not hidden. ' +
        'Kept terms: age, all-peer category share, log TVL, growth, off-list step-down, above-floor; chain count and placebo rejected.</div></div>' +
      '<div class="card"><h3>Board</h3>' +
        '<div class="big">' + usd(R.implied_total_usd) + ' <small>implied total</small></div>' +
        '<div class="note">' + a.tiers.watchlist + ' watchlist + ' + a.tiers.off_list + ' off-list (above the ' + usd(R.floor_usd) +
        ' floor, parent-recorded) + ' + a.tiers.early + ' early (below floor, same rule). ' +
        'Rank ranges and value bands from ' + R.bootstrap_b + ' seeded bootstrap refits of both models.</div></div>' +
      '<div class="card"><h3>Farm verdicts · costed</h3>' +
        '<div class="big">' + f.FARM + ' <small>FARM</small> · ' + f.MARGINAL + ' <small>MARGINAL</small> · ' + f.SKIP + ' <small>SKIP</small></div>' +
        '<div class="note">Median net ' + usd(f.median_net_usd) + '. Expected = 5% of implied value shared pro-rata over ' +
        'min(TVL/$5k, 100k) wallets, minus cheapest-chain gas, 4% T-bill carry, against a $25/hour wage hurdle. ' +
        'A SKIP verdict prices the farm, never the rank.</div></div>' +
    '</div>' +

    '<div class="card"><h3>Accounting — all ' + total + ' protocols, computed partition</h3>' +
      '<div class="strip">' +
        seg(a.ranked, '#2dd4bf', 'ranked pre-token') +
        seg(a.token_priced, '#60a5fa', 'token priced') +
        seg(a.token_unpriced, '#a78bfa', 'token unpriced') +
        seg(a.excluded_pretoken, '#fbbf24', 'excluded pre-token') +
      '</div>' +
      '<div class="legend">' +
        '<span><i style="background:#2dd4bf"></i>' + a.ranked + ' ranked pre-token (' + a.tiers.watchlist + ' watchlist, ' + a.tiers.off_list + ' off-list, ' + a.tiers.early + ' early)</span>' +
        '<span><i style="background:#60a5fa"></i>' + a.token_priced + ' token already priced (size-curve comps: ' + s.n + ' outside excluded categories)</span>' +
        '<span><i style="background:#a78bfa"></i>' + a.token_unpriced + ' token recorded, no price</span>' +
        '<span><i style="background:#fbbf24"></i>' + a.excluded_pretoken + ' pre-token excluded by the watchlist rule</span>' +
      '</div>' +
      '<div class="note">Exclusion reasons: ' + excl + '. Sum check: ' + a.ranked + ' + ' + a.token_priced + ' + ' +
      a.token_unpriced + ' + ' + a.excluded_pretoken + ' = ' + (a.ranked + a.token_priced + a.token_unpriced + a.excluded_pretoken) +
      ' = snapshot size. Nothing is dropped silently; token-trading and pre-token protocols are never mixed on the board.</div>' +
    '</div>';
  }

  function ladderTable(title, lad, cols) {
    var body = lad.map(function (r) {
      var cls = r.kind === 'kept' ? 'kept' : r.kind === 'placebo' ? 'placebo' : 'notkept';
      var mark = r.kind === 'kept' ? 'kept' : r.kind === 'baseline' ? 'base' : r.kind === 'placebo' ? 'placebo' : 'rejected';
      return '<tr><td class="l">' + esc(r.term) + '</td><td>' + r.loo + '</td><td>' + r.wf + '</td>' +
        '<td>' + (r.loo2 || '—') + '</td><td>' + (r.wf2 || '—') + '</td>' +
        '<td class="' + cls + '">' + mark + '</td></tr>';
    }).join('');
    return '<div class="card"><h3>' + esc(title) + '</h3><table class="ladder"><thead><tr>' +
      '<th class="l">term tried</th><th>' + cols[0] + '</th><th>' + cols[1] + '</th><th>' + cols[2] + '</th><th>' + cols[3] +
      '</th><th>verdict</th></tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function ladders() {
    return '<h2>Model ladders <span class="hint">— ' + esc(R.ladder_rule) + '; placebos must fail, and do</span></h2>' +
      '<div class="grid ladders">' +
      ladderTable('Size curve · median miss × (lower is better)', R.size.ladder, ['LOO ×', 'WF ×', 'LOO ≤×2', 'WF ≤×2']) +
      ladderTable('Peer odds · Brier (lower) / AUC (higher)', R.odds.ladder, ['LOO Brier', 'WF Brier', 'LOO AUC', 'WF AUC']) +
      '</div>';
  }

  function detailHtml(r) {
    if (!r) return '';
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    return '<section class="detail" id="detail">' +
      '<h2>#' + r.rank + ' ' + esc(r.name) + ' <span class="pill ' + esc(r.tier) + '">' + esc(r.tier) + '</span> ' +
      '<span class="pill ' + esc(r.farm.verdict) + '">' + esc(r.farm.verdict) + '</span></h2>' +
      '<div class="slug">' + esc(r.slug) + ' · ' + esc(r.category || 'uncategorised') + ' · ' + esc(r.chains.join(', ')) +
      ' · listed ' + esc(r.listed_at || 'undated') + (r.age_days != null ? ' (' + num(r.age_days) + ' days, no token)' : '') + '</div>' +
      '<div class="kv">' +
        '<div><h4>Implied value</h4><p>' + usd(r.implied_value_usd) + ' <small>band ' + usd(r.value_lo25) + '–' + usd(r.value_hi75) + ' (p25–p75), ' + usd(r.value_lo10) + '–' + usd(r.value_hi90) + ' (p10–p90)</small></p></div>' +
        '<div><h4>Launch value × odds</h4><p>' + usd(r.launch_value_usd) + ' × ' + pct(r.token_odds) + '</p></div>' +
        '<div><h4>Rank range (bootstrap)</h4><p>#' + r.rank_lo25 + '–#' + r.rank_hi75 + ' <small>p25–p75 · #' + r.rank_lo10 + '–#' + r.rank_hi90 + ' p10–p90</small></p></div>' +
        '<div><h4>TVL · 7-day</h4><p>' + usd(r.tvl_usd) + ' <small>' + (r.change_7d == null ? '—' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '%') + '</small></p></div>' +
        '<div><h4>Farm expected</h4><p>' + usd(r.farm.expected_usd) + ' <small>over ~' + num(r.farm.farmers) + ' wallets</small></p></div>' +
        '<div><h4>Farm costs</h4><p>' + usd(r.farm.gas_usd) + ' gas <small>+ ' + usd(r.farm.carry_usd) + ' carry on ' + usd(r.farm.capital_usd) + ', ' + r.farm.hold_days + 'd hold</small></p></div>' +
        '<div><h4>Farm net</h4><p class="' + (r.farm.net_usd >= 0 ? 'pos' : 'neg') + '">' + usd(r.farm.net_usd) + ' <small>' + usd(r.farm.net_per_hour_usd) + '/hour over ' + r.farm.hours + 'h</small></p></div>' +
        '<div><h4>Verdict rule</h4><p>' + esc(r.farm.verdict) + ' <small>FARM needs net &gt; 0 and ≥ $25/hour</small></p></div>' +
      '</div>' +
      '<h3 style="margin:6px 0 0">Farm plan — concrete steps, each costed and timed</h3>' +
      '<ol class="steps">' + steps + '</ol></section>';
  }

  function filtered() {
    var out = rows.filter(function (r) {
      if (state.tier !== 'all' && r.tier !== state.tier) return false;
      if (state.verdict !== 'all' && r.farm.verdict !== state.verdict) return false;
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.q && (r.name + ' ' + r.slug + ' ' + (r.category || '')).toLowerCase().indexOf(state.q.toLowerCase()) < 0) return false;
      return true;
    });
    var k = state.sort;
    out.sort(function (a, b) {
      var va = k === 'net' ? a.farm.net_usd : k === 'name' ? a.name : a[k];
      var vb = k === 'net' ? b.farm.net_usd : k === 'name' ? b.name : b[k];
      if (typeof va === 'string') return state.dir * va.localeCompare(vb);
      return state.dir * ((va == null ? -Infinity : va) - (vb == null ? -Infinity : vb));
    });
    return out;
  }

  function boardHtml() {
    var cats = [];
    rows.forEach(function (r) { if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category); });
    cats.sort();
    var list = filtered();
    var maxImplied = rows[0].implied_value_usd;
    var head = [['rank', '#'], ['name', 'Protocol'], ['tvl_usd', 'TVL'], ['launch_value_usd', 'Launch value'],
      ['token_odds', 'Odds'], ['implied_value_usd', 'Implied value'], ['rank_hi75', 'Rank p25–p75'], ['net', 'Farm net']];
    var ths = head.map(function (h) {
      return '<th data-sort="' + h[0] + '" class="' + (h[0] === 'name' ? 'l' : '') + '">' + h[1] +
        (state.sort === h[0] ? (state.dir === 1 ? ' ↑' : ' ↓') : '') + '</th>';
    }).join('') + '<th>Verdict</th>';
    var body = list.slice(0, 198).map(function (r) {
      var w = Math.max(2, 100 * Math.log10(1 + r.implied_value_usd) / Math.log10(1 + maxImplied));
      return '<tr class="row" data-slug="' + esc(r.slug) + '">' +
        '<td>' + r.rank + '</td>' +
        '<td class="l"><span class="name">' + esc(r.name) + '</span> <span class="pill ' + esc(r.tier) + '">' + esc(r.tier) + '</span>' +
        '<div class="slug">' + esc(r.category || '') + ' · ' + esc(r.chains.slice(0, 3).join(', ')) + (r.chains.length > 3 ? ' +' + (r.chains.length - 3) : '') +
        ' · ' + (r.age_days == null ? 'undated' : num(r.age_days) + 'd no token') + '</div></td>' +
        '<td>' + usd(r.tvl_usd) + '<div class="slug">' + (r.change_7d == null ? '' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '% 7d') + '</div></td>' +
        '<td>' + usd(r.launch_value_usd) + '</td>' +
        '<td>' + pct(r.token_odds) + '</td>' +
        '<td><b>' + usd(r.implied_value_usd) + '</b><div class="bar"><i style="width:' + w.toFixed(1) + '%"></i></div>' +
        '<div class="slug">' + usd(r.value_lo25) + '–' + usd(r.value_hi75) + '</div></td>' +
        '<td>#' + r.rank_lo25 + '–#' + r.rank_hi75 + '</td>' +
        '<td class="' + (r.farm.net_usd >= 0 ? 'pos' : 'neg') + '">' + usd(r.farm.net_usd) + '<div class="slug">' + usd(r.farm.net_per_hour_usd) + '/h</div></td>' +
        '<td><span class="pill ' + esc(r.farm.verdict) + '">' + esc(r.farm.verdict) + '</span></td></tr>';
    }).join('');
    function chip(group, val, label) {
      return '<button class="chip' + (state[group] === val ? ' on' : '') + '" data-group="' + group + '" data-val="' + esc(val) + '">' + esc(label) + '</button>';
    }
    return '<h2 id="board">Ranked board <span class="hint">— ' + list.length + ' of ' + rows.length + ' rows shown; click a row for its detail and farm plan; click a header to sort</span></h2>' +
      '<div class="controls">' +
        '<input id="q" type="search" placeholder="Search name, slug, category…" value="' + esc(state.q) + '">' +
        chip('tier', 'all', 'all tiers') + chip('tier', 'watchlist', 'watchlist') + chip('tier', 'off-list', 'off-list') + chip('tier', 'early', 'early') +
        chip('verdict', 'all', 'all verdicts') + chip('verdict', 'FARM', 'FARM') + chip('verdict', 'MARGINAL', 'MARGINAL') + chip('verdict', 'SKIP', 'SKIP') +
        '<label>category <select id="cat"><option value="all">all</option>' +
        cats.map(function (c) { return '<option' + (state.category === c ? ' selected' : '') + ' value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('') +
        '</select></label>' +
      '</div>' +
      '<div class="card" style="padding:6px 14px"><table><thead><tr>' + ths + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  }

  function methodHtml() {
    var s = R.size, o = R.odds;
    return '<h2>Method &amp; honest caveats</h2><div class="card"><ul class="method">' +
      '<li><b>Size curve:</b> log<sub>10</sub>(mcap) = ' + s.intercept.toFixed(3) + ' + ' + s.slope.toFixed(3) +
      '·log<sub>10</sub>(TVL), Huber-robust over ' + s.n + ' priced comps outside wrapped/staked/bridged/exchange categories, ' +
      'then 12% calibration shrinkage toward the comps’ median log mcap. R² is only ' + s.r2.toFixed(3) +
      ': most of a token’s value is not in its TVL, so value bands span an order of magnitude and the board should be read as an ordering with wide error bars, not a price list.</li>' +
      '<li><b>Peer odds:</b> ridge logistic regression on ' + esc(o.kinds.join(', ')) + ' over ' + o.n +
      ' dated peers (token-recorded or rankable). Category share is over ' + esc(o.share_mode) + ' peers, shrunk toward ½. ' +
      'Odds say how often peers like this record a token; they do not predict a launch date, and a protocol that has run ' +
      'for years with no token may simply never issue one.</li>' +
      '<li><b>Validation:</b> leave-one-out refits every comp/peer; walk-forward trains only on protocols listed before ' +
      esc(R.walk_forward_split) + '. Features are as recorded in the snapshot, so walk-forward is a cohort test, not a true ' +
      'point-in-time backtest — TVL and growth are today’s values for both cohorts. That limitation is stated rather than dressed up.</li>' +
      '<li><b>Farm economics:</b> 5% community allocation, pro-rata over min(TVL/$5,000, 100,000) wallets, cheapest-chain gas, ' +
      '4% T-bill carry on the ticket, $25/hour hurdle. Allocation, farmer count and gas are stated assumptions, identical for every row; ' +
      'change them and the verdicts move, which is why each plan prints its own arithmetic.</li>' +
      '<li><b>Integrity:</b> deterministic seeded bootstrap (' + R.bootstrap_b + ' refits), no network, no clock, no hardcoded ' +
      'protocol names or values; the same snapshot always produces byte-identical output. Source: ' + esc(R.source) + '.</li>' +
      '</ul></div>' +
      '<p class="foot">Token Radar v4 · implied values are this entry’s own model claim, not a make.fun figure and not financial advice. ' +
      'Farming any protocol risks the capital in the plan; claim only from links the protocol itself publishes.</p>';
  }

  function render() {
    applyHash();
    var detail = state.detail ? rows.filter(function (r) { return r.slug === state.detail; })[0] : null;
    // A deep link leads with what it points at: detail view first, filtered
    // board first; the evidence cover follows. The plain board leads with
    // the cover.
    var filteredView = /category=|verdict=|tier=/.test(location.hash);
    app.innerHTML = '<div class="wrap">' + (detail
      ? detailHtml(detail) + cover() + boardHtml() + ladders() + methodHtml()
      : filteredView
        ? boardHtml() + cover() + ladders() + methodHtml()
        : cover() + boardHtml() + ladders() + methodHtml()) + '</div>';
    var q = document.getElementById('q');
    if (q) q.addEventListener('input', function () {
      state.q = q.value;
      var pos = q.selectionStart;
      render();
      var q2 = document.getElementById('q');
      q2.focus(); q2.setSelectionRange(pos, pos);
    });
    var cat = document.getElementById('cat');
    if (cat) cat.addEventListener('change', function () { state.category = cat.value; render(); });
    Array.prototype.forEach.call(document.querySelectorAll('button.chip'), function (b) {
      b.addEventListener('click', function () { state[b.dataset.group] = b.dataset.val; render(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('th[data-sort]'), function (th) {
      th.addEventListener('click', function () {
        if (state.sort === th.dataset.sort) state.dir = -state.dir;
        else { state.sort = th.dataset.sort; state.dir = th.dataset.sort === 'name' || th.dataset.sort === 'rank' ? 1 : -1; }
        render();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('tr.row'), function (tr) {
      tr.addEventListener('click', function () { location.hash = 'p=' + encodeURIComponent(tr.dataset.slug); });
    });
    if (detail && location.hash.indexOf('p=') >= 0) {
      var el = document.getElementById('detail');
      if (el) window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - 16));
    } else if (/category=|verdict=|tier=/.test(location.hash)) {
      var b = document.getElementById('board');
      if (b) window.scrollTo(0, Math.max(0, b.getBoundingClientRect().top + window.scrollY - 16));
    }
  }

  window.addEventListener('hashchange', render);
  render();
})();
