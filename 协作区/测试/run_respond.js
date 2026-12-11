// 用法：node 协作区/测试/run_respond.js [输入文件.json]
// 1) 分类覆盖率  2) 每个人物对每类输入都能给出回复（不报错、不为空，静默除外）
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', '游戏');
const {classify} = require(path.join(root, 'respond.js'));
const file = process.argv[2] || path.join(__dirname, '回应测试输入.json');
const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
const stat = {}, miss = [];
for (const r of rows) {
  const c = classify(r.text).type;
  (stat[r.type] ??= {n: 0, ok: 0}).n++;
  if (c === r.type) stat[r.type].ok++; else miss.push([r.type, c, r.text]);
}
const high = ['Q1','Q2','Q3','Q4','Q5','Q8','Q10','Q11','Q12'];
let hn = 0, ho = 0, tn = 0, to = 0;
for (const [k, v] of Object.entries(stat)) { tn += v.n; to += v.ok; if (high.includes(k)) { hn += v.n; ho += v.ok; } console.log(k, v.ok + '/' + v.n); }
console.log('高频类 %d/%d = %s%%   整体 %d/%d = %s%%', ho, hn, (100*ho/hn).toFixed(1), to, tn, (100*to/tn).toFixed(1));
for (const m of miss) console.log('  未归对', m.join(' | '));
// 引擎冒烟
global.state = {npc: {}}; global.story = {respondScale: 1};
new Function('story', fs.readFileSync(path.join(root, 'data', 'respond.js'), 'utf8').replace("'use strict';", ''))(global.story);
const src = fs.readFileSync(path.join(root, 'respond.js'), 'utf8');
const engine = new Function('state', 'story', src + '; return {respondFor, npcState};')(global.state, global.story);
let bad = 0, silent = 0, total = 0;
for (const who of ['chen', 'gu', 'tang', 'xu']) for (const r of rows) {
  for (let i = 0; i < 4; i++) {
    total++;
    try { const out = engine.respondFor(who, r.text); if (!out || (out.text === '' && !out.fx?.off)) bad++; else if (!out.text) silent++; }
    catch (e) { bad++; console.log('  出错', who, r.text, e.message); }
  }
}
console.log('引擎冒烟：%d 次，异常或空回复 %d，静默 %d', total, bad, silent);
