import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
export const BASE = process.env.BASE || 'http://localhost:8765';
export const SHOTS = new URL('./shots/', import.meta.url).pathname;
fs.mkdirSync(SHOTS, { recursive: true });
export async function launch(viewport) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--no-first-run']
  });
  const page = await browser.newPage();
  await page.setViewport(viewport || { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()));
  page.on('response', r => { if (r.status() >= 400) errors.push('http ' + r.status() + ': ' + r.url()); });
  return { browser, page, errors };
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function shot(page, name) { await page.screenshot({ path: SHOTS + name + '.png' }); }
export async function tap(page, sel) { await page.waitForSelector(sel, { timeout: 8000 }); await page.evaluate(s => document.querySelector(s).click(), sel); }

/* 自动玩完当前这一局, 直到结算界面出现 */
export async function autoplay(page, act, { wrongFirst = false, maxMs = 90000 } = {}) {
  const t0 = Date.now();
  let didWrong = false;
  while (Date.now() - t0 < maxMs) {
    const state = await page.evaluate((act, wrongNow) => {
      if (document.querySelector('.result')) return 'done';
      const click = el => { el.click(); return true; };
      if (act === 'learn') { const b = document.querySelector('.l-next'); return b ? (click(b), 'step') : 'wait'; }
      if (act === 'trace') { const l = TT.game.live(); if (l && l.autoTrace) { l.autoTrace(); return 'step'; } return 'wait'; }
      if (act === 'spell' || act === 'sentence') { const l = TT.game.live(); if (l && l.autoBuild && document.querySelector('.b-tile:not(.used)') && !document.querySelector('.b-line.done')) { l.autoBuild(); return 'step'; } return 'wait'; }
      if (act === 'match') {
        const cards = [...document.querySelectorAll('.m-card:not(.open)')];
        if (!cards.length) return 'wait';
        if (document.querySelectorAll('.m-card.open:not(.done)').length) return 'wait';
        const first = cards[0], mate = cards.find(c => c !== first && c.dataset.id === first.dataset.id);
        if (!mate) return 'wait';
        first.click(); mate.click(); return 'step';
      }
      if (act === 'mole') { const m = document.querySelector('.mo-mole[data-ok="1"]:not(.bonk):not(.down)'); return m ? (click(m), 'step') : 'wait'; }
      // 选择题类: balloon / boss / review
      if (wrongNow) { const w = document.querySelector('.opt[data-ok="0"]:not(.wrong)'); if (w && !document.querySelector('.opt.right')) return (click(w), 'wrong'); }
      const ok = document.querySelector('.opt[data-ok="1"]:not(.right)');
      return ok ? (click(ok), 'step') : 'wait';
    }, act, wrongFirst && !didWrong);
    if (state === 'done') return true;
    if (state === 'wrong') didWrong = true;
    await sleep(state === 'wait' ? 120 : 60);
  }
  throw new Error('autoplay timeout: ' + act);
}

/* 几件互不相干的事同时做, 最多 n 件一起 */
export async function pool(n, jobs) {
  const todo = jobs.slice();
  await Promise.all(Array.from({ length: n }, async () => { while (todo.length) await todo.shift()(); }));
}
