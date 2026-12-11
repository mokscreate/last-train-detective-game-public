// 自动试玩：按真实时间（不加速）从开始玩到结案，记录每一步的时刻、被迫等待和报错。
// 用法：node 协作区/测试/autoplay.js --route named|third|both [--url http://127.0.0.1:8745/] [--view phone|desktop]
//        [--think 0]（0 = 不算阅读和思考时间，只量游戏本身强制的等待；1 = 按普通读速加阅读时间）
//        [--out 结果.json] [--shots 截图目录]
//        [--chase catch|miss|skip]（追人：报对站拦下 / 不报让他走 / 不等追人直接交说明，默认 catch）
// 需要 playwright-core（NODE_PATH 指到装了它的 node_modules）和本机 Edge 或 Chrome。
const {chromium} = require('playwright-core');
const fs = require('fs'), path = require('path');

const arg = (k, d) => {const i = process.argv.indexOf('--'+k); return i>0 ? process.argv[i+1] : d;};
const route = arg('route', 'named');
const url = arg('url', 'http://127.0.0.1:8745/');
const view = arg('view', 'phone');
const think = Number(arg('think', '0'));
const out = arg('out', '');
const shots = arg('shots', '');
const chase = arg('chase', 'catch');
const browserPath = arg('browser', ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p)));

const T0 = Date.now();
const log = [], waits = [], errors = [];
let chars = 0, shotN = 0;
const t = () => +((Date.now()-T0)/1000).toFixed(1);
const note = what => {log.push([t(), what]); console.log(String(t()).padStart(7), route, view, what);};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const read = async n => {chars += n; if(think) await sleep(n/6*1000*think);};   // 普通读速约 6 字/秒

(async () => {
  const browser = await chromium.launch({executablePath: browserPath, headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio']});
  const context = await browser.newContext(view==='phone' ? {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2} : {viewport: {width: 1366, height: 820}});
  const page = await context.newPage();
  page.on('pageerror', e => {errors.push(String(e)); note('页面报错 '+e);});
  // 404 只记不算错：npc/health 是探测本机中转，assets/voice/<编号>.mp3 是先找自配配音，没有就用 Edge 版
  const missing = [];
  page.on('response', r => {if(r.status()>=400) missing.push(r.status()+' '+decodeURI(r.url().replace(url, '')));});
  page.on('console', m => {if(m.type()==='error' && !/Failed to load resource/.test(m.text())){errors.push(m.text()); note('控制台报错 '+m.text());}});
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const S = (fn, a) => page.evaluate(fn, a);
  // 等某个条件成立；记录这段被迫等待
  async function until(reason, fn, limit = 400000){
    const s = Date.now();
    while(!(await page.evaluate(fn))){
      if(Date.now()-s > limit) throw new Error('等太久：'+reason);
      await sleep(200);
    }
    const dur = (Date.now()-s)/1000;
    if(dur > 0.5) waits.push({at: t(), dur: +dur.toFixed(1), reason});
    return dur;
  }
  async function click(a, v){
    const sel = 'button[data-a="'+a+'"]'+(v===undefined ? '' : '[data-v="'+v+'"]');
    const loc = page.locator(sel+':visible').first();
    await loc.waitFor({state: 'visible', timeout: 15000});
    await loc.click();
    await sleep(250);
  }
  async function shot(name){
    if(!shots) return;
    fs.mkdirSync(shots, {recursive: true});
    await page.screenshot({path: path.join(shots, String(++shotN).padStart(2, '0')+'-'+name+'.png')});
  }
  const idle = who => '!state.pending.some(j=>j.who==="'+who+'"&&(j.reply||j.files||j.text||j.mail))';
  async function thread(who){
    await page.evaluate(w => {if(!(page==='thread'&&detail===w))openThread(w);}, who);
    await sleep(300);
  }
  async function say(who, id){
    await thread(who);
    await until(who+' 回完上一句', idle(who));
    await click('say', id);
    note('对 '+who+' 说 '+id);
    await until(who+' 回复', idle(who));
    const last = await S(w => state.chats[w].filter(m=>!m.mine).at(-1)?.body||'', who);
    await read(last.length);
  }
  async function sendFile(who, file){
    await thread(who);
    await until(who+' 回完上一句', idle(who));
    await click('forward');
    await click('sendfile', file);
    note('发给 '+who+' 文件 '+file);
    await until(who+' 回复', idle(who));
  }
  async function mail(id){
    await page.evaluate(i => openMail(i), id);
    await sleep(300);
    await read(await S(i => (mailEntry(i)[3]||'').length, id));
  }
  async function downloadAll(id){
    await mail(id);
    const refs = await S(i => mailEntry(i)[4], id);
    for(const r of refs){
      if(await S(x => state.attachDownloaded[x], r)) continue;
      await click('download', r);
    }
    await until('附件下载', 'Object.keys(state.downloads).length===0');
    note('下载完 '+id+' 的附件 '+refs.join(','));
  }
  // 聊天里发来的文件要点一下才算接收
  async function take(who, id){
    await until(who+' 发来 '+id, 'state.chats["'+who+'"]?.some(m=>!m.mine&&m.file==="'+id+'")');
    await thread(who);
    if(!(await S(i => state.files.includes(i), id))) await click('receive', id+'|微信');
    note('接收 '+who+' 发来的 '+id);
  }
  async function viewDoc(id){
    await page.evaluate(i => {go('doc', i);}, id);
    await read(await S(i => (story.docs[i][1]||'').length + 40, id));
    if(await S(i => story.docs[i][3], id)){
      await click('playmedia');
      await until('看录像 '+id, 'page!=="doc"||!media.start', 30000);
    }
    await page.evaluate(() => back());
  }

  // —— 开场 ——
  await click('start');
  note('开始');
  await until('黑屏、亮屏、通知', 'introStage==="notice"');
  await click('intro-open');
  note('点开第一条通知');
  await until('陈师傅首条', 'state.intro.first');
  await shot('首条消息');
  await until('来电', 'Boolean(state.ring)');
  note('来电');
  await shot('来电');
  await click('answer');
  const where = route==='named' ? 1 : 0;   // 署名路线在电话里说“在家”，触发回访
  const picks = [0, route==='third' ? 1 : 0, 0, where, 1, 0];
  for(let i = 0; i < picks.length; i++){
    await until('罗警官说完第 '+(i+1)+' 句', 'state.call&&!state.call.extra&&callReady()&&!!callScript()[state.call.index][2]');
    await read(await S(() => state.call.line.length));
    await click('callchoice', picks[i]);
  }
  await until('通话结束', '!state.call');
  note('第一通电话结束');
  await shot('挂断后');

  // —— 看材料 ——
  await downloadAll('main');
  for(const id of ['report', 'pack', 'photo', 'v1']) await viewDoc(id);
  note('看完许明邮件的附件');
  await until('许明来消息', 'Boolean(state.chats.xu)');
  await say('chen', 'o_what');
  await say('chen', 'where');
  await say('chen', 'witness');
  await say('chen', 'video');
  await say('gu', 'o_yes');
  await say('tang', 'o_what');
  await say('tang', 'receipt');
  await take('tang', 'receipt');
  await say('xu', 'o_yes');
  // 群文件、自己已发送的签收
  await page.evaluate(() => openThread('group'));
  await read(200);
  await page.evaluate(() => openApp('qq')); await click('qqgroup'); await click('receive', 'slip|QQ 群');
  await viewDoc('slip');
  await page.evaluate(() => {mailFolder='sent';}); await mail('sent');
  await click('send-signed');
  note('把已收 1122-A 转给顾雨');
  await take('gu', 'v2');
  await take('gu', 'ledger');
  for(const id of ['v2', 'ledger']) await viewDoc(id);
  // 周临语音
  await thread('zhou');
  await click('voice');
  await until('听完 22:29 语音', 'state.voiceHeard', 60000);
  note('听完周临语音');

  // —— 取证路线 ——
  if(route==='named' || route==='both'){
    await say('gu', 'apply');
    await until('复核申请单邮件', 'state.mails.includes("apply")');
    await mail('apply');
    await click('apply');
    note('署名提交申请');
    await downloadAll('old');
    for(const id of ['p8', 'p9', 'p10']) await viewDoc(id);
    await say('tang', 'audio');
    await take('tang', 'audio');
    await page.evaluate(() => go('doc', 'audio'));
    await click('play-excerpt');
    await until('听完摘录', '!motion', 40000);
    await page.evaluate(() => back());
  }
  if(route==='third' || route==='both'){
    await say('gu', 'third');
    await take('gu', 'reg');
    await viewDoc('reg');
  }
  await sendFile('xu', route==='third' ? 'reg' : 'p10');
  await until('许明松口', 'state.xuAdmitted&&state.files.includes("xuchat")');
  note('许明松口');
  await shot('许明松口');

  // —— 追人（拿到第 10 页或点位登记后开始） ——
  let caught = false;
  if(chase!=='skip'){
    await until('追人开始', 'state.chase?.start!==undefined', 90000);
    await until('行程卡片', 'state.chats.gu?.some(m=>m.card==="chase")', 60000);
    await thread('gu');
    await click('chase');
    note('打开高伟的行程');
    await read(300);
    const check = async (id, text) => {
      await take('gu', id);
      await page.evaluate(i => go('doc', i), id);
      await read(80);
      await page.locator('#check-text').fill(text);
      await page.locator('#check-form button').click();
      await sleep(300);
      note('核对 '+id+'：'+(await S(i => state.chase.checks[i]?.ok, id) ? '对' : '不对'));
    };
    await check('gw1', '1号线，往富锦路方向');
    await check('gw2', '汶水路附近');
    // 框选截取路牌
    await page.evaluate(() => go('doc', 'gw2'));
    await click('cropmode');
    const box = await page.locator('.frame img').boundingBox();
    await page.mouse.move(box.x+box.width*.3, box.y+box.height*.25); await page.mouse.down();
    await page.mouse.move(box.x+box.width*.62, box.y+box.height*.45, {steps: 6}); await page.mouse.up();
    await sleep(400);
    note('框选截取：'+(await S(() => page==='capture' ? state.photos.at(-1).title+(state.photos.at(-1).crop?'（样式裁切）':'（已导出）') : '没截到')));
    if(chase==='catch'){
      await page.evaluate(() => go('chase'));
      await page.locator('#chase-station').fill('汶水路');
      await page.locator('#chase-form button').click();
      note('报站：汶水路');
    }
    await until('高伟的语音', 'state.chats.gu?.some(m=>m.voice)', 15*60000);
    await thread('gu');
    await click('chasetext');
    await click('chasevoice');
    note('听高伟的语音、转文字');
    await until('高伟出站', 'state.chase.over', 15*60000);
    caught = await S(() => Boolean(state.chase.caught));
    note(caught ? '拦下了' : '他出站走了');
    if(caught){
      await until('罗警官发来原件复印件', 'state.mails.includes("orig")', 20000);
      await downloadAll('orig');
      await viewDoc('orig');
    }
    await shot('追人结果');
  }

  // —— 写说明 ——
  if(think) await sleep(8*60000*think);   // 自己（和 AI）整理思路、写补充说明
  await page.evaluate(() => {mailFolder=''; go('mail');});
  await click('compose');
  note('打开写邮件');
  if(route==='named'){
    await until('回访来电', 'Boolean(state.ring)', 10000);
    await click('answer');
    await until('回访问题', 'state.call&&callReady()&&!!callScript()[state.call.index][2]');
    await click('callchoice', 0);
    await until('回访结束', '!state.call');
    note('回访电话结束');
    await page.evaluate(() => {if(page!=='compose')openCompose();});
  }
  const second = route==='third' ? 'reg' : 'p10';
  const pick = async (name, value) => {await page.locator('#statement-form input[name="'+name+'"][value="'+value+'"]').check({force: true}); await sleep(150);};
  const open = async claim => {await page.evaluate(c => {statementDraft.open[c]=true; render();}, claim); await sleep(100);};
  await pick('claim-sign', 'receipt'); await open('sign');
  for(const f of ['signed', second]) await pick('file-sign', f);
  await pick('claim-place', 'b2a'); await open('place');
  for(const f of ['receipt', 'ledger']) await pick('file-place', f);
  await pick('claim-reason', 'edited'); await open('reason');
  for(const f of [second, 'xuchat', ...(caught ? ['orig'] : [])]) await pick('file-reason', f);
  await pick('where', 'office');
  await page.locator('#statement-form input[name="admit"]').check({force: true});
  await page.locator('#statement-form input[name="sure"]').check({force: true});
  await shot('说明');
  await page.locator('#statement-form button.primary').click();
  note('发出说明');
  await until('罗警官回执', 'state.mails.includes("luo")');
  await mail('luo');
  await click('ending');
  const ending = await S(() => state.ending.kind);
  note('结案：'+ending);
  await shot('结案单');
  const result = {route, view, think, chase, caught, other: await S(() => state.ending.other), ending, seconds: t(), chars, waits, errors, log, clock: await S(() => state.time), missing: [...new Set(missing)], finalState: await S(() => state)};
  if(out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
  console.log('完成', route, view, '追人 '+chase+(caught?' 拦下':''), ending, t()+' 秒', '读字', chars, '报错', errors.length);
  await browser.close();
})().catch(e => {console.error('失败', route, view, e.message); if(out) fs.writeFileSync(out, JSON.stringify({route, view, failed: e.message, waits, errors, log}, null, 1)); process.exit(1);});
