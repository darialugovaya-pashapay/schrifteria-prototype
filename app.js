/* ==========================================================================
   SCHRIFTERIA STANDALONE PROTOTYPE — ALL STATES & FULL LOGIC
   Matches Figma 125:49697 (Cart, 2-step Checkout, Quiz, Info Table, Policy,
   Multi-font ordering, Upgrade nudges, Stripe simulation & Thank You).
   ========================================================================== */

const W8 = [
  ['ExtraLight', 200],
  ['Light', 300],
  ['Regular', 400],
  ['Medium', 500],
  ['DemiBold', 600],
  ['Bold', 700],
  ['ExtraBold', 800],
  ['Black', 900],
];

const SUBS = [
  { id: 'upright',       name: 'Upright',        fs: 'normal', compact: false },
  { id: 'italic',        name: 'Italic',         fs: 'italic', compact: false },
  { id: 'compact',       name: 'Compact',        fs: 'normal', compact: true },
  { id: 'compactItalic', name: 'Compact Italic', fs: 'italic', compact: true },
];

const VARS = [
  { id: 'var-uo', name: 'Variable Oblique', base: 230 },
  { id: 'var-i',  name: 'Variable Italic',  base: 155 },
];

const FAMS = {
  'Schrifted Sans':  { ff: 'var(--font-sans)', specClass: 'spec-sans' },
  'Ritam Sans':      { ff: 'var(--font-ritam)', specClass: 'spec-sans' },
  'Schrifted Serif': { ff: 'var(--font-serif-d)', specClass: 'spec-serif' },
  'Schrifted Round': { ff: "'Nunito', var(--font-sans)", specClass: 'spec-round' },
  'Royalbrick':      { ff: "'Big Shoulders Display', var(--font-sans)", specClass: 'spec-royal' },
  'Sushka':          { ff: 'var(--font-sushka)', specClass: 'spec-sushka' },
};
const ALL_FAMS = Object.keys(FAMS);

const TIERS = {
  desktop: [
    ['1 user', 0],
    ['Up to 5 users', 0.5],
    ['Up to 10 users', 1.5],
    ['Up to 25 users', 2.5],
    ['Up to 50 users', 4],
    ['Up to 100 users', 6],
  ],
  web: [
    ['None', 0],
    ['Up to 25k pageviews / month', 2.5],
    ['Up to 100k pageviews / month', 5],
    ['Up to 250k pageviews / month', 9],
    ['Up to 500k pageviews / month', 13],
    ['Up to 1M pageviews / month', 17],
  ],
  app: [
    ['None', 0],
    ['Up to 2,500 MAU', 3],
    ['Up to 10,000 MAU', 4.5],
    ['Up to 50,000 MAU', 7],
    ['Up to 250,000 MAU', 10],
    ['Up to 1,000,000 MAU', 13],
  ],
  logo: [
    ['None', 0],
    ['Company up to 5 people', 2.87],
    ['Up to 25 people', 4.8],
    ['Up to 50 people', 6.8],
    ['Up to 100 people', 9.7],
  ],
};

const LICENSE_DEFS = [
  { id: 'desktop', name: 'Desktop', desc: 'Print, packaging, presentations and static graphics', hasTerm: true },
  { id: 'web',     name: 'Web',     desc: 'Websites and browser-based experiences', hasTerm: true },
  { id: 'app',     name: 'App',     desc: 'Fonts embedded in applications and software', hasTerm: true },
  { id: 'logo',    name: 'Logo',    desc: 'Logos, wordmarks and brand marks', hasTerm: false },
];

const PERP_MULT = 3;
const DESKTOP_YEAR_MULT = 0.4;
const TERM0 = { desktop: 'perp', web: 'year', app: 'year' };
const LIC0 = { desktop: 0, web: 0, app: 0, logo: 0 };

/* ==========================================================================
   STATE
   ========================================================================== */
function createInitialState() {
  return {
    screen: 'buy',
    curFam: 'Schrifted Sans',
    famOrder: ['Schrifted Sans'],
    cart: {},

    // Active typeface state (starts clean; user can click or add)
    sel: [],
    complete: false,
    lic: { ...LIC0 },
    deskOn: false,
    term: { ...TERM0 },
    deskHint: false,

    // Checkout state (2 steps)
    owner: 'company',
    email: '',
    licensee: '',
    webBrand: '',
    appName: '',
    logoName: '',
    news: false,
    consent: false,
    terms: false,
    promoApplied: '',
    promoError: false,
    tried: false,
    payError: false,

    // Post-purchase / upgrade state
    orders: 0,
    upgrade: null,

    // Quiz state
    qStep: 0,
    qUse: { desktop: true, web: false, app: false, logo: false },
    qTeam: 0,
    qWeb: 1,
    qApp: 1,
    qLogo: 1,
  };
}

let state = createInitialState();

/* ==========================================================================
   PRICING ENGINE
   ========================================================================== */
const fmt = (n) => '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const idsOf = (g) => g === 'var' ? VARS.map((v) => v.id) : W8.map((w) => `${g}-${w[0]}`);
const sname = (sub, w) => {
  if (sub === 'upright') return w;
  if (sub === 'italic') return w === 'Regular' ? 'Italic' : `${w} Italic`;
  if (sub === 'compact') return `${w} Compact`;
  return w === 'Regular' ? 'Compact Italic' : `${w} Compact Italic`;
};

function styleOf(id) {
  const [sub, w] = id.split('-');
  const su = SUBS.find((x) => x.id === sub);
  const wt = W8.find((x) => x[0] === w);
  return { name: sname(sub, w), w: wt[1], fs: su.fs };
}

function getFamState(f) {
  if (f === state.curFam) {
    return { sel: state.sel, complete: state.complete, lic: state.lic, deskOn: state.deskOn, term: state.term };
  }
  return { sel: [], complete: false, lic: { ...LIC0 }, deskOn: false, term: { ...TERM0 }, ...(state.cart[f] || {}) };
}

function setFamState(f, updater) {
  if (f === state.curFam) {
    Object.assign(state, updater(getFamState(f)));
  } else {
    const prev = getFamState(f);
    state.cart[f] = { ...prev, ...updater(prev) };
  }
}

function switchFam(f) {
  if (f === state.curFam) return;
  state.cart[state.curFam] = {
    sel: [...state.sel],
    complete: state.complete,
    lic: { ...state.lic },
    deskOn: state.deskOn,
    term: { ...state.term },
  };
  const next = state.cart[f] || {
    sel: [],
    complete: false,
    lic: { ...LIC0 },
    deskOn: false,
    term: { ...TERM0 },
  };
  delete state.cart[f];
  if (!state.famOrder.includes(f)) state.famOrder.push(f);
  state.curFam = f;
  state.sel = [...next.sel];
  state.complete = next.complete;
  state.lic = { ...next.lic };
  state.deskOn = next.deskOn;
  state.term = { ...next.term };
  state.deskHint = false;
}

function removeFam(f) {
  if (f === state.curFam) {
    state.sel = [];
    state.complete = false;
    return;
  }
  delete state.cart[f];
  state.famOrder = state.famOrder.filter((x) => x !== f);
}

function summarize(o) {
  const sl = o.sel || [];
  const has = (id) => sl.includes(id);
  const full = (g) => idsOf(g).every(has);
  const ci = !!o.complete;
  const statics = sl.filter((x) => !x.startsWith('var-'));
  const applied = [];
  let rest = statics;

  if (!ci && full('upright') && full('italic')) {
    applied.push('Upright + Italic');
    const inSet = (x) => x.startsWith('upright-') || x.startsWith('italic-');
    rest = statics.filter((x) => !inSet(x));
  }

  const varSel = VARS.filter((v) => has(v.id));
  const units = ci
    ? [290]
    : applied.map(() => 230).concat(rest.map(() => 54), varSel.map((v) => v.base));

  return { ci, applied, rest, varSel, units, statics };
}

function textOf(o) {
  if (o.ci) return 'Complete Family';
  return o.applied
    .map((x) => `${x} (package)`)
    .concat(
      o.rest.length ? [`${o.rest.length} ${o.rest.length === 1 ? 'single style' : 'single styles'}`] : [],
      o.varSel.map((v) => v.name)
    )
    .join(' + ');
}

function calcFam(f) {
  const st = getFamState(f);
  const o = summarize(st);
  const Lf = st.lic || LIC0;
  const TMf = { ...TERM0, ...(st.term || {}) };
  const DFf = TMf.desktop === 'year' ? DESKTOP_YEAR_MULT : 1;
  const dk = st.deskOn === true;
  const anyLic = dk || Lf.web > 0 || Lf.app > 0 || Lf.logo > 0;

  const mm = [
    TIERS.desktop[Lf.desktop][1],
    TIERS.web[Lf.web][1] * (TMf.web === 'perp' ? PERP_MULT : 1),
    TIERS.app[Lf.app][1] * (TMf.app === 'perp' ? PERP_MULT : 1),
    TIERS.logo[Lf.logo][1],
  ];

  const dPart = (b) => Math.round((b + Math.round(b * mm[0])) * DFf);
  const priceOf = (b) =>
    !anyLic
      ? b
      : (dk ? dPart(b) : 0) + mm.slice(1).reduce((a, m) => a + Math.round(b * m), 0);

  const total = o.units.reduce((a, b) => a + priceOf(b), 0);
  const sp = priceOf(54);
  const listTotal = o.ci
    ? 32 * sp
    : o.statics.length * sp + o.varSel.reduce((a, v) => a + priceOf(v.base), 0);

  const lics = LICENSE_DEFS.map((l) => {
    const isD = l.id === 'desktop';
    const v = Lf[l.id];
    const on = isD ? dk : v > 0;
    if (!on) return null;
    const perp = l.hasTerm ? TMf[l.id] === 'perp' : true;
    return {
      id: l.id,
      name: l.name,
      tierLabel: TIERS[l.id][v][0],
      termSfx: perp ? ', perpetual' : ', 1 year',
    };
  }).filter(Boolean);

  const items = o.ci
    ? [{ t: 'Complete Family', sub: '32 styles + 2 variable fonts', rmKey: 'complete' }]
    : o.applied
        .map((x) => ({ t: x, sub: 'Package, 16 styles', rmKey: `pkg:${x}` }))
        .concat(
          o.rest.map((id) => ({ t: styleOf(id).name, sub: 'Single style', rmKey: `st:${id}` })),
          o.varSel.map((v) => ({ t: v.name, sub: 'Variable font', rmKey: `var:${v.id}` }))
        );

  return {
    f,
    o,
    anyLic,
    noLic: !anyLic,
    priceOf,
    sp,
    total,
    listTotal,
    lics,
    items,
    empty: o.units.length === 0,
    licText: lics.length ? lics.map((l) => l.name).join(' + ') : 'no license yet',
  };
}

function getAllCalcs() {
  return state.famOrder.map(calcFam).filter((c) => !c.empty);
}

function computeNudge(curCalc) {
  const { o, priceOf, sp, total } = curCalc;
  const orderBase = o.units.reduce((a, b) => a + b, 0);
  const count = o.units.length;
  if (o.ci || count === 0) return null;

  if (orderBase >= 290) {
    return {
      html: `<strong>Complete Family is cheaper: save ${fmt(total - priceOf(290))}</strong> — all 32 styles and 2 variable fonts for ${fmt(priceOf(290))}`,
      btn: 'Upgrade',
      action: () => { state.complete = true; state.sel = []; renderAll(); },
    };
  }

  if (o.applied.length || o.varSel.length) {
    const diff = priceOf(290) - total;
    if (diff <= 0) return null;
    return {
      html: `<strong>For ${fmt(diff)} more</strong> — upgrade to Complete Family and get all 32 styles and both variable fonts`,
      btn: 'Upgrade',
      action: () => { state.complete = true; state.sel = []; renderAll(); },
    };
  }

  if (o.statics.length >= 1) {
    const n = o.statics.length;
    const own = n * sp;
    const hasCompact = o.statics.some((x) => x.startsWith('compact-') || x.startsWith('compactItalic-'));

    if (hasCompact) {
      const diff = priceOf(290) - own;
      return {
        html: diff > 0
          ? `<strong>${32 - n} more styles for ${fmt(diff)}</strong> — upgrade to Complete Family and get all 32 styles`
          : `<strong>Complete Family is cheaper than your ${n} styles</strong> — get all 32 styles for ${fmt(priceOf(290))}`,
        btn: 'Upgrade',
        action: () => { state.complete = true; state.sel = []; renderAll(); },
      };
    }

    const part = 'italic';
    const nm = 'Upright + Italic';
    const diff = priceOf(230) - own;
    return {
      html: diff > 0
        ? `<strong>${16 - n} more styles for ${fmt(diff)}</strong> — upgrade to the ${nm} package and get all 16 styles`
        : `<strong>The ${nm} package is cheaper</strong> — get all 16 styles for ${fmt(priceOf(230))}`,
      btn: 'Upgrade',
      action: () => {
        idsOf('upright').concat(idsOf(part)).forEach((id) => {
          if (!state.sel.includes(id)) state.sel.push(id);
        });
        renderAll();
      },
    };
  }
  return null;
}

/* ==========================================================================
   NAVIGATION
   ========================================================================== */
function goScreen(screen) {
  state.screen = screen;
  ['buy', 'checkout', 'stripe', 'done'].forEach((s) => {
    document.getElementById(`screen-${s}`).hidden = s !== screen;
  });
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ==========================================================================
   INITIALIZATION & EVENTS
   ========================================================================== */
function init() {
  document.getElementById('logoHomeBtn').addEventListener('click', () => goScreen('buy'));
  document.getElementById('buyBackBtn').addEventListener('click', () => goScreen('buy'));
  document.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => goScreen(b.dataset.nav)));

  document.getElementById('headerCartBtn').addEventListener('click', () => {
    goScreen('checkout');
  });

  document.getElementById('clearStylesBtn').addEventListener('click', () => {
    const hasAny = state.complete || state.sel.length > 0;
    if (hasAny) {
      state.complete = false;
      state.sel = [];
    } else {
      state.complete = true;
      state.sel = [];
    }
    renderAll();
  });

  document.getElementById('dockCheckoutBtn').addEventListener('click', () => {
    const calcs = getAllCalcs();
    const needLic = calcs.find((c) => c.noLic);
    if (needLic) {
      if (needLic.f !== state.curFam) switchFam(needLic.f);
      state.deskHint = true;
      renderAll();
      document.getElementById('licensesSection').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    goScreen('checkout');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.sft-dd')) {
      document.querySelectorAll('.sft-dd.is-open').forEach((dd) => {
        dd.classList.remove('is-open');
        dd.querySelector('.sft-dd-btn')?.setAttribute('aria-expanded', 'false');
        const m = dd.querySelector('.sft-dd-menu');
        if (m) m.hidden = true;
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.sft-dd.is-open').forEach((dd) => {
        dd.classList.remove('is-open');
        const btn = dd.querySelector('.sft-dd-btn');
        btn?.setAttribute('aria-expanded', 'false');
        const m = dd.querySelector('.sft-dd-menu');
        if (m) m.hidden = true;
        btn?.focus();
      });
    }
  });

  bindCheckoutEvents();
  bindStripeAndDoneEvents();
  bindModalEvents();
  renderAll();
}

function bindCheckoutEvents() {
  document.getElementById('backToOrderBtn').addEventListener('click', () => {
    if (state.upgrade) {
      state.upgrade = null;
      goScreen('done');
    } else {
      goScreen('buy');
    }
  });
  document.getElementById('orderEditBtn').addEventListener('click', () => goScreen('buy'));

  const ownerMeta = {
    company: { label: 'Company name', ph: 'North Studio Ltd' },
    client:  { label: "Client's company or full name", ph: 'Client Studio GmbH' },
    self:    { label: 'Your full name', ph: 'First and last name' },
  };

  document.querySelectorAll('[data-owner]').forEach((tab) => {
    tab.addEventListener('click', () => {
      state.owner = tab.dataset.owner;
      document.querySelectorAll('[data-owner]').forEach((t) => {
        const active = t.dataset.owner === state.owner;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-checked', String(active));
      });
      document.getElementById('ownerNameLabel').textContent = ownerMeta[state.owner].label;
      document.getElementById('ownerNameInput').placeholder = ownerMeta[state.owner].ph;
    });
  });

  const bindField = (id, key) => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      state[key] = el.value;
      if (state.tried) renderCheckout();
    });
  };
  bindField('emailInput', 'email');
  bindField('ownerNameInput', 'licensee');
  bindField('detailWebInput', 'webBrand');
  bindField('detailAppInput', 'appName');
  bindField('detailLogoInput', 'logoName');

  document.getElementById('optNewsletter').addEventListener('change', (e) => { state.news = e.target.checked; });

  document.getElementById('reqLicensing').addEventListener('change', (e) => {
    if (e.target.checked) {
      e.target.checked = false;
      document.getElementById('policyModal').showModal();
    } else {
      state.consent = false;
      renderCheckout();
    }
  });

  document.getElementById('openPolicyBtn').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('policyModal').showModal();
  });

  document.getElementById('acceptPolicyBtn').addEventListener('click', () => {
    state.consent = true;
    document.getElementById('reqLicensing').checked = true;
    document.getElementById('policyModal').close();
    renderCheckout();
  });

  document.getElementById('reqTerms').addEventListener('change', (e) => {
    state.terms = e.target.checked;
    renderCheckout();
  });

  // Promo code (NY2027 -> -10%, anything else -> error state)
  document.getElementById('promoInput').addEventListener('input', () => {
    if (state.promoError) {
      state.promoError = false;
      renderCheckout();
    }
  });

  document.getElementById('promoInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('promoApplyBtn').click();
    }
  });

  document.getElementById('promoApplyBtn').addEventListener('click', () => {
    const raw = document.getElementById('promoInput').value.trim().toUpperCase();
    if (raw === 'NY2027') {
      state.promoApplied = raw;
      state.promoError = false;
    } else {
      state.promoApplied = '';
      state.promoError = true;
    }
    renderCheckout();
  });

  document.getElementById('promoRemoveBtn').addEventListener('click', () => {
    state.promoApplied = '';
    state.promoError = false;
    document.getElementById('promoInput').value = '';
    renderCheckout();
  });

  // Form submit -> Stripe screen
  document.getElementById('checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.tried = true;
    const errs = getCheckoutErrors();
    const calcs = getAllCalcs();
    const empty = calcs.length === 0 && !state.upgrade;
    const missingLic = calcs.some((c) => c.noLic);

    if (errs.length > 0 || empty || missingLic) {
      renderCheckout();
      if (errs.length > 0) {
        document.getElementById('checkoutErrorBanner').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }
    state.payError = false;
    goScreen('stripe');
  });
}

function bindStripeAndDoneEvents() {
  document.getElementById('stripeBackBtn').addEventListener('click', () => goScreen('checkout'));
  document.getElementById('stripeFailBtn').addEventListener('click', () => {
    state.payError = true;
    goScreen('checkout');
  });
  document.getElementById('stripeOkBtn').addEventListener('click', () => {
    if (state.upgrade) {
      Object.assign(state, state.upgrade.next);
      state.upgrade = null;
      state.orders += 1;
      state.promoApplied = '';
    }
    state.payError = false;
    goScreen('done');
  });
  document.getElementById('restartBtn').addEventListener('click', () => {
    state = createInitialState();
    document.getElementById('emailInput').value = '';
    document.getElementById('ownerNameInput').value = '';
    document.getElementById('detailWebInput').value = '';
    document.getElementById('detailAppInput').value = '';
    document.getElementById('detailLogoInput').value = '';
    document.getElementById('promoInput').value = '';
    document.getElementById('reqLicensing').checked = false;
    document.getElementById('reqTerms').checked = false;
    goScreen('buy');
  });
}

function bindModalEvents() {
  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => document.getElementById(b.dataset.closeModal).close());
  });

  ['quizModal', 'compareModal', 'policyModal'].forEach((id) => {
    const dlg = document.getElementById(id);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  });

  document.getElementById('compareToPolicyBtn').addEventListener('click', () => {
    document.getElementById('compareModal').close();
    document.getElementById('policyModal').showModal();
  });

  document.getElementById('openQuizBtn').addEventListener('click', () => {
    state.qStep = 0;
    state.qTeam = state.lic.desktop;
    const any = state.deskOn || state.lic.web > 0 || state.lic.app > 0 || state.lic.logo > 0;
    state.qUse = {
      desktop: state.deskOn || !any,
      web: state.lic.web > 0,
      app: state.lic.app > 0,
      logo: state.lic.logo > 0,
    };
    state.qWeb = state.lic.web || 1;
    state.qApp = state.lic.app || 1;
    state.qLogo = state.lic.logo || 1;
    renderQuiz();
    document.getElementById('quizModal').showModal();
  });
}

/* ==========================================================================
   LICENSE QUIZ RENDER (matching 125:50021)
   ========================================================================== */
function renderQuiz() {
  const steps = ['use']
    .concat(
      state.qUse.desktop ? ['team'] : [],
      state.qUse.web ? ['web'] : [],
      state.qUse.app ? ['app'] : [],
      state.qUse.logo ? ['logo'] : [],
      ['result']
    );
  const idx = Math.min(state.qStep, steps.length - 1);
  const cur = steps[idx];

  document.getElementById('quizStepLabel').textContent = `Step ${idx + 1} of ${steps.length}`;
  document.getElementById('quizProgressFill').style.width = `${((idx + 1) / steps.length) * 100}%`;

  const body = document.getElementById('quizBody');
  const foot = document.getElementById('quizFoot');

  if (cur === 'use') {
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">WHERE WILL YOU USE THE FONT?</h2>
      <div class="quiz-opts">
        ${[['desktop', 'Desktop'], ['web', 'Websites'], ['app', 'Apps'], ['logo', 'Logo']]
          .map(([k, lbl]) => `<button type="button" class="quiz-opt ${state.qUse[k] ? 'is-selected' : ''}" data-quse="${k}">${lbl}</button>`)
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-quse]').forEach((b) => {
      b.addEventListener('click', () => { state.qUse[b.dataset.quse] = !state.qUse[b.dataset.quse]; renderQuiz(); });
    });
  } else if (cur === 'team') {
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">HOW MANY PEOPLE ON COMPUTERS?</h2>
      <p class="modal-subtitle">Count everyone who will install it in Figma, Adobe apps or Office.</p>
      <div class="quiz-opts">
        ${['Just me', '2–5', '6–10', '11–25', '26–50', '51–100']
          .map((lbl, i) => `<button type="button" class="quiz-opt ${state.qTeam === i ? 'is-selected' : ''}" data-qval="${i}">${lbl}</button>`)
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-qval]').forEach((b) => {
      b.addEventListener('click', () => { state.qTeam = Number(b.dataset.qval); renderQuiz(); });
    });
  } else if (cur === 'web') {
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">WEBSITE TRAFFIC PER MONTH</h2>
      <div class="quiz-opts">
        ${['Up to 25k', 'Up to 100k', 'Up to 250k', 'Up to 500k', 'Up to 1M']
          .map((lbl, i) => `<button type="button" class="quiz-opt ${state.qWeb === i + 1 ? 'is-selected' : ''}" data-qval="${i + 1}">${lbl}</button>`)
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-qval]').forEach((b) => {
      b.addEventListener('click', () => { state.qWeb = Number(b.dataset.qval); renderQuiz(); });
    });
  } else if (cur === 'app') {
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">APP USERS PER MONTH (MAU)</h2>
      <div class="quiz-opts">
        ${['Up to 2,500', 'Up to 10,000', 'Up to 50,000', 'Up to 250,000', 'Up to 1M']
          .map((lbl, i) => `<button type="button" class="quiz-opt ${state.qApp === i + 1 ? 'is-selected' : ''}" data-qval="${i + 1}">${lbl}</button>`)
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-qval]').forEach((b) => {
      b.addEventListener('click', () => { state.qApp = Number(b.dataset.qval); renderQuiz(); });
    });
  } else if (cur === 'logo') {
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">HOW BIG IS THE COMPANY?</h2>
      <div class="quiz-opts">
        ${['Up to 5', 'Up to 25', 'Up to 50', 'Up to 100']
          .map((lbl, i) => `<button type="button" class="quiz-opt ${state.qLogo === i + 1 ? 'is-selected' : ''}" data-qval="${i + 1}">${lbl}</button>`)
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-qval]').forEach((b) => {
      b.addEventListener('click', () => { state.qLogo = Number(b.dataset.qval); renderQuiz(); });
    });
  } else {
    const rows = [];
    if (state.qUse.desktop) rows.push(['Desktop', TIERS.desktop[state.qTeam][0]]);
    if (state.qUse.web) rows.push(['Web', TIERS.web[state.qWeb][0]]);
    if (state.qUse.app) rows.push(['App', TIERS.app[state.qApp][0]]);
    if (state.qUse.logo) rows.push(['Logo', TIERS.logo[state.qLogo][0]]);
    body.innerHTML = `
      <h2 class="modal-title" id="quizModalHeading">YOU NEED</h2>
      <div class="quiz-results">
        ${rows.map(([n, t]) => `<div class="quiz-res-row"><strong>${n}</strong><span>${t}</span></div>`).join('')}
      </div>
    `;
  }

  foot.innerHTML = `
    ${cur === 'result' ? '<button type="button" class="underline-btn" id="quizCompareBtn" style="margin-right:auto">Compare all licenses</button>' : ''}
    ${idx > 0 ? '<button type="button" class="quiz-back-btn" id="quizBackBtn">Back</button>' : ''}
    ${cur !== 'result'
      ? '<button type="button" class="btn-neon" id="quizNextBtn">Next</button>'
      : '<button type="button" class="btn-neon" id="quizApplyBtn">Apply to my order</button>'}
  `;

  const backBtn = document.getElementById('quizBackBtn');
  if (backBtn) backBtn.addEventListener('click', () => { state.qStep = Math.max(0, idx - 1); renderQuiz(); });
  const nextBtn = document.getElementById('quizNextBtn');
  if (nextBtn) nextBtn.addEventListener('click', () => { state.qStep = idx + 1; renderQuiz(); });
  const applyBtn = document.getElementById('quizApplyBtn');
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      state.deskOn = state.qUse.desktop;
      state.lic = {
        desktop: state.qTeam,
        web: state.qUse.web ? state.qWeb : 0,
        app: state.qUse.app ? state.qApp : 0,
        logo: state.qUse.logo ? state.qLogo : 0,
      };
      state.deskHint = false;
      document.getElementById('quizModal').close();
      renderAll();
    });
  }
  const cmpBtn = document.getElementById('quizCompareBtn');
  if (cmpBtn) {
    cmpBtn.addEventListener('click', () => {
      document.getElementById('quizModal').close();
      document.getElementById('compareModal').showModal();
    });
  }
}

/* ==========================================================================
   RENDER ALL
   ========================================================================== */
function renderAll() {
  const curCalc = calcFam(state.curFam);
  const allCalcs = getAllCalcs();

  const totalUnits = state.screen === 'done' ? 0 : allCalcs.reduce((sum, c) => sum + c.o.units.length, 0);
  document.getElementById('cartCount').textContent = String(totalUnits);

  renderBuy(curCalc, allCalcs);
  renderCheckout();
  renderStripeAndDone(curCalc, allCalcs);
}

function renderBuy(curCalc, allCalcs) {
  document.getElementById('buyPageTitle').textContent =
    state.famOrder.length > 1 ? 'Buy fonts' : `Buy SFT ${state.curFam}`;
  document.getElementById('step1-title').textContent =
    state.famOrder.length > 1 ? `WHERE WILL YOU USE ${state.curFam.toUpperCase()}?` : 'WHERE WILL YOU USE THE FONT?';
  document.getElementById('stylesFamilyName').textContent = `SFT ${state.curFam}`;
  document.getElementById('stylesFamilyName').style.fontFamily = FAMS[state.curFam].ff;

  // Collapsed typeface cards
  const ci = state.famOrder.indexOf(state.curFam);
  renderFamList('famSumBefore', state.famOrder.slice(0, ci));
  renderFamList('famSumAfter', state.famOrder.slice(ci + 1));

  const banner = document.getElementById('activeFamBanner');
  banner.hidden = state.famOrder.length <= 1;
  if (!banner.hidden) {
    document.getElementById('activeFamKicker').textContent = `Typeface ${ci + 1} of ${state.famOrder.length}`;
    document.getElementById('activeFamTitle').textContent = `SFT ${state.curFam}`;
    document.getElementById('activeFamTitle').style.fontFamily = FAMS[state.curFam].ff;
  }

  // 1. Licenses
  const listEl = document.getElementById('licenseList');
  const ddCaretSvg = '<svg class="sft-dd-caret" width="10" height="7" viewBox="0 0 12 9" fill="none" aria-hidden="true"><polygon points="1.5,1.5 10.5,1.5 6,7.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>';
  const ddCheckSvg = '<svg class="sft-dd-check" width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7.5L5.5 11L12 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const renderDropdown = ({ cls, kind, licId, ariaLabel, currentLabel, options }) => `
    <div class="sft-dd ${cls}" data-dd-kind="${kind}" data-dd-lic="${licId}">
      <button type="button" class="sft-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${ariaLabel}">
        <span>${currentLabel}</span>
        ${ddCaretSvg}
      </button>
      <div class="sft-dd-menu" role="listbox" aria-label="${ariaLabel}" hidden>
        ${options.map((o) => `
          <button type="button" class="sft-dd-opt ${o.selected ? 'is-selected' : ''}" role="option" aria-selected="${o.selected}" data-dd-val="${o.value}">
            <span>${o.label}</span>
            ${o.selected ? ddCheckSvg : ''}
          </button>
        `).join('')}
      </div>
    </div>
  `;

  listEl.innerHTML = LICENSE_DEFS.map((l) => {
    const isD = l.id === 'desktop';
    const tierIdx = state.lic[l.id];
    const on = isD ? state.deskOn : tierIdx > 0;
    const termKey = l.hasTerm ? (state.term[l.id] || (isD ? 'perp' : 'year')) : 'perp';
    const tierOpts = TIERS[l.id].map((t, i) => ({ value: String(i), label: t[0], selected: i === tierIdx })).filter((o) => isD || o.value !== '0');
    const curTierLabel = (tierOpts.find((o) => o.selected) || tierOpts[0]).label;
    const termOpts = [
      { value: 'year', label: '1 year', selected: termKey === 'year' },
      { value: 'perp', label: 'Perpetual', selected: termKey === 'perp' },
    ];
    const curTermLabel = termKey === 'year' ? '1 year' : 'Perpetual';

    return `
      <div class="license-card ${on ? 'is-selected' : 'is-clickable'}" data-lic-card="${l.id}">
        <div class="license-row">
          <div class="license-info">
            <h3 class="license-name">${l.name}</h3>
            <p class="license-desc">${l.desc}</p>
          </div>
          <button type="button" class="btn-lic-select" data-toggle-lic="${l.id}" aria-pressed="${on}">
            ${on
              ? '<svg class="check-svg" width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M2 7.5L5.5 11L12 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Selected</span>'
              : 'Select'}
          </button>
        </div>
        ${on ? `
          <div class="license-config">
            ${renderDropdown({ cls: 'tier-select', kind: 'tier', licId: l.id, ariaLabel: `${l.name} tier`, currentLabel: curTierLabel, options: tierOpts })}
            ${l.hasTerm
              ? renderDropdown({ cls: 'term-select', kind: 'term', licId: l.id, ariaLabel: `${l.name} term`, currentLabel: curTermLabel, options: termOpts })
              : `<span class="term-fixed">Perpetual</span>`}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  listEl.querySelectorAll('[data-lic-card]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (!card.classList.contains('is-clickable')) return;
      if (e.target.closest('button, .sft-dd')) return;
      const id = card.dataset.licCard;
      if (id === 'desktop') state.deskOn = true;
      else state.lic[id] = 1;
      state.deskHint = false;
      renderAll();
    });
  });

  listEl.querySelectorAll('[data-toggle-lic]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.toggleLic;
      if (id === 'desktop') state.deskOn = !state.deskOn;
      else state.lic[id] = state.lic[id] > 0 ? 0 : 1;
      state.deskHint = false;
      renderAll();
    });
  });

  listEl.querySelectorAll('.sft-dd').forEach((dd) => {
    const btn = dd.querySelector('.sft-dd-btn');
    const menu = dd.querySelector('.sft-dd-menu');
    const closeAll = () => {
      listEl.querySelectorAll('.sft-dd.is-open').forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.sft-dd-btn')?.setAttribute('aria-expanded', 'false');
        const m = other.querySelector('.sft-dd-menu');
        if (m) m.hidden = true;
      });
    };

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = dd.classList.contains('is-open');
      closeAll();
      if (!wasOpen) {
        dd.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
        menu.hidden = false;
      }
    });

    dd.querySelectorAll('.sft-dd-opt').forEach((opt) => {
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const kind = dd.dataset.ddKind;
        const licId = dd.dataset.ddLic;
        const val = opt.dataset.ddVal;
        if (kind === 'tier') {
          state.lic[licId] = Number(val);
          state.deskHint = false;
        } else {
          state.term[licId] = val;
        }
        renderAll();
      });
    });
  });

  document.getElementById('deskHintError').hidden = !state.deskHint;

  // 2. Styles Matrix (2-column row-by-row grid)
  const matrixEl = document.getElementById('stylesMatrix');
  const famFF = FAMS[state.curFam].ff;
  const compIn = state.complete;

  matrixEl.innerHTML = SUBS.map((su) => {
    const colIds = idsOf(su.id);
    const allOn = compIn || colIds.every((id) => state.sel.includes(id));
    return `
      <div class="style-col">
        <div class="style-col-head">
          <span class="style-col-title">${su.name}</span>
          <button type="button" class="style-col-all" data-col-all="${su.id}">${allOn ? 'Clear all' : 'Select all'}</button>
        </div>
        ${W8.map(([w, wt]) => {
          const id = `${su.id}-${w}`;
          const checked = compIn || state.sel.includes(id);
          return `
            <button type="button" class="style-item ${checked ? 'is-checked' : ''}" data-style-id="${id}" aria-pressed="${checked}">
              <span class="sq-check" aria-hidden="true"></span>
              <span class="style-sample ${su.compact ? 'is-compact' : ''}" style="font-family:${famFF};font-weight:${wt};font-style:${su.fs}">${w}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }).join('');

  const unpackComplete = () => {
    if (!state.complete) return;
    state.complete = false;
    state.sel = SUBS.flatMap((su) => idsOf(su.id));
  };

  matrixEl.querySelectorAll('[data-col-all]').forEach((b) => {
    b.addEventListener('click', () => {
      const colIds = idsOf(b.dataset.colAll);
      if (state.complete) {
        unpackComplete();
        state.sel = state.sel.filter((x) => !colIds.includes(x));
      } else {
        const allOn = colIds.every((id) => state.sel.includes(id));
        if (allOn) state.sel = state.sel.filter((x) => !colIds.includes(x));
        else colIds.forEach((id) => { if (!state.sel.includes(id)) state.sel.push(id); });
      }
      renderAll();
    });
  });

  matrixEl.querySelectorAll('[data-style-id]').forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.styleId;
      if (state.complete) {
        unpackComplete();
        state.sel = state.sel.filter((x) => x !== id);
      } else if (state.sel.includes(id)) {
        state.sel = state.sel.filter((x) => x !== id);
      } else {
        state.sel.push(id);
      }
      renderAll();
    });
  });

  const hasAnyStyle = compIn || state.sel.length > 0;
  const clearBtn = document.getElementById('clearStylesBtn');
  clearBtn.hidden = false;
  clearBtn.textContent = hasAnyStyle ? 'Clear all' : 'Select all';

  // 3. Packages & Variable
  const sp = curCalc.sp;
  const pct = (base, n) => `Save ${Math.round((1 - curCalc.priceOf(base) / (n * sp)) * 100)}%`;
  const per = (base, n) => `${fmt(Math.round(curCalc.priceOf(base) / n))} per style`;
  const fullU = idsOf('upright').every((id) => state.sel.includes(id));
  const fullI = idsOf('italic').every((id) => state.sel.includes(id));

  const pkgDefs = [
    { key: 'complete', name: 'Complete Family', desc: '32 styles and both variable fonts', price: fmt(curCalc.priceOf(290)), unit: per(290, 32), save: pct(290, 32), tag: 'Best price', tagClass: 'badge-best', selected: compIn, dim: false },
    { key: 'upright-italic', name: 'Upright + Italic', desc: '16 styles: 8 upright and 8 true italics', price: fmt(curCalc.priceOf(230)), unit: per(230, 16), save: pct(230, 16), tag: '', tagClass: '', selected: !compIn && fullU && fullI, dim: compIn },
  ];

  const pkgStack = document.getElementById('packagesStack');
  pkgStack.innerHTML = pkgDefs.map((p) => `
    <button type="button" class="pkg-card ${p.selected ? 'is-selected' : ''}" data-pkg-key="${p.key}" style="${p.dim ? 'opacity:0.45' : ''}">
      <span class="sq-check" aria-hidden="true"></span>
      <span class="pkg-body">
        <span class="pkg-top">
          <span class="pkg-name">${p.name}</span>
          <span class="pkg-price">${p.price}</span>
        </span>
        <span class="pkg-desc">${p.desc}</span>
        <span class="pkg-badges">
          <span class="pkg-unit">${p.unit}</span>
          <span class="badge-save">${p.save}</span>
          ${p.tag ? `<span class="${p.tagClass}">${p.tag}</span>` : ''}
        </span>
      </span>
    </button>
  `).join('');

  pkgStack.querySelectorAll('[data-pkg-key]').forEach((b) => {
    b.addEventListener('click', () => {
      const k = b.dataset.pkgKey;
      if (k === 'complete') {
        state.complete = !state.complete;
        if (state.complete) state.sel = [];
      } else if (!state.complete && k === 'upright-italic') {
        const pairIds = idsOf('upright').concat(idsOf('italic'));
        if (fullU && fullI) {
          state.sel = state.sel.filter((x) => !pairIds.includes(x));
        } else {
          pairIds.forEach((id) => { if (!state.sel.includes(id)) state.sel.push(id); });
        }
      }
      renderAll();
    });
  });

  const varStack = document.getElementById('variableStack');
  varStack.innerHTML = VARS.map((v) => {
    const on = compIn || state.sel.includes(v.id);
    return `
      <button type="button" class="var-card ${on ? 'is-checked' : ''}" data-var-id="${v.id}" style="${compIn ? 'opacity:0.55' : ''}">
        <span class="sq-check" aria-hidden="true"></span>
        <span class="var-name">${v.name}</span>
        <span class="var-price">${compIn ? 'Included' : '+' + fmt(curCalc.priceOf(v.base))}</span>
      </button>
    `;
  }).join('');

  varStack.querySelectorAll('[data-var-id]').forEach((b) => {
    b.addEventListener('click', () => {
      if (state.complete) return;
      const id = b.dataset.varId;
      if (state.sel.includes(id)) state.sel = state.sel.filter((x) => x !== id);
      else state.sel.push(id);
      renderAll();
    });
  });

  const singlesNote = document.getElementById('singlesNote');
  if (!compIn && curCalc.o.rest.length > 0) {
    singlesNote.hidden = false;
    singlesNote.textContent = `Plus ${curCalc.o.rest.length} ${curCalc.o.rest.length === 1 ? 'single style' : 'single styles'}, ${fmt(curCalc.o.rest.length * sp)}`;
  } else {
    singlesNote.hidden = true;
  }

  // 4. Make a Pair
  const remainingFams = ALL_FAMS.filter((f) => !state.famOrder.includes(f));
  document.getElementById('pairSection').hidden = remainingFams.length === 0;
  const needFirst = !curCalc.empty && curCalc.noLic;

  document.getElementById('pair-title').textContent = state.famOrder.length >= 2 ? 'ADD ONE MORE TYPEFACE' : 'MAKE A PAIR';
  const lockErr = document.getElementById('pairLockError');
  lockErr.hidden = !needFirst;
  lockErr.textContent = `Choose a license for ${state.curFam} first, then add the next font.`;

  const pairGrid = document.getElementById('pairGrid');
  pairGrid.innerHTML = remainingFams.map((f) => `
    <article class="pair-card">
      <div class="pair-specimen ${FAMS[f].specClass}">Aa</div>
      <div>
        <h3 class="pair-name" style="font-family:${FAMS[f].ff}">${f}</h3>
        <p class="pair-price">From ${fmt(sp)} per style</p>
      </div>
      <div class="pair-actions">
        <button type="button" class="btn-outline">View</button>
        <button type="button" class="btn-solid" data-add-fam="${f}">+ Add</button>
      </div>
    </article>
  `).join('');

  pairGrid.querySelectorAll('[data-add-fam]').forEach((b) => {
    b.addEventListener('click', () => {
      if (needFirst) {
        state.deskHint = true;
        renderAll();
        document.getElementById('licensesSection').scrollIntoView({ behavior: 'smooth' });
        return;
      }
      switchFam(b.dataset.addFam);
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // 5. Sticky Bottom Dock
  const hasItems = allCalcs.length > 0;
  const dock = document.getElementById('stickyDock');
  dock.hidden = !(state.screen === 'buy' && hasItems);
  if (!dock.hidden) {
    const ordTotal = allCalcs.reduce((a, c) => a + c.total, 0);
    const listAll = allCalcs.reduce((a, c) => a + c.listTotal, 0);
    const multi = allCalcs.length > 1 || (allCalcs.length === 1 && allCalcs[0].f !== state.curFam);

    const nudge = computeNudge(curCalc);
    const nudgeEl = document.getElementById('dockNudge');
    nudgeEl.hidden = !nudge;
    if (nudge) {
      document.getElementById('dockNudgeText').innerHTML = nudge.html;
      const uBtn = document.getElementById('dockUpgradeBtn');
      uBtn.textContent = nudge.btn;
      uBtn.onclick = nudge.action;
    }

    document.getElementById('dockSummary').textContent = multi
      ? allCalcs.map((c) => `${c.f}: ${textOf(c.o)}`).join(', ')
      : textOf(curCalc.o);
    document.getElementById('dockTotal').textContent = fmt(ordTotal);
  }
}

function renderFamList(containerId, fams) {
  const el = document.getElementById(containerId);
  el.hidden = fams.length === 0;
  if (fams.length === 0) { el.innerHTML = ''; return; }

  el.innerHTML = fams.map((f) => {
    const c = calcFam(f);
    const ready = !c.empty && !c.noLic;
    return `
      <div class="fam-summary-card">
        <div class="fam-summary-body">
          <div class="fam-summary-top">
            <span class="fam-summary-name" style="font-family:${FAMS[f].ff}">SFT ${f}</span>
            <span class="${ready ? 'fam-status-ready' : 'fam-status-warn'}">${ready ? 'Ready' : 'Not finished'}</span>
          </div>
          <span class="fam-summary-meta">${c.empty ? 'Nothing selected yet' : textOf(c.o)}</span>
          <span class="fam-summary-meta" style="${c.noLic ? 'color:#B42318' : ''}">
            ${c.noLic ? 'No license yet' : 'License: ' + c.lics.map((l) => `${l.name} ${l.tierLabel}${l.termSfx}`).join('; ')}
          </span>
        </div>
        <span class="fam-summary-price">${c.empty ? '' : fmt(c.total)}</span>
        <button type="button" class="btn-outline" style="height:34px;padding:0 14px" data-edit-fam="${f}">Edit</button>
        <button type="button" class="icon-x" data-rm-fam="${f}" aria-label="Remove">×</button>
      </div>
    `;
  }).join('');

  el.querySelectorAll('[data-edit-fam]').forEach((b) => {
    b.addEventListener('click', () => { switchFam(b.dataset.editFam); renderAll(); });
  });
  el.querySelectorAll('[data-rm-fam]').forEach((b) => {
    b.addEventListener('click', () => { removeFam(b.dataset.rmFam); renderAll(); });
  });
}

/* ==========================================================================
   CHECKOUT RENDER (2 STEPS)
   ========================================================================== */
function getCheckoutErrors() {
  const calcs = getAllCalcs();
  const needApp = !state.upgrade && calcs.some((c) => c.lics.some((l) => l.id === 'app'));
  const needLogo = !state.upgrade && calcs.some((c) => c.lics.some((l) => l.id === 'logo'));
  const errs = [];
  if (!/.+@.+\..+/.test(state.email)) errs.push('email');
  if (!state.licensee.trim()) errs.push('license owner');
  if (needApp && !state.appName.trim()) errs.push('app name');
  if (needLogo && !state.logoName.trim()) errs.push('logo name');
  if (!state.consent) errs.push('Licensing Policy');
  if (!state.terms) errs.push('Terms & Conditions');
  return errs;
}

function renderCheckout() {
  const calcs = getAllCalcs();
  const up = state.upgrade;
  const needWeb = !up && calcs.some((c) => c.lics.some((l) => l.id === 'web'));
  const needApp = !up && calcs.some((c) => c.lics.some((l) => l.id === 'app'));
  const needLogo = !up && calcs.some((c) => c.lics.some((l) => l.id === 'logo'));

  document.getElementById('licenseDetailsBox').hidden = !(needWeb || needApp || needLogo);
  document.getElementById('detailWebField').hidden = !needWeb;
  document.getElementById('detailAppField').hidden = !needApp;
  document.getElementById('detailLogoField').hidden = !needLogo;

  document.getElementById('payFailedBanner').hidden = !state.payError;

  const errs = state.tried ? getCheckoutErrors() : [];
  const hasErr = (k) => errs.includes(k);
  const banner = document.getElementById('checkoutErrorBanner');
  banner.hidden = errs.length === 0;
  if (errs.length > 0) {
    document.getElementById('checkoutErrorTitle').textContent =
      errs.length === 1 ? 'One thing is missing' : `${errs.length} things are missing`;
    document.getElementById('checkoutErrorList').textContent = `Fill in: ${errs.join(', ')}.`;
  }

  document.getElementById('emailInput').classList.toggle('is-error', hasErr('email'));
  document.getElementById('emailError').hidden = !hasErr('email');
  document.getElementById('ownerNameInput').classList.toggle('is-error', hasErr('license owner'));
  document.getElementById('ownerError').hidden = !hasErr('license owner');
  document.getElementById('ownerHelper').hidden = hasErr('license owner');
  document.getElementById('detailAppInput').classList.toggle('is-error', hasErr('app name'));
  document.getElementById('appError').hidden = !hasErr('app name');
  document.getElementById('detailLogoInput').classList.toggle('is-error', hasErr('logo name'));
  document.getElementById('logoError').hidden = !hasErr('logo name');
  document.getElementById('licensingRow').classList.toggle('is-error', hasErr('Licensing Policy'));
  document.getElementById('termsRow').classList.toggle('is-error', hasErr('Terms & Conditions'));

  // Order Summary
  const itemsEl = document.getElementById('checkoutOrderItems');
  const footerEl = document.getElementById('orderFooter');

  if (up) {
    footerEl.hidden = false;
    itemsEl.innerHTML = `
      <div class="order-item-block">
        <div class="order-item-top">
          <span class="order-item-fam">SFT ${state.curFam}</span>
        </div>
        <div class="order-sub-row">
          <div>
            <div class="order-sub-title">${up.title}</div>
            <div class="order-sub-meta">Upgrade to order #SFT-${10482 + state.orders}</div>
          </div>
        </div>
        <div class="order-lic-box"><strong>You pay the difference</strong></div>
        <div class="order-subtotal-row"><span>Subtotal</span><span>${fmt(up.amount)}</span></div>
      </div>
    `;
  } else if (calcs.length === 0) {
    footerEl.hidden = true;
    itemsEl.innerHTML = `
      <div class="order-empty">
        <strong>Your order is empty</strong>
        <p>Pick a typeface to start.</p>
        <button type="button" class="btn-solid" id="emptyGoBuyBtn">Browse typefaces</button>
      </div>
    `;
    document.getElementById('emptyGoBuyBtn').addEventListener('click', () => goScreen('buy'));
  } else {
    footerEl.hidden = false;
    itemsEl.innerHTML = calcs.map((g) => `
      <div class="order-item-block">
        <div class="order-item-top">
          <span class="order-item-fam">SFT ${g.f}</span>
          <button type="button" class="order-item-edit" data-co-edit="${g.f}">Edit</button>
        </div>
        ${g.items.map((it) => `
          <div class="order-sub-row">
            <div>
              <div class="order-sub-title">${it.t}</div>
              <div class="order-sub-meta">${it.sub}</div>
            </div>
            <button type="button" class="icon-x" data-co-rm="${g.f}|${it.rmKey}" aria-label="Remove ${it.t}">×</button>
          </div>
        `).join('')}
        <div class="order-lic-box">
          ${g.noLic
            ? `<span class="field-error">No license yet. Use Edit to add one.</span>`
            : g.lics.map((l) => `<div><strong>${l.name}</strong> ${l.tierLabel}${l.termSfx}</div>`).join('')}
        </div>
        <div class="order-subtotal-row">
          <span>Subtotal</span>
          <span>${fmt(g.total)}</span>
        </div>
      </div>
    `).join('');

    itemsEl.querySelectorAll('[data-co-edit]').forEach((b) => {
      b.addEventListener('click', () => { switchFam(b.dataset.coEdit); goScreen('buy'); });
    });
    itemsEl.querySelectorAll('[data-co-rm]').forEach((b) => {
      b.addEventListener('click', () => {
        const [fam, key] = b.dataset.coRm.split('|');
        setFamState(fam, (prev) => {
          if (key === 'complete') return { complete: false, sel: [] };
          if (key.startsWith('pkg:')) {
            const pkg = key.slice(4);
            const part = pkg === 'Upright + Italic' ? 'italic' : 'oblique';
            const rm = idsOf(part).concat(idsOf('upright'));
            return { sel: prev.sel.filter((x) => !rm.includes(x)) };
          }
          const id = key.slice(key.indexOf(':') + 1);
          return { sel: prev.sel.filter((x) => x !== id) };
        });
        renderAll();
      });
    });
  }

  // Promo, VAT & Totals
  const baseTotal = up ? up.amount : calcs.reduce((a, c) => a + c.total, 0);
  const listAll = up ? up.amount : calcs.reduce((a, c) => a + c.listTotal, 0);
  const promoOn = !!state.promoApplied;
  const promoAmt = promoOn ? Math.round(baseTotal * 0.1) : 0;
  const afterPromo = baseTotal - promoAmt;
  const vatAmt = Math.round(afterPromo * 0.19);
  const grand = afterPromo + vatAmt;

  document.getElementById('promoRow').hidden = promoOn;
  document.getElementById('promoAppliedRow').hidden = !promoOn;
  document.getElementById('promoInput').classList.toggle('is-error', state.promoError);
  document.getElementById('promoError').hidden = !state.promoError;
  if (promoOn) document.getElementById('promoPillText').textContent = state.promoApplied;

  document.getElementById('savingsLine').hidden = up || listAll <= baseTotal;
  document.getElementById('checkoutSavings').textContent = `−${fmt(listAll - baseTotal)}`;
  document.getElementById('promoLine').hidden = !promoOn;
  document.getElementById('checkoutPromoAmt').textContent = `−${fmt(promoAmt)}`;
  document.getElementById('vatLine').hidden = afterPromo <= 0;
  document.getElementById('checkoutVat').textContent = fmt(vatAmt);
  document.getElementById('checkoutTotal').textContent = fmt(grand);
}

function renderStripeAndDone(curCalc, allCalcs) {
  const up = state.upgrade;
  const baseTotal = up ? up.amount : allCalcs.reduce((a, c) => a + c.total, 0);
  const promoAmt = state.promoApplied ? Math.round(baseTotal * 0.1) : 0;
  const afterPromo = baseTotal - promoAmt;
  const vatAmt = Math.round(afterPromo * 0.19);
  const grand = afterPromo + vatAmt;

  document.getElementById('stripeAmount').textContent = fmt(grand);
  document.getElementById('stripeOkBtn').textContent = `Pay ${fmt(grand)}`;

  // Done screen
  document.getElementById('doneOrderNo').textContent = `Order #SFT-${10482 + state.orders}`;
  document.getElementById('doneSub').textContent = `We sent the fonts, the license and the receipt to ${state.email || 'your email'}.`;

  document.getElementById('doneFiles').innerHTML = allCalcs.map((c) => {
    const countStr = c.o.ci
      ? '32 styles + 2 variable, ZIP'
      : `${c.o.statics.length + c.o.varSel.length} ${(c.o.statics.length + c.o.varSel.length) === 1 ? 'style' : 'styles'}, ZIP`;
    return `
      <div class="done-file-row">
        <div><strong>SFT ${c.f}</strong><span>${countStr}</span></div>
        <button type="button" class="btn-neon" style="height:36px;padding:0 18px">Download</button>
      </div>
    `;
  }).join('');

  // Post-purchase Upgrade offers
  const offers = [];
  if (!curCalc.o.ci && curCalc.o.units.length > 0) {
    const diff = curCalc.priceOf(290) - curCalc.total;
    if (diff > 0) {
      offers.push({
        title: `Get the Complete Family of ${state.curFam}`,
        sub: 'All 24 styles and both variable fonts. What you paid counts toward it.',
        amount: diff,
        next: { complete: true, sel: [] },
      });
    }
  }
  if (curCalc.o.units.length > 0 && state.lic.web === 0) {
    const addWeb = curCalc.o.units.reduce((a, b) => a + Math.round(b * TIERS.web[1][1]), 0);
    offers.push({
      title: `Add a Web license for ${state.curFam}`,
      sub: 'For websites and web ads, up to 25k pageviews a month.',
      amount: addWeb,
      next: { lic: { ...state.lic, web: 1 } },
    });
  }

  const offersWrap = document.getElementById('doneOffersWrap');
  offersWrap.hidden = offers.length === 0;
  document.getElementById('doneOffersList').innerHTML = offers.slice(0, 2).map((o, i) => `
    <div class="done-offer-row">
      <div><strong>${o.title}</strong><span>${o.sub}</span></div>
      <div style="display:flex;align-items:center;gap:12px">
        <strong>+${fmt(o.amount)}</strong>
        <button type="button" class="btn-solid" style="height:36px;padding:0 16px" data-offer-idx="${i}">Upgrade</button>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('[data-offer-idx]').forEach((b) => {
    b.addEventListener('click', () => {
      const o = offers[Number(b.dataset.offerIdx)];
      state.upgrade = { title: o.title, amount: o.amount, next: o.next };
      goScreen('checkout');
    });
  });
}

document.addEventListener('DOMContentLoaded', init);
