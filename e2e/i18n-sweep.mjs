// Every screen of the app in fr, en and pt at 320, 360 and 390 px (dark), plus 390 px in the light theme:
// no horizontal scroll, no control hidden by the pinned bar (also at 375x667), no clipped or spilling text, no word cut in two, no button over two lines (none at all in a row of actions at 375 px), no score points
// on a second line, no toast over the header controls, no raw key or
// unresolved parameter, no French left in en and pt, no Brazilian wording in pt. Then the language setting.
// Local screens on the native build (with a fake Android store), online play and the demo shop on the web build.
// Run after `vite build` of both (NET=peer and NET=native). Report: e2e/shots/i18n-sweep/report.json.
// `SWEEP=pt:coup` runs only the jobs whose name contains that text.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');

const SHOTS = new URL('./shots/i18n-sweep/', import.meta.url).pathname;
rmSync(SHOTS, { recursive: true, force: true });
for (const l of ['fr', 'en', 'pt']) mkdirSync(SHOTS + l, { recursive: true });

const NATIVE = 'http://localhost:4191/';
const WEB = 'http://localhost:4192/';
const serve = (port, NET) => {
  const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'], { stdio: 'pipe', env: { ...process.env, NET } });
  p.ready = new Promise((res, rej) => {
    p.stdout.on('data', (d) => { if (String(d).includes(String(port))) res(); });
    p.on('exit', (c) => rej(new Error(`preview ${NET} exited ${c}`)));
    setTimeout(() => rej(new Error('preview timeout')), 20000);
  });
  return p;
};
const servers = [serve(4191, 'native'), serve(4192, 'peer')];

const LOCALES = { fr: 'fr-FR', en: 'en-US', pt: 'pt-PT' };
const GAMES = ['mytho', 'meche', 'ecart', 'invites', 'synchro', 'trait', 'coup'];
/** Widths and themes every checkpoint is audited at. */
const VIEWS = [[320, 640, 'dark'], [360, 740, 'dark'], [375, 667, 'dark'], [375, 812, 'dark'], [390, 844, 'dark'], [390, 844, 'light']];

/** Interface words that must not show in en or pt (game content is translated, so it is covered too). */
const FRENCH = ['accueil', 'boutique', 'joueur', 'joueurs', 'partie', 'téléphone', 'manche', 'suivant', 'suivante', 'valider', 'retour', 'débloquer', 'acheter',
  'ambiance', 'langue', 'jouer', 'règles', 'réponse', 'réponses', 'vrai', 'faux', 'gagne', 'personne', 'maintenant', 'écran', 'avec', 'pour', 'les', 'une', 'toi', 'votre',
  'à toi', 'à vous', 'annuler', 'fermer', 'rappel', 'soirée', 'voir', 'choisis', 'quitter', 'abandonner', 'reprendre', 'gratuit', 'prix', 'jeu', 'jeux', 'mot', 'dessin', 'faussaire'];
/** Brazilian wording (see docs/i18n.md). */
const BRAZIL = ['tela', 'celular', 'time', 'times', 'usuário', 'usuários', 'compartilhar', 'compartilhe', 'clicar', 'clique', 'salvar', 'baixar', 'aperte', 'apertar', 'arquivo',
  'você', 'rodada', 'cadastro', 'equipe', 'registro', 'contato', 'ônibus', 'banheiro', '(?<!toda )a gente']; // « toda a gente » is European
/** Proper names and other text that is the same in every language. */
const ALLOWED = /Complices\+?|by TheLeXaa|Français/g;

const anomalies = new Map();
const errors = [];
const checked = {};
let browser;

function report(lang, type, sel, text, where, view) {
  const key = [lang, type, sel, text].join('|');
  const a = anomalies.get(key) ?? { lang, type, sel, text, where: new Set(), views: new Set() };
  a.where.add(where);
  if (view) a.views.add(view);
  anomalies.set(key, a);
}

/**
 * Runs in the page. Every control can be brought clear of the pinned bar; on the guess of the Grand Écart,
 * the question and the stepper are above it without scrolling (the bar would confirm a value never seen).
 */
function covered() {
  const out = [];
  if (document.querySelector('.sheet')) return out;
  const bars = [...document.querySelectorAll('.sticky-cta')].filter((b) => b.checkVisibility());
  if (!bars.length) return out;
  const add = (type, el) => out.push({ type, sel: el.tagName.toLowerCase() + '.' + [...el.classList].join('.'), text: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 80) });
  const at = window.scrollY;
  window.scrollTo(0, 0);
  for (const el of document.querySelectorAll('.ecart-guess h2, .ecart-guess .ecart-stepper button')) {
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > Math.min(innerHeight, ...bars.map((b) => b.getBoundingClientRect().top))) add('not-in-first-view', el);
  }
  for (const el of document.querySelectorAll('main button, main input, main textarea, main a, main summary')) {
    if (!el.checkVisibility({ visibilityProperty: true }) || el.closest('.sticky-cta, .sr')) continue;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    for (const y of [r.top + 4, r.top + r.height / 2, r.bottom - 4]) {
      const hit = document.elementFromPoint(r.left + r.width / 2, y);
      if (hit?.closest('.sticky-cta')) { add('under-pinned-bar', el); break; }
    }
  }
  window.scrollTo(0, at);
  return out;
}

/** Runs in the page. */
function detect({ lang, french, brazil, allowed }) {
  const out = [];
  const vw = document.documentElement.clientWidth;
  const sel = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const add = (type, el, text) => out.push({ type, sel: sel(el), text: String(text).replace(/\s+/g, ' ').trim().slice(0, 120) });
  if (document.documentElement.scrollWidth > vw) add('hscroll', document.documentElement, `scrollWidth ${document.documentElement.scrollWidth} > ${vw}`);
  const hidden = (el) => el.closest('.sr, .mc-sr, script, style, svg') || !el.checkVisibility({ visibilityProperty: true });
  const scrollsX = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX) && !n.matches('.sheet, .mc-card, .log, textarea')) return true; return false; };
  const words = [];
  const texts = [];
  const range = document.createRange();
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    const s = n.textContent.trim();
    if (!s || el.closest('script, style, svg, textarea')) continue;
    // Spoken text (.sr) is checked for its words, not for its box.
    if (el.checkVisibility() && !el.closest('[lang="fr"]')) texts.push([el, s]);
    if (hidden(el)) continue;
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5);
    for (const r of rects) {
      if ((r.left < -1 || r.right > vw + 1) && !scrollsX(el)) add('offscreen', el, s);
      // Clipped by an ancestor that hides its overflow.
      for (let a = el; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        const b = a.getBoundingClientRect();
        // (A line box is taller than its glyphs: a few px above or below are not a cut.)
        if ((/hidden|clip/.test(cs.overflowX) && (r.left < b.left - 1 || r.right > b.right + 1)) || (/hidden|clip/.test(cs.overflowY) && (r.top < b.top - 4 || r.bottom > b.bottom + 4))) { add('clipped', el, s); break; }
        if (/auto|scroll/.test(cs.overflowY)) break;
      }
      const box = el.closest('button, .paper, .chip, .pill, .ticket, .sheet, .toast, .drawer-banner, .offer');
      if (box) {
        const b = box.getBoundingClientRect();
        if (r.left < b.left - 1 || r.right > b.right + 1) add('spill', el, s);
      }
    }
    for (const m of n.textContent.matchAll(/[^\s\-/]+/g)) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      const tops = [...range.getClientRects()].filter((r) => r.width > 0.5).map((r) => r.top);
      if (tops.length > 1 && Math.max(...tops) - Math.min(...tops) > 4) words.push([el, m[0]]);
    }
  }
  for (const [el, w] of words) add('wordcut', el, w);
  for (const el of document.body.querySelectorAll('*')) {
    if (hidden(el) || el.matches('textarea, input, select')) continue;
    const cs = getComputedStyle(el);
    const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
    if (own && (cs.overflowX !== 'visible' || cs.textOverflow !== 'clip') && el.scrollWidth > el.clientWidth + 1) add('cut-x', el, el.textContent);
    if (own && /hidden|clip/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && !el.matches('.btn.arming')) add('cut-y', el, el.textContent);
    if (el.matches('button.btn, button.ghost, button.link, button.back, [role=radio]:not(.option), .homefoot .btn')) {
      const tops = [];
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent.trim() || n.parentElement.closest('.sr')) continue;
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 0.5 && !tops.some((t) => Math.abs(t - (r.top + r.height / 2)) < r.height * 0.6)) tops.push(r.top + r.height / 2);
      }
      if (tops.length > 2) add('button-3-lines', el, el.textContent);
      if (tops.length > 1 && vw === 375 && el.matches('.row.sticky-cta > button')) add('button-2-lines', el, el.textContent);
    }
  }
  // The points stay on the line of their name.
  for (const row of document.querySelectorAll('.score-row')) {
    const [chip, pts] = [row.querySelector('.chip'), row.querySelector('.pts')].map((e) => e.getBoundingClientRect());
    if (pts.top >= chip.bottom) add('points-wrapped', row, row.textContent);
  }
  // A toast leaves the header usable: back button, title, language pill.
  const toast = document.querySelector('.toast');
  if (toast) {
    const t = toast.getBoundingClientRect();
    for (const el of document.querySelectorAll('.topbar button, .topbar .title, .langpill')) {
      const r = el.getBoundingClientRect();
      if (r.width && t.left < r.right && t.right > r.left && t.top < r.bottom && t.bottom > r.top) add('toast-over-header', el, el.textContent);
    }
  }
  // Placeholders and selected options do not show in any scrollWidth.
  const measure = document.createElement('div');
  document.body.append(measure);
  for (const el of document.querySelectorAll('input[placeholder], textarea[placeholder], select')) {
    if (!el.checkVisibility()) continue;
    const cs = getComputedStyle(el);
    const inner = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const text = el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent ?? '' : el.placeholder;
    measure.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;font:${cs.font};letter-spacing:${cs.letterSpacing};`
      + (el.tagName === 'TEXTAREA' ? `width:${inner}px;white-space:pre-wrap` : 'white-space:nowrap;width:max-content');
    measure.textContent = text;
    const tooLong = el.tagName === 'TEXTAREA' ? measure.offsetHeight > el.clientHeight - parseFloat(cs.paddingTop) + 1 : measure.offsetWidth > inner + 1;
    if (tooLong) add('placeholder-cut', el, text);
  }
  measure.remove();
  for (const el of document.querySelectorAll('[aria-label], [placeholder], [title], img[alt]')) {
    if (el.closest('[lang="fr"]') || !el.checkVisibility()) continue;
    for (const a of ['aria-label', 'placeholder', 'title', 'alt']) if (el.getAttribute(a)) texts.push([el, el.getAttribute(a)]);
  }
  const find = (list, s) => list.filter((w) => new RegExp(`(?<![\\p{L}\\p{N}])${w}(?![\\p{L}\\p{N}])`, 'iu').test(s));
  for (const [el, raw] of texts) {
    // {nom}, {name}, {nome}: the documented token a player types in a custom question, shown in their language.
    const s = raw.replace(/\{(nom|name|nome)\}/g, '');
    if (/\{\w*\}|(?<!\p{L})(undefined|NaN|null)(?!\p{L})|\[object|(?<!\p{L})(common|home|shop|mytho|meche|ecart|invites|synchro|trait|coup|demo)\.[a-z]\w+/u.test(s)) add('raw', el, raw);
    const clean = s.replace(new RegExp(allowed, 'g'), '');
    // Content dealt before a language switch stays in its language and says so (`lang`): its words are not judged here.
    const own = el.closest('[lang]')?.lang.startsWith(lang) ?? true;
    if (own && lang !== 'fr' && !el.closest('.langs')) for (const w of find(french, clean)) add('french', el, `${w} : ${raw}`);
    if (own && lang === 'pt') for (const w of find(brazil, clean)) add('brazil', el, `${w} : ${raw}`);
    if (/This screen crashed|Este ecrã foi abaixo|écran a planté/.test(s)) add('crash', el, raw);
  }
  return out;
}

/**
 * Runs in the page: measures only once it stands still. Fonts are asked for (a face not used yet is not
 * awaited by `ready`), transitions and entrance animations are over, and the layout has been painted.
 */
async function settled() {
  await Promise.all([...document.fonts].map((f) => f.load().catch(() => {})));
  await document.fonts.ready;
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const ending = document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity && a.playState === 'running');
  await Promise.race([Promise.allSettled(ending.map((a) => a.finished)), new Promise((done) => setTimeout(done, 1500))]);
}

let shotNo = 0;
const shotDone = new Set();
/** Audits the current screen at every width and theme; one 360 px capture per name and language. */
async function audit(page, lang, where) {
  checked[lang] = (checked[lang] ?? 0) + 1;
  for (const [width, height, scheme] of VIEWS) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.evaluate(settled);
    const found = [...await page.evaluate(detect, { lang, french: FRENCH, brazil: BRAZIL, allowed: ALLOWED.source }), ...await page.evaluate(covered)];
    for (const f of found) report(lang, f.type, f.sel, f.text, where, `${width}-${scheme}`);
    const name = where.replace(/[^a-z0-9]+/gi, '-');
    if (width === 360 && !shotDone.has(lang + name)) {
      shotDone.add(lang + name);
      await page.screenshot({ path: `${SHOTS}${lang}/${name}-${String(++shotNo).padStart(3, '0')}.png`, fullPage: true });
    }
  }
}

/** Just enough of the Android bridge for prices, purchases and the reminder. */
function fakeAndroid() {
  const header = (name, methods, callbacks = []) => ({ name, methods: [...methods.map((m) => ({ name: m, rtype: 'promise' })), ...callbacks.map((m) => ({ name: m, rtype: 'callback' }))] });
  window.androidBridge = { postMessage() {} };
  window.Capacitor = {
    PluginHeaders: [
      header('App', ['exitApp', 'removeListener'], ['addListener']), header('Haptics', ['impact', 'notification', 'vibrate']), header('SplashScreen', ['hide']),
      header('StatusBar', ['setBackgroundColor']), header('SystemBars', ['setStyle']), header('Browser', ['open']), header('InAppReview', ['requestReview']),
      header('LocalNotifications', ['requestPermissions', 'cancel', 'schedule']),
      header('NativePurchases', ['getProducts', 'purchaseProduct', 'getPurchases', 'getUnfinishedTransactions', 'restorePurchases', 'consumePurchase', 'acknowledgePurchase', 'manageSubscriptions'], ['addListener']),
    ],
    nativePromise: async (plugin, method, options) => {
      if (method === 'requestPermissions') return { display: window.denyNotifications ? 'denied' : 'granted' };
      // Long prices, as some currencies give them.
      if (method === 'getProducts') {
        return { products: options.productType === 'subs'
          ? [{ identifier: 'annual', planIdentifier: 'complices.plus.annual', priceString: 'CHF 15.00', offerToken: 'free', introductoryPrice: { price: 0 } }]
          : options.productIdentifiers.map((identifier) => ({ identifier, priceString: identifier === 'complices.lifetime' ? 'CHF 20.00' : 'CHF 3.00' })) };
      }
      if (method === 'getPurchases') return { purchases: window.subscribed ? [{ transactionId: 's', purchaseToken: 's', productIdentifier: 'complices.plus.annual', purchaseState: '1', isAcknowledged: true }] : [] };
      if (method === 'manageSubscriptions') throw new Error('no');
      if (method === 'purchaseProduct') return { transactionId: 'tok', purchaseToken: 'tok', productIdentifier: options.productIdentifier, purchaseState: '1', isAcknowledged: false, purchaseDate: new Date().toISOString() };
      return {};
    },
    nativeCallback: () => Promise.resolve('1'),
  };
}

/** Long first names (14 characters at most in the app). */
const PLAYERS = [['Marie-Baptiste', '#ff8a5b'], ['Maximiliano', '#5ec8ff'], ['Maya', '#c6f168'], ['Hugo', '#ffd23a']].map(([name, color], i) => ({ id: 'p' + i, name, color }));
const seed = (extra = {}) => ({ v: 1, rev: 1, players: PLAYERS, stats: { opens: 5 }, ...extra });

async function open(lang, { url = NATIVE, state, bridge, flags, locale = LOCALES[lang] } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: 'dark', reducedMotion: 'reduce', locale });
  if (bridge) await ctx.addInitScript(fakeAndroid);
  if (flags) await ctx.addInitScript((f) => Object.assign(window, f), flags);
  if (state) await ctx.addInitScript((s) => { if (!localStorage.getItem('complices.v1')) localStorage.setItem('complices.v1', s); }, JSON.stringify(state));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${lang}] pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(`[${lang}] console: ${m.text()}`); });
  await page.goto(url);
  await page.locator('#app > *').first().waitFor();
  return { ctx, page };
}

const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const pause = (page, ms = 500) => page.waitForTimeout(ms); // human pace: taps closer than 450 ms are ignored
const closeSheet = async (page) => { await page.keyboard.press('Escape'); await page.getByRole('dialog').waitFor({ state: 'detached' }); };
const home = async (page) => { await page.locator('.topbar button.back').click(); await page.locator('.gamecard.g-mytho').waitFor(); };

/** Home, players, shop without a store. */
async function menus(lang) {
  const { ctx, page } = await open(lang);
  await audit(page, lang, 'home empty');
  await page.locator('.langpill').click();
  await page.getByRole('dialog').waitFor();
  await audit(page, lang, 'language sheet');
  await closeSheet(page);
  await page.locator('.gamecard.g-mytho').click();
  await audit(page, lang, 'players empty');
  await page.locator('button.ghost').last().click(); // sample names
  await page.locator('.chip').nth(3).waitFor();
  await audit(page, lang, 'players filled');
  const input = page.locator('form input.field');
  await input.fill((await page.locator('.chip').first().innerText()).trim());
  await input.press('Enter');
  await audit(page, lang, 'players name taken');
  for (let i = 0; i < 8; i++) { await input.fill('Anne-Sophie-' + i); await input.press('Enter'); }
  await audit(page, lang, 'players full');
  await home(page);
  await audit(page, lang, 'home twelve players');
  await page.locator('.homefoot button').click();
  await page.locator('.pack').first().waitFor();
  await pause(page);
  await audit(page, lang, 'shop store unreachable');
  await page.locator('button.ghost:not([disabled])').last().click(); // restore
  await page.getByRole('alert').first().waitFor();
  await audit(page, lang, 'shop restore failed');
  await ctx.close();
}

/** Shop, paywalls and reminder with a store. */
async function store(lang) {
  const YEAR = Date.now() + 365 * 24 * 3600 * 1000;
  for (const [name, ent, flags] of [['none', { packs: [] }], ['subscribed', { packs: [], subUntil: YEAR }, { subscribed: true }],
    ['lifetime and subscribed', { packs: [], lifetime: true, subUntil: YEAR }, { subscribed: true }], ['pass', { packs: ['fetes'], passUntil: Date.now() + 20 * 3600000 }]]) {
    const { ctx, page } = await open(lang, { state: seed({ screen: 'shop', ent }), bridge: true, flags });
    await page.locator('.topbar').waitFor();
    await pause(page, 800);
    await audit(page, lang, 'shop ' + name);
    const manage = page.locator('.paper button.link:not([disabled])');
    if (name === 'none' && await manage.count()) {
      await manage.first().click();
      await pause(page);
      await audit(page, lang, 'shop manage failed');
      await page.locator('.pack .btn:not([disabled])').last().click();
      await page.locator('.toast').waitFor();
      await audit(page, lang, 'shop purchase toast');
    }
    await ctx.close();
  }
  for (const [game, pack] of [['mytho', 'dossiers'], ['mytho', 'fetes'], ['coup', 'culottees']]) {
    const { ctx, page } = await open(lang, { state: seed(), bridge: true });
    await page.locator(`.gamecard.g-${game}`).click();
    if (game === 'mytho') await page.locator('.row.between > button.ghost').nth(pack === 'dossiers' ? 0 : 1).click();
    else await page.locator('.options .option').last().click();
    await page.getByRole('dialog').waitFor();
    await pause(page, 800);
    await audit(page, lang, 'paywall ' + pack);
    await closeSheet(page);
    await ctx.close();
  }
  for (const denied of [false, true]) {
    const { ctx, page } = await open(lang, { state: seed(), bridge: true, flags: { denyNotifications: denied } });
    await page.locator('button.remind').click();
    await page.getByRole('dialog').waitFor();
    await audit(page, lang, 'reminder sheet');
    await page.locator('.sheet .btn.block').click();
    await pause(page);
    await audit(page, lang, denied ? 'reminder blocked' : 'reminder planned');
    await ctx.close();
  }
}

/** Screen kinds, most specific first: what the player is asked to do. */
const KINDS = ['.ticket', '.mc-boom', '.mc-play', '[data-testid=hold]', '.drawer-banner', '#q0', '.dash-grid', '#answer', '.duo', '.options .option', '.reveal-card', '.scores', '.ecart-stepper', '.vs', '.count', '.sticky-cta'];

/** Plays whatever the screen asks until `done` shows up, auditing every screen; tries the pause sheet once. */
async function play(page, lang, game, done) {
  let paused = false;
  let last = '';
  for (let i = 0; i < 250; i++) {
    await pause(page);
    const [kind, sign] = await page.evaluate(([d, kinds]) => [
      document.querySelector(d) ? 'end' : kinds.find((c) => document.querySelector(c)) ?? 'other',
      [...document.querySelectorAll('main button, main h1, main h2, main h3, [role=status], .toast, [role=alert]')].map((e) => e.textContent).join('|'),
    ], [done, KINDS]);
    const name = `${game} ${kind.replace(/[^a-z0-9]+/gi, ' ').trim()}`;
    // The count-down and the burning fuse move on their own: audited once.
    if (sign !== last && !(/count|mc-play/.test(kind) && shotDone.has(lang + name.replace(/[^a-z0-9]+/gi, '-')))) await audit(page, lang, name);
    last = sign;
    if (kind === 'end') return;
    const back = page.locator('main .topbar button.back');
    // On a setup screen the back button goes home; during a game it asks « pause? ».
    if (!paused && await back.count() && !['Accueil', 'Home', 'Início'].includes((await back.innerText()).trim())) {
      paused = true;
      await back.click();
      if (await page.getByRole('dialog').count()) {
        await audit(page, lang, game + ' pause sheet');
        await page.locator('.sheet .btn.block').first().click();
        await page.locator(`.gamecard.g-${game} .resume`).waitFor();
        await audit(page, lang, game + ' home resume');
        await page.locator(`.gamecard.g-${game}`).click();
        await audit(page, lang, game + ' resumed');
      }
      continue;
    }
    if (kind === '.ticket') await page.locator('.ticket button.btn').click();
    else if (kind === '.mc-boom') await page.locator('.mc-boom button').click();
    else if (kind === '.mc-play' || kind === '.count') continue;
    else if (kind === '[data-testid=hold]') {
      await page.getByTestId('hold').focus();
      await page.keyboard.down(' ');
      await audit(page, lang, game + ' secret shown');
      await page.keyboard.up(' ');
      // The key press is lost now and then (focus moved meanwhile): hold again until the screen counts it as seen.
      for (let k = 0; k < 3 && await page.locator('button.sticky-cta').isDisabled(); k++) await page.getByTestId('hold').press(' ');
      await page.locator('button.sticky-cta').click();
    } else if (kind === '.drawer-banner') {
      const confirm = page.locator('.row .btn.nowrap');
      if (!(await confirm.count())) {
        const board = page.getByTestId('board');
        await board.scrollIntoViewIfNeeded();
        const b = await board.boundingBox();
        await page.mouse.move(b.x + 30, b.y + 30);
        await page.mouse.down();
        await page.mouse.move(b.x + b.width - 30, b.y + b.height - 30, { steps: 8 });
        await page.mouse.up();
        await audit(page, lang, game + ' stroke to confirm');
      }
      await confirm.click();
    } else if (kind === '#q0') {
      for (const input of await page.locator('input[id^=q]').all()) await input.fill('zz ' + i);
      await page.locator('button.sticky-cta').click();
    } else if (kind === '#answer') {
      await page.locator('#answer').fill('zz ' + i);
      await page.locator('button.sticky-cta').click();
    } else if (kind === '.duo') {
      await page.locator('.duo input').nth(0).fill('zz');
      await page.locator('.duo input').nth(1).fill('yy');
      await page.locator('button.btn.mint').click();
    } else {
      const accuse = page.locator('.choice-grid .option');
      if (await accuse.count()) { await accuse.first().click(); continue; }
      const option = page.locator('.options .option:not([disabled])');
      if (await option.count()) await option.first().click();
      const cta = page.locator('button.sticky-cta, .sticky-cta button');
      const any = page.locator('main .btn:not([disabled])');
      if (await cta.count()) await cta.first().click();
      else if (await any.count()) await any.first().click();
    }
  }
  throw new Error(`${lang} ${game}: never reached ${done}`);
}

const DONE = { mytho: '.sharecard', meche: '.stack.sticky-cta .btn.pink', ecart: '.podium', invites: '.podium', synchro: '.meter', trait: '.sharecard' };

async function playGame(lang, g) {
  // Everything owned: the setup screens show their longest form (all packs, custom entries).
  {
    const { ctx, page } = await open(lang, { state: seed({ ent: { packs: [], lifetime: true } }) });
    await page.locator(`.gamecard.g-${g}`).click();
    await page.locator('.topbar').waitFor();
    for (const name of await page.locator('main button[aria-pressed=false]').all()) if (await name.isVisible()) await name.click().catch(() => {});
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await audit(page, lang, g + ' setup all options');
    await ctx.close();
  }
  const { ctx, page } = await open(lang, { url: NATIVE + '?fastfuse', state: seed() });
  await page.locator(`.gamecard.g-${g}`).click();
  await page.locator('.topbar').waitFor();
  await audit(page, lang, g + ' setup');
  if (g === 'mytho') await page.getByRole('button', { name: '5', exact: true }).click();
  if (g === 'coup') await coup(page, lang);
  else {
    if (g === 'ecart') {
      await play(page, lang, g, '.paper[role=status] .bigword'); // first verdict
      await play(page, lang, g, DONE[g]);
    } else await play(page, lang, g, DONE[g]);
    if (g === 'mytho') {
      await page.locator('.sharecard summary').click();
      await audit(page, lang, 'mytho share names');
    }
    if (g === 'synchro') {
      await page.locator('main .btn:not([disabled])').first().click();
      await audit(page, lang, 'synchro table');
    }
  }
  await ctx.close();
}

/** The dashboard of Coup Monté has its own screens: missions, trapped, accusation, flash events, end. */
async function coup(page, lang) {
  await play(page, lang, 'coup', '.dash-grid');
  const dash = (n) => page.locator('.dash-grid button').nth(n);
  const first = () => page.locator('.choice-grid .option').first();
  const back = () => page.locator('.topbar button.back').click();
  await dash(0).click(); await audit(page, lang, 'coup who mission');
  await first().click(); await audit(page, lang, 'coup mission pass');
  await pause(page, 800);
  await page.locator('.ticket button.btn').click();
  await page.getByTestId('hold').focus(); await page.keyboard.down(' ');
  await audit(page, lang, 'coup mission shown');
  await page.keyboard.up(' ');
  await page.locator('button.sticky-cta').click();
  await dash(1).click(); await audit(page, lang, 'coup who trapped');
  await first().click(); await audit(page, lang, 'coup confirm trapped');
  await page.locator('button.sticky-cta').click();
  await page.locator('.toast').waitFor();
  await audit(page, lang, 'coup trapped toast');
  await dash(2).click(); await audit(page, lang, 'coup who accuses');
  await first().click(); await audit(page, lang, 'coup accuse target');
  await first().click(); await audit(page, lang, 'coup accuse mission');
  await page.locator('.options .option').first().click();
  await audit(page, lang, 'coup accusation verdict');
  for (const n of [0, 1, 2]) {
    await dash(3).click();
    if (!n) await audit(page, lang, 'coup flash');
    await page.locator('.options .option').nth(n).click();
    await audit(page, lang, 'coup after flash ' + n);
  }
  await dash(0).click(); await back();
  await page.locator('button.ghost').last().click(); // end the game
  await audit(page, lang, 'coup end ask');
  await page.locator('.btn.red').click();
  await page.locator('.paper .scores').waitFor();
  await audit(page, lang, 'coup end');
}

/** Web build: demo shop and paywall, then an online game of Mytho across three tabs. */
async function web(lang) {
  {
    const { ctx, page } = await open(lang, { url: WEB, state: seed() });
    await audit(page, lang, 'web home');
    await page.locator('.homefoot button').last().click();
    await page.locator('.pack').first().waitFor();
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await audit(page, lang, 'web shop');
    await page.locator('.pack .btn').first().click();
    await page.getByRole('dialog').waitFor();
    await audit(page, lang, 'web checkout sheet');
    await page.locator('.sheet .btn.block').click();
    await page.locator('.toast').waitFor();
    await audit(page, lang, 'web purchase toast');
    await ctx.close();
  }
  {
    const { ctx, page } = await open(lang, { url: WEB, state: seed() });
    await page.locator('.gamecard.g-mytho').click();
    await audit(page, lang, 'web mytho setup');
    await page.locator('.row.between > button.ghost').first().click();
    await page.getByRole('dialog').waitFor();
    await audit(page, lang, 'web paywall');
    await ctx.close();
  }
  const { ctx, page: host } = await open(lang, { url: WEB + '?local' });
  await host.locator('.gamecard.g-mytho').click();
  await host.locator('form input.field').waitFor();
  await host.locator('button.ghost').last().click(); // demo players
  await host.locator('button.btn.block').click();
  await host.locator('button').filter({ hasText: /téléphone|phone|telemóvel/i }).first().click();
  await host.getByTestId('room-code').waitFor();
  const code = (await host.getByTestId('room-code').innerText()).trim().toLowerCase();
  await host.locator('#hostname').fill('Marie-Baptiste');
  await audit(host, lang, 'online lobby alone');
  const guests = [];
  for (const name of ['Maximiliano', 'Maya']) {
    const g = await ctx.newPage();
    g.on('pageerror', (e) => errors.push(`[${lang}] guest pageerror: ${e.message}`));
    await g.goto(`${WEB}?local#salle-${code}`);
    await g.locator('#name').fill(name);
    await audit(g, lang, 'online join');
    await g.locator('button.sticky-cta').click();
    guests.push(g);
  }
  await host.getByTestId('lobby').getByText('Maya', { exact: true }).waitFor({ timeout: 10000 });
  await guests[1].getByTestId('guest-lobby').getByText('Maximiliano').waitFor({ timeout: 10000 });
  await audit(host, lang, 'online lobby');
  await audit(guests[0], lang, 'online guest lobby');
  await host.getByRole('button', { name: '5', exact: true }).click();
  await host.locator('button.sticky-cta').click();
  const all = [host, ...guests];
  for (const [i, p] of all.entries()) {
    await p.locator('#answer').waitFor({ timeout: 10000 });
    if (i < 2) await audit(p, lang, i ? 'online guest write' : 'online host write');
    await p.locator('#answer').fill('zzz ' + i);
    await p.locator('button.sticky-cta').click();
    if (i < 2) { await pause(p, 600); await audit(p, lang, i ? 'online guest wait' : 'online host wait'); }
  }
  for (const [i, p] of all.entries()) {
    const option = p.locator('.options .option:not([disabled])').first();
    await option.waitFor({ timeout: 10000 });
    if (i < 2) await audit(p, lang, i ? 'online guest vote' : 'online host vote');
    await option.click();
    await p.locator('button.sticky-cta').click();
  }
  await host.getByTestId('reveal').waitFor({ timeout: 10000 });
  await guests[0].getByTestId('reveal').waitFor({ timeout: 10000 });
  for (let round = 0; round < 5; round++) {
    for (let card = 0; card < 10 && await host.getByTestId('reveal').count(); card++) {
      if (round === 0) { await audit(host, lang, 'online host reveal ' + card); await audit(guests[0], lang, 'online guest reveal ' + card); }
      await pause(host);
      await host.locator('button.sticky-cta').click();
      await pause(host);
    }
    await host.locator('.scores').waitFor();
    if (round === 0) { await guests[0].locator('.scores').waitFor(); await audit(host, lang, 'online host scores'); await audit(guests[0], lang, 'online guest scores'); }
    await pause(host);
    await host.locator('button.sticky-cta').click();
    if (round === 4) break;
    // Next rounds: the host closes the answers and votes early.
    // Distinct answers: identical ones are merged into a single option.
    for (const [i, p] of all.entries()) { await p.locator('#answer').waitFor({ timeout: 10000 }); await p.locator('#answer').fill(`${['banane', 'trompette', 'parapluie'][i]} ${round}`); await p.locator('button.sticky-cta').click(); }
    // The target of a gossip question does not vote.
    for (const p of all) {
      const option = p.locator('.options .option:not([disabled])').first();
      if (await option.waitFor({ timeout: 4000 }).then(() => true, () => false)) { await option.click(); await p.locator('button.sticky-cta').click(); }
    }
    await host.getByTestId('reveal').waitFor({ timeout: 10000 });
  }
  await host.locator('.podium').waitFor();
  await guests[0].locator('.podium').waitFor();
  await audit(host, lang, 'online host podium');
  await audit(guests[0], lang, 'online guest podium');
  await host.locator('.topbar button.back').click();
  await audit(host, lang, 'online close sheet');
  await ctx.close();
}

const TITLE = { fr: ['fr', 'Complices, jeux de soirée'], en: ['en', 'Complices, party games'], pt: ['pt-PT', 'Complices, jogos de grupo'] };
const NAME = { fr: 'Français', en: 'English', pt: 'Português' };

async function expectLang(page, lang, where) {
  await page.waitForFunction(([html, title]) => document.documentElement.lang === html && document.title === title, TITLE[lang], { timeout: 5000 })
    .catch(async () => { throw new Error(`${where}: expected ${lang}, got <html lang=${await page.evaluate(() => document.documentElement.lang)}> « ${await page.title()} »`); });
}

/** Setting: automatic by phone language, chosen at home, persisted, applied to a game in progress without losing it. */
async function selector() {
  for (const [locale, lang] of [['pt-PT', 'pt'], ['pt-BR', 'pt'], ['fr-CA', 'fr'], ['de-DE', 'en']]) {
    const { ctx, page } = await open(lang, { locale });
    await expectLang(page, lang, 'auto ' + locale);
    await ctx.close();
  }
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('complices.v1')));
  const pick = (page, lang) => page.getByRole('radio', { name: NAME[lang], exact: true }).click();
  for (const [from, to] of [['fr', 'en'], ['en', 'pt'], ['pt', 'fr']]) {
    for (const g of ['mytho', 'ecart', 'synchro']) {
      const where = `switch ${from} to ${to} during ${g}`;
      const { ctx, page } = await open(from, { state: seed() });
      await page.locator(`.gamecard.g-${g}`).click();
      if (g === 'mytho') await page.getByRole('button', { name: '5', exact: true }).click();
      await page.locator('.sticky-cta').click();
      await page.locator('main .topbar button.back').waitFor();
      await page.locator('main .topbar button.back').click();
      await page.locator('.sheet .btn.block').click();
      await page.locator(`.gamecard.g-${g} .resume`).waitFor();
      await pause(page, 600);
      const before = (await saved(page))[g];
      await pick(page, to);
      await expectLang(page, to, where);
      await pause(page, 600);
      const after = await saved(page);
      assert(after.lang === to, `${where}: setting not saved (${after.lang})`);
      assert(JSON.stringify(after[g]) === JSON.stringify(before), `${where}: game in progress changed`);
      await audit(page, to, `${g} home after switch`);
      await page.reload();
      await page.locator('.gamecard.g-mytho').waitFor();
      await expectLang(page, to, where + ', after reload');
      await page.locator(`.gamecard.g-${g}`).click();
      await audit(page, to, `${g} resumed after switch`);
      // What was dealt keeps its language and says so.
      if (g === 'ecart' && from === 'fr') assert(await page.locator('.ecart-card [lang=fr]').count() === 2, `${where}: dealt dilemma not marked French`);
      if (g === 'ecart') {
        const old = await page.locator('.ecart-card.a span[lang]').last().getAttribute('lang').catch(() => null);
        await page.locator('button.ghost.center').click(); // another dilemma: in the new language
        const id = (await saved(page)).ecart;
        await pause(page, 600);
        const now = (await saved(page)).ecart.s.dilemma.id;
        const prefix = now.startsWith('en-') ? 'en' : now.startsWith('pt-') ? 'pt' : 'fr';
        assert(prefix === to, `${where}: new dilemma ${now} not in ${to} (was ${old}, ${id.s.dilemma.id})`);
      }
      await ctx.close();
    }
  }
  // Back to automatic: follows the phone again.
  const { ctx, page } = await open('fr', { state: seed({ lang: 'en' }) });
  await expectLang(page, 'en', 'saved setting');
  await page.getByRole('radio', { name: 'Auto', exact: true }).last().click();
  await expectLang(page, 'fr', 'back to auto');
  await ctx.close();
}

/** One sheet of thumbnails per language. */
async function contactSheets() {
  const { readdirSync } = await import('node:fs');
  for (const lang of ['fr', 'en', 'pt']) {
    const files = readdirSync(SHOTS + lang).sort();
    if (!files.length) continue;
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
    await page.setContent(`<body style="margin:0;background:#888;font:11px sans-serif;display:grid;grid-template-columns:repeat(8,1fr);gap:6px;align-items:start">${files.map((f) =>
      `<figure style="margin:0"><figcaption>${f.replace(/-\d+\.png$/, '')}</figcaption><img style="width:100%;max-height:640px;object-fit:cover;object-position:top" src="data:image/png;base64,${readFileSync(SHOTS + lang + '/' + f).toString('base64')}"></figure>`).join('')}</body>`);
    await page.screenshot({ path: `${SHOTS}planche-${lang}.jpg`, type: 'jpeg', quality: 70, fullPage: true });
    await page.close();
  }
}

let code = 0;
try {
  await Promise.all(servers.map((s) => s.ready));
  browser = await chromium.launch();
  const jobs = [['selector', selector]];
  for (const lang of ['fr', 'en', 'pt']) {
    jobs.push([`${lang}:menus`, () => menus(lang)], [`${lang}:store`, () => store(lang)], [`${lang}:web`, () => web(lang)]);
    for (const g of GAMES) jobs.push([`${lang}:${g}`, () => playGame(lang, g)]);
  }
  const queue = jobs.filter(([n]) => n.includes(process.env.SWEEP ?? ''));
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let job; (job = queue.shift());) {
      const [name, run] = job;
      try { await run(); console.log('•', name); } catch (e) { errors.push(`[${name}] ${e.message.split('\n').slice(0, 4).join(' ')}`); console.log('✗', name); }
    }
  }));
  await contactSheets();
  const list = [...anomalies.values()].map((a) => ({ ...a, where: [...a.where], views: [...a.views] }));
  writeFileSync(SHOTS + 'report.json', JSON.stringify({ checkpoints: checked, anomalies: list, errors }, null, 1));
  console.log('screens audited:', JSON.stringify(checked), `× ${VIEWS.length} views`);
  if (list.length || errors.length) {
    code = 1;
    for (const a of list) console.error(`${a.lang} ${a.type} ${a.sel} « ${a.text} » [${a.where.slice(0, 3).join(', ')}] ${a.views.join(' ')}`);
    if (errors.length) console.error('Errors:\n' + errors.join('\n'));
  } else console.log('I18N SWEEP OK');
} catch (e) {
  console.error('FAILED:', e.message);
  code = 1;
} finally {
  await browser?.close();
  servers.forEach((s) => s.kill());
}
process.exit(code);
