// 界面截图：载入一份存档，按手机和电脑尺寸把微信、邮件等页面各截一张，用来对照参考图自检。
// 用法：node 协作区/测试/shots.js --state 存档.json --out 截图目录 [--url http://127.0.0.1:8745/] [--sizes 390x844,1366x820]
//   存档可以是游戏导出的存档，也可以是 autoplay.js 结果里的 finalState。加 --midgame 会去掉结案和已交说明，方便截“写邮件”。
const {chromium} = require('playwright-core');
const fs = require('fs'), path = require('path');
const arg = (k, d) => {const i = process.argv.indexOf('--'+k); return i>0 ? process.argv[i+1] : d;};
const url = arg('url', 'http://127.0.0.1:8745/');
const outDir = arg('out', 'shots');
const sizes = arg('sizes', '390x844,1366x820').split(',').map(s => s.split('x').map(Number));
let state = JSON.parse(fs.readFileSync(arg('state'), 'utf8'));
if(state.finalState) state = state.finalState;
if(process.argv.includes('--midgame')){delete state.ending; delete state.statement; state.mails = state.mails.filter(m => m!=='luo');}
const browserPath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));

const pages = [
  ['lock', () => go('lock', '', false)],
  ['home', () => go('home', '', false)],
  ['wechat', () => {go('chat', '', false);}],
  ['thread-chen', () => openThread('chen')],
  ['thread-gu', () => openThread('gu')],
  ['thread-group', () => openThread('group')],
  ['thread-zhou', () => openThread('zhou')],
  ['thread-xu', () => openThread('xu')],
  ['mail', () => {mailFolder = ''; go('mail', '', false);}],
  ['mail-main', () => openMail('main')],
  ['mail-old', () => openMail('old')],
  ['mail-sent', () => {mailFolder = 'sent'; go('mail', 'sent', false);}],
  ['compose', () => openCompose()],
  ['files', () => go('files', '', false)],
  ['notes', () => go('notes', '', false)],
];

(async () => {
  fs.mkdirSync(outDir, {recursive: true});
  const browser = await chromium.launch({executablePath: browserPath, headless: true});
  for(const [w, h] of sizes){
    const phone = w < 640;
    const ctx = await browser.newContext({viewport: {width: w, height: h}, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone});
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url);
    await page.evaluate(s => {localStorage.setItem('last-train-phone-v2', JSON.stringify(s));}, state);
    await page.reload();
    await page.waitForTimeout(500);
    for(const [name, fn] of pages){
      try{await page.evaluate(fn);}catch(e){errors.push(name+': '+e.message); continue;}
      await page.waitForTimeout(350);
      await page.screenshot({path: path.join(outDir, w+'x'+h+'-'+name+'.png')});
      // 文字溢出检查：可见元素内容宽度超出自身
      const over = await page.evaluate(() => [...document.querySelectorAll('#screen *')].filter(el => {
        const r = el.getBoundingClientRect(); if(!r.width || getComputedStyle(el).overflowX!=='visible') return false;
        return el.scrollWidth > el.clientWidth + 2 && el.children.length===0 && el.clientWidth>0;
      }).slice(0, 5).map(el => el.tagName+'.'+el.className+': '+el.textContent.slice(0, 30)));
      // 点按区域太小（小于 32px）的按钮
      const tiny = await page.evaluate(() => [...document.querySelectorAll('#screen button')].filter(b => {
        const r = b.getBoundingClientRect(); return r.width>0 && r.height>0 && (r.height<32 || r.width<32) && getComputedStyle(b).visibility!=='hidden';
      }).slice(0, 6).map(b => (b.dataset.a||'')+'['+Math.round(b.getBoundingClientRect().width)+'x'+Math.round(b.getBoundingClientRect().height)+'] '+(b.textContent||b.ariaLabel||'').trim().slice(0, 14)));
      if(over.length || tiny.length) console.log(w+'x'+h, name, over.length ? '溢出 '+over.join(' | ') : '', tiny.length ? '小按钮 '+tiny.join(' | ') : '');
    }
    if(errors.length) console.log(w+'x'+h, '报错', errors);
    await ctx.close();
  }
  await browser.close();
  console.log('截图在', outDir);
})();
