'use strict';
// 阶段 E：正式陈述、警官对证、结案判定与结局。

let statementDraft = null;
if(state.route && !state.routes){ state.routes = {[state.route]:true}; }
let restartAsk = false;

function mailEntry(id){
  const base = story.mails[id];
  if(id==='statement' && state.statement) return [base[0],base[1],state.statement.time,statementText(state.statement),[]];
  if(id==='luo' && state.ending) return [base[0],base[1],state.ending.time,state.ending.receipt,[]];
  return base;
}

function layerTwoFound(){
  return ['pack','slip'].every(id=>state.files.includes(id)) && state.readMail.includes('sent');
}
function canCompose(){
  return state.mailOpened && (!state.ending || state.ending.kind==='open');
}

function freshDraft(){
  const where = state.stmt.recheck || (['office','home'].includes(state.stmt.where) ? state.stmt.where : '');
  return {claims:{}, files:{sign:[],place:[],reason:[]}, where, admit:false, chen:false, signed:'yes', cc:false, note:'', open:{}};
}

function openCompose(){
  if(!canCompose()) return;
  statementDraft ??= freshDraft();
  go('compose');
  // 电话里说在家，与终端记录冲突：写陈述前警官回访一次
  if(state.callAnswered && state.stmt.where==='home' && !state.rechecked && !state.ring && !state.call){
    state.rechecked = true;
    state.ring = {time:state.time, body:'罗警官', end:Date.now()+story.ringDuration, script:'recheck'};
    ringTone();
  }
  if(state.stmt.relation==='distant' && state.chats.group && !state.distantAsked){
    state.distantAsked = true;
    state.pending.push({who:'luo', at:Date.now()+6000, sms:story.distantSms});
  }
  refresh();
}

function fileBoxes(claim){
  const chosen = statementDraft.files[claim];
  const own = state.readMail.includes('sent') && !state.files.includes('signed') ? ['signed'] : [];
  const ids = [...own, ...state.files.filter(id=>!(typeof chaseDoc==='function'&&chaseDoc(id)))];
  if(!ids.length) return '<small>“文件”里还没有可附的原件。</small>';
  return ids.map(id=>'<label class="pick"><input type="checkbox" name="file-'+claim+'" value="'+id+'" '+(chosen.includes(id)?'checked':'')+'> '+esc(story.docs[id][0])+'</label>').join('');
}

function composePage(){
  if(!statementDraft) statementDraft = freshDraft();
  const d = statementDraft, s = story.statement;
  if(state.stmt.recheck && !d.whereSet) d.where = state.stmt.recheck;
  const claims = s.claims.map(([id,question,options])=>{
    const count = d.files[id].length;
    return '<fieldset class="card stack claim"><legend>'+esc(question)+'</legend>'+
      options.map(([value,text])=>'<label class="pick"><input type="radio" name="claim-'+id+'" value="'+value+'" '+(d.claims[id]===value?'checked':'')+'> '+esc(text)+'</label>').join('')+
      '<label class="pick"><input type="radio" name="claim-'+id+'" value="" '+(!d.claims[id]?'checked':'')+'> 这一项先不写</label>'+
      '<details class="attach-picker" data-claim="'+id+'" '+(count||d.open[id]?'open':'')+'><summary>附上材料'+(count?'（'+count+'）':'')+'</summary><div class="stack">'+fileBoxes(id)+'</div></details></fieldset>';
  }).join('');
  const where = '<fieldset class="card stack"><legend>22:43 签收时，你在哪里</legend>'+
    [['office','在公司，对着电脑。'],['home','在家。']].map(([v,t])=>'<label class="pick"><input type="radio" name="where" value="'+v+'" required '+(d.where===v?'checked':'')+'> '+t+'</label>').join('')+'</fieldset>';
  const own = layerTwoFound() || state.chenSpoke ? '<fieldset class="card stack"><legend>你自己的部分</legend>'+
    (layerTwoFound()?'<label class="pick"><input type="checkbox" name="admit" '+(d.admit?'checked':'')+'> 我签收前没有核对附件清单。</label>':'')+
    (state.chenSpoke?'<label class="pick"><input type="checkbox" name="chen" '+(d.chen?'checked':'')+'> 引用陈师傅的口述（他会被列为证人）。</label>':'')+'</fieldset>' : '';
  const sign = '<fieldset class="card stack"><legend>署名</legend>'+
    '<label class="pick"><input type="radio" name="signed" value="yes" '+(d.signed==='yes'?'checked':'')+'> 署名：林知远。要求更正 22:43 的签收。</label>'+
    '<label class="pick"><input type="radio" name="signed" value="no" '+(d.signed==='no'?'checked':'')+'> 不署名，只提交材料，暂不要求更正。</label>'+
    '<label class="pick"><input type="checkbox" name="cc" '+(d.cc?'checked':'')+'> 抄送许明</label></fieldset>';
  return bar('写邮件')+'<form id="statement-form" class="pad stack statement"><div class="card mail-to"><small>收件人</small><strong>'+esc(s.to)+'</strong><small>主题</small><strong>关于 22:43 签收的说明</strong></div>'+
    claims+where+own+sign+
    '<label class="card stack"><span>补充说明</span><textarea name="note" rows="5" maxlength="3000" placeholder="可以贴上你和自己的 AI 整理的内容">'+esc(d.note)+'</textarea></label>'+
    '<label class="pick confirm"><input type="checkbox" name="sure" required> 以上内容我确认属实。发出后不能撤回。</label>'+
    '<button class="primary">发送</button></form>';
}

function readDraft(form){
  const f = new FormData(form), d = statementDraft;
  for(const [id] of story.statement.claims){
    d.claims[id] = f.get('claim-'+id) || '';
    d.files[id] = f.getAll('file-'+id);
  }
  d.where = f.get('where') || '';
  d.admit = f.has('admit');
  d.chen = f.has('chen');
  d.signed = f.get('signed') || 'yes';
  d.cc = f.has('cc');
  d.note = f.get('note') || '';
}

function statementText(st){
  const parts = ['罗警官：', '我是林知远。关于昨晚 22:43 的签收，说明如下。'];
  story.statement.claims.forEach(([id,question,options],i)=>{
    const picked = options.find(o=>o[0]===st.claims[id]);
    if(!picked) return;
    const files = st.files[id].map(f=>story.docs[f][0]);
    parts.push((i+1)+'. '+question+'：'+picked[1]+(files.length?'\n   附：'+files.join('、'):''));
  });
  parts.push('签收时我'+(st.where==='home'?'在家。':'在公司。'));
  if(st.admit) parts.push('我签收前没有核对附件清单。');
  if(st.chen) parts.push('当班的陈师傅说，他听到动静过去时人已经倒地，没有看见摔倒。');
  if(st.note.trim()) parts.push(st.note.trim());
  parts.push(st.signed==='yes' ? '林知远' : '（未署名，仅提交材料）');
  if(st.cc) parts.push('抄送：许明');
  return parts.join('\n\n');
}

const correct = {sign:'receipt', place:'b2a', reason:'edited'};
function holds(id, st){
  if(st.claims[id]!==correct[id]) return false;
  const files = st.files[id];
  const groups = story.statement.need[id];
  if(!groups.every(group=>group.some(f=>files.includes(f)))) return false;
  const useful = new Set(files.filter(f=>groups.some(group=>group.includes(f))));
  return useful.size >= 2;
}

function judge(st){
  const s = story.statement;
  const done = [], gaps = [], doubts = [], police = [], own = [];
  for(const [id,,options] of s.claims){
    if(holds(id,st)) done.push(id);
    else{
      gaps.push(id);
      const picked = options.find(o=>o[0]===st.claims[id]);
      if(picked && st.claims[id]!==correct[id]) doubts.push('你写的是“'+picked[1].replace(/。$/,'')+'”，和手上的原件对不上。');
    }
  }
  let kind = 'open';
  if(done.includes('sign')) kind = done.length===3 && st.signed==='yes' ? 'full' : 'keep';
  if(st.where==='home'){
    police.push('你写的是签收时在家。系统显示那条签收来自项目办公室 3 号机。这一处罗警官打了问号。');
    if(kind==='full') kind = 'keep';
  }else if(state.stmt.where==='home'){
    police.push(state.stmt.recheck==='office' ? '你在第一通电话里说昨晚在家，回访时改口说在公司。罗警官记下了这处改动。' : '你在电话里说昨晚在家，陈述里改成了在公司。罗警官记下了这处改动。');
  }
  if(!state.callAnswered) police.push('罗警官在回执里写了一句：你当时没有接电话。');
  if(state.stmt.relation==='distant' && state.distantAsked && !st.note.includes('周临')) police.push('你说和周临不太熟，陈述里没有解释群里的往来。');
  if(st.signed!=='yes' && done.includes('sign')) police.push('陈述没有署名。签收记录要本人署名才能更正，这次只登记了材料。');
  if(layerTwoFound()) own.push('你签收前没有核对附件清单。'+(st.admit?'这句你写进了陈述。':'这句你没有写进陈述。'));
  if(state.voiceHeard) own.push('22:29　周临　语音 8″');
  const titles = {full:'更正结案', keep:'保留结案', open:'暂不结案'};
  const receipt = kind==='open'
    ? '林先生：\n\n材料收到了。目前没有足以要求更正签收的材料。您手上如果还有别的原件，可以再补一份陈述。\n\n罗'
    : '林先生：\n\n陈述和材料收到了。'+(kind==='full'?'三项都对得上，我这边按更正后的情况结案。':'能确认的部分我先登记，其余的保留。')+'结案单附在下面，您看一下。\n\n罗';
  const other = typeof chaseEnding==='function' ? chaseEnding() : [];
  return {kind, title:titles[kind], signed:st.signed==='yes', done, gaps, doubts, police, own, other, chen:st.chen, receipt, time:state.time};
}

function submitStatement(form){
  readDraft(form);
  const d = statementDraft;
  if(!d.where) return;
  const st = JSON.parse(JSON.stringify(d));
  st.time = state.time;
  state.statement = st;
  state.mails = state.mails.filter(id=>id!=='luo');
  state.readMail = state.readMail.filter(id=>id!=='luo' && id!=='statement');
  state.ending = judge(st);
  state.pending.push({who:'luo', at:Date.now()+9000, mail:'luo'});
  if(st.chen && state.ending.kind!=='open') state.pending.push({who:'chen', at:Date.now()+40000, text:'他们来问我了。我照实说的，没说是谁给的。'});
  statementDraft = null;
  mailFolder = 'sent';
  go('mailitem','statement',false);
  refresh();
}

function endingPage(){
  const e = state.ending;
  if(!e) return bar('结案单')+'<div class="pad">还没有结案单。</div>';
  const s = story.statement;
  const section = (title, rows) => rows.length ? '<section class="card stack"><h3>'+esc(title)+'</h3>'+rows.map(para).join('')+'</section>' : '';
  const replay = e.kind==='full' && state.files.includes('v1') ? button('重看 VID_2234','doc','v1','soft') : '';
  const tail = e.kind==='open'
    ? para('你可以回头继续找材料，再写一份陈述。')+button('回头继续','home','','primary')
    : '<p class="ending-close">故事到这里结束。</p><div class="row">'+button('导出存档','export','','soft')+
      (restartAsk ? button('确定清空并重新开始','restart-yes','','danger')+button('取消','restart-no','','soft') : button('重新开始','restart','','soft'))+'</div>';
  return bar('结案单')+'<div class="pad stack ending ending-'+e.kind+'"><header class="ending-head"><small>北浜站 · 旧站复查资料包</small><h2>'+esc(e.title)+'</h2></header>'+
    section('已确认', e.done.map(id=>id==='sign'&&e.signed===false?s.unsignedLine:s.lines[id]))+
    section('仍缺', e.gaps.map(id=>s.missing[id]))+
    section('有出入', e.doubts)+
    section('罗警官', e.police)+
    section('你自己的部分', e.own)+
    section('另查', e.other||[])+
    replay+tail+'</div>';
}

document.addEventListener('click', e=>{
  const target = e.target.closest('button[data-a]');
  if(!target || state.ring || state.call) return;
  switch(target.dataset.a){
    case 'compose': openCompose(); break;
    case 'ending': go('ending'); break;
    case 'restart': restartAsk = true; render(); break;
    case 'restart-no': restartAsk = false; render(); break;
    case 'restart-yes':
      try{localStorage.removeItem(key);}catch{}
      location.reload();
      break;
  }
});
document.addEventListener('input', e=>{
  const form = e.target.form;
  if(form?.id==='statement-form') readDraft(form);
});
document.addEventListener('change', e=>{
  const form = e.target.form;
  if(form?.id==='statement-form'){ readDraft(form); if(e.target.name==='where') statementDraft.whereSet = true; render(); }
});
document.addEventListener('toggle', e=>{
  const claim = e.target.dataset?.claim;
  if(claim && statementDraft && e.target.isConnected) statementDraft.open[claim] = e.target.open;
}, true);
document.addEventListener('submit', e=>{
  if(e.target.id==='statement-form'){ e.preventDefault(); submitStatement(e.target); }
});
