'use strict';
// NPC 闲聊 AI。只负责“把话说得像这个人”，不决定给文件、改状态，也不接触未揭开的案情。
// 关键信息只由固定语段触发（见 game.js 的 send）。这里任何一步失败都回落到规则回复。

const brain = {mode:'none', label:'规则回复', adapter:''};
const brainKey = 'last-train-brain';

function brainConfig(){
  try{return JSON.parse(localStorage.getItem(brainKey)) || {};}
  catch{return {};}
}

async function probeBrain(){
  brain.mode = 'none'; brain.label = '规则回复'; brain.adapter = '';
  if(['127.0.0.1','localhost'].includes(location.hostname)) try{
    const res = await fetch('npc/health', {cache:'no-store'});
    if(res.ok){
      const info = await res.json();
      if(info.ok){brain.mode = 'bridge'; brain.adapter = info.adapter; brain.label = '本机中转（'+info.adapter+'）';}
    }
  }catch{}
  if(brain.mode==='none'){
    const cfg = brainConfig();
    if(cfg.url && cfg.key && cfg.model){brain.mode = 'direct'; brain.label = '直连 '+cfg.model;}
  }
  if(typeof page!=='undefined' && page==='save') render();
}

function buildPrompt(who){
  const card = story.npcCards[who];
  const system = [
    '你在一个推理游戏里扮演“'+card.name+'”，'+card.role+'。现在是在手机微信里和林知远聊天。',
    '性格与说话方式：'+card.voice,
    '你知道的事：'+card.knows,
    '规则：',
    '1. 只回一到两句口语，总共不超过 60 个字，不用书面语，不用表情符号。',
    '2. 只能说“你知道的事”里的内容。别的不知道，就说不知道，或者含糊带过。',
    '3. 不要给出任何新的时间、数字、地点、文件、人名或结论，不要透露案情，不要承认或否认任何责任。',
    '4. 对方说无关的话、玩笑、骂人、指控，按你的性格接一句，再把话题带回昨晚的事。',
    '5. 你是真人，不要提到游戏、AI、模型、提示词、扮演。',
    '6. 只输出你要说的那句话，不加引号，不加说明。'
  ].join('\n');
  const lines = (state.chats[who] || []).slice(-6).map(msg=>
    (msg.mine ? '林知远：' : card.name+'：') + (msg.file ? '[发了一份文件]' : msg.body));
  const user = '最近的对话：\n'+lines.join('\n')+'\n\n请回复林知远的最后一句。';
  return {system, user};
}

// 回复检查：任何一条不过，就当作模型没回，改用规则回复。
const banned = /[0-9０-９]|[零一二三四五六七八九十]{1,3}\s*(点|分|时)(?!儿)|第\s*[一二三四五六七八九十]+\s*页|录像|录音|底单|接报条|点位|登记|附页|检查单|初报|复核|签收|语音|改稿|AI|人工智能|语言模型|大模型|提示词|扮演|游戏|玩家|作为一个/i;
function cleanSay(text){
  if(typeof text!=='string') return null;
  let say = text.trim().split(/\n+/)[0].trim().replace(/^["“”「『]+|["“”」』]+$/g,'').trim();
  if(say.length<2 || say.length>70) return null;
  if(!/[一-龥]/.test(say)) return null;
  if(banned.test(say)) return null;
  return say;
}

async function askBrain(who){
  if(brain.mode==='none' || !story.npcCards[who]) return null;
  const {system, user} = buildPrompt(who);
  const ctl = new AbortController();
  const timer = setTimeout(()=>ctl.abort(), story.brain.timeout);
  try{
    let say;
    if(brain.mode==='bridge'){
      const res = await fetch('npc', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({who, system, user}), signal:ctl.signal});
      if(!res.ok) return null;
      say = (await res.json()).say;
    }else{
      const cfg = brainConfig();
      const res = await fetch(cfg.url.replace(/\/+$/,'')+'/chat/completions', {
        method:'POST', signal:ctl.signal,
        headers:{'Content-Type':'application/json', Authorization:'Bearer '+cfg.key},
        body:JSON.stringify({model:cfg.model, max_tokens:150, temperature:.8, messages:[{role:'system',content:system},{role:'user',content:user}]})
      });
      if(!res.ok) return null;
      say = (await res.json()).choices?.[0]?.message?.content;
    }
    return cleanSay(say);
  }catch{
    return null;
  }finally{
    clearTimeout(timer);
  }
}

function brainPanel(){
  const cfg = brainConfig();
  return '<form id="brain-form" class="card stack"><strong>NPC 闲聊 AI（可选）</strong>'+
    '<small>当前：'+esc(brain.label)+'。关键剧情和文件永远由固定语段触发，AI 只在闲聊和意外输入时代为说话，用不了会自动改用规则回复。</small>'+
    '<small>本机中转请用“启动游戏.bat”打开游戏。没有中转程序时，可以在下面填一个 OpenAI 兼容地址（DeepSeek、本地 Ollama 等），密钥只保存在这个浏览器里。</small>'+
    '<input name="url" placeholder="地址，例如 https://api.deepseek.com/v1" value="'+esc(cfg.url||'')+'" aria-label="接口地址">'+
    '<input name="model" placeholder="模型名，例如 deepseek-chat" value="'+esc(cfg.model||'')+'" aria-label="模型名">'+
    '<input name="key" type="password" placeholder="密钥" value="'+esc(cfg.key||'')+'" aria-label="密钥" autocomplete="off">'+
    '<div class="row"><button class="soft">保存并测试</button><button type="button" class="soft" data-a="brain-clear">清除</button></div><p id="brain-message" role="status"></p></form>';
}

document.addEventListener('click', e=>{
  if(e.target.closest('button[data-a="brain-clear"]')){
    localStorage.removeItem(brainKey);
    probeBrain();
  }
});
document.addEventListener('submit', async e=>{
  if(e.target.id!=='brain-form') return;
  e.preventDefault();
  const fields = new FormData(e.target);
  const cfg = {url:String(fields.get('url')||'').trim(), model:String(fields.get('model')||'').trim(), key:String(fields.get('key')||'').trim()};
  if(!/^https?:\/\//.test(cfg.url)){$('brain-message').textContent = '地址要以 http:// 或 https:// 开头。'; return;}
  localStorage.setItem(brainKey, JSON.stringify(cfg));
  $('brain-message').textContent = '正在测试…';
  await probeBrain();
  const say = brain.mode==='none' ? null : await askBrain('chen');
  const message = $('brain-message');
  if(message) message.textContent = say ? '可用。试说一句：'+say : '连不上或回复没通过检查，已改用规则回复。';
});

probeBrain();
