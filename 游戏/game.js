'use strict';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const button = (label, action, value='', cls='', disabled=false) => '<button type="button" class="'+cls+'" data-a="'+action+'" data-v="'+esc(value)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
const para = value => '<p>'+esc(value)+'</p>';
const key = 'last-train-phone-v2';
const initial = () => ({
  v:2, started:0, opening:0, retry:0, follow:0, ring:null, time:'08:42',
  mailOpened:false, attachDownloaded:{}, callAnswered:false, stmt:{where:null,onsite:null,relation:null},
  chenRefused:false, voiceHeard:false, route:null, files:[], unread:{chat:0,group:0,mail:0,phone:0,sms:0,voice:0},
  notifications:[], chats:{}, newChat:{}, mails:[], readMail:[], sms:[], calls:[], recordings:[], pending:[],
  sources:{}, downloads:{}, photos:[], notes:[], openingSeen:false, voicePlayed:false, call:null
});
function stored(){
  try {return JSON.parse(localStorage.getItem(key)) || initial();}
  catch {return initial();}
}
let state = stored();
if(state.started&&state.floorMin===undefined)state.floorMin=Number(state.time.slice(0,2))*60+Number(state.time.slice(3,5));
let page = state.started ? 'lock' : 'welcome';
let introStage = '';
let lightMessage = '';
let lightUntil = 0;
let callMuted = false;
let callSpeaker = false;
let detail = '';
let overlay = '';
let path = [];
let recents = [];
const appLocations = {};
const owners = {thread:'chat',mailitem:'mail',recording:'phone',qqgroup:'qq',compose:'mail',ending:'mail',chase:'chat'};
let toast = null;
let toastEnd = 0;
let audio = null;
let motion = null;
let caption = null;
let noteDraft = {};
let media = {position:0, zoom:false, start:0, crop:false};
let recognition = null;
const labels = {home:'主屏',lock:'锁屏',chat:'微信',mail:'邮件',qq:'QQ',phone:'电话',sms:'短信',record:'录音',files:'文件',gallery:'相册',notes:'备忘录',browser:'浏览器',save:'存档'};
const apps = new Set(['chat','mail','phone','sms','files','gallery','notes','browser','qq','save']);
function save(){
  try {localStorage.setItem(key,JSON.stringify(state));}
  catch {$('status').title='浏览器存储空间不足或不可用';}
}
function refresh(){save();render();}
function go(next,id='',remember=true){
  if(remember && (next!==page||id!==detail)) path.push([page,detail]);
  if(next!==page||id!==detail){
    caption=null;
    if(motion){motion=null;Sound.stop();}
  }
  if(['doc','capture'].includes(next)) media={position:0,zoom:false,start:0,crop:false};
  page=next;detail=id;overlay='';toast=null;
  const app=owners[next]||next;
  if(apps.has(app)){
    appLocations[app]=[next,id];
    recents=[app,...recents.filter(item=>item!==app)];
  }
  render();
  $('screen').scrollTop=0;
}
function back(){
  if(overlay){overlay='';render();return;}
  const previous=path.pop();
  if(previous){go(...previous,false);return;}
  go('home','',false);
}
function name(id){return id==='player'?'林知远':story.people[id]?.[0]||labels[id]||id;}
function avatar(id){return button(name(id)[0],'profile',id,'avatar');}
function bar(title,right=''){return '<header class="bar">'+button('‹','back','','','')+'<strong>'+esc(title)+'</strong>'+(right||'<span style="width:36px"></span>')+'</header>';}
function list(title,subtitle,action,value,meta='',icon=''){
  return '<button type="button" class="list" data-a="'+action+'" data-v="'+esc(value)+'">'+icon+'<span class="copy"><strong>'+esc(title)+'</strong><small>'+esc(subtitle)+'</small></span>'+meta+'</button>';
}
const badge = n => n ? '<span class="badge">'+(n>99?'99+':n)+'</span>' : '';
const dot = n => n ? '<span class="badge" aria-label="未读">•</span>' : '';
const card = content => '<div class="card">'+content+'</div>';
function notify(who,body,time,mail){
  const entry={id:Date.now()+'-'+state.notifications.length,who,body,time,mail};
  state.notifications.push(entry);
  if(!['lock','welcome','black'].includes(page) && !state.ring && !state.call){
    toast=entry;toastEnd=Date.now()+3500;notificationTone();
  }
}
function addChat(who,body,time=state.time,file='',mine=false,source='微信'){
  // 比现在钟点还晚的时间（例如群里 21:50 的消息）是昨天的
  const yesterday=toMin(time)>toMin(state.time)+1;
  (state.chats[who]??=[]).push({body,time,file,mine,source,...(yesterday?{yesterday}:{})});
  if(!mine && !(page==='thread' && detail===who)) state.newChat[who]=(state.newChat[who]||0)+1;
}
function unlockMail(id,preview=story.mails[id][1]){
  if(id==='luo'&&state.readMail.includes('luo'))state.readMail=state.readMail.filter(m=>m!=='luo');
  if(state.mails.includes(id))return;
  state.mails.push(id);
  (state.mailAt??={})[id]=state.time;
  notify('mail',preview,state.time,id);
}
function updateUnread(){
  state.unread.chat=Object.entries(state.newChat).reduce((sum,[who,n])=>sum+(who==='group'?0:n),0);
  state.unread.group=state.newChat.group||0;
  state.unread.mail=state.mails.filter(id=>!state.readMail.includes(id)).length;
  state.unread.phone=state.calls.filter(call=>!call.read && !call.answered).length;
  state.unread.sms=state.sms.filter(msg=>!msg.read).length;
  state.unread.voice=state.started&&!state.voicePlayed?1:0;
}
// 游戏内时钟：点开第一条消息后开始走，真实 1 分钟 = 游戏 story.clock.rate 分钟（默认 6，两小时走完 12 小时）。
// 只累计页面开着的时间（关掉再开不补），不早于已经发生的事件时间。
const toMin = hhmm => Number(hhmm.slice(0,2))*60+Number(hhmm.slice(3,5));
const fmtMin = m => String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
let lastTick = 0;
function clockMin(){
  const c=story.clock;
  return Math.min(toMin(c.stop),Math.max(state.floorMin||0,toMin(c.start)+(state.playMs||0)/60000*c.rate));
}
function stamp(at){
  if(at&&/^\d\d:\d\d$/.test(at))state.floorMin=Math.max(state.floorMin||0,toMin(at));
  return state.time=fmtMin(clockMin());
}
function tickClock(now){
  const dt=lastTick?Math.min(120000,Math.max(0,now-lastTick)):0;
  lastTick=now;
  if(!state.intro?.opened||(state.ending&&state.ending.kind!=='open'))return false;
  state.playMs=(state.playMs||0)+dt;
  const time=fmtMin(clockMin());
  if(time===state.time)return false;
  state.time=time;
  return true;
}
// 到点提醒：许明催回话、罗警官催说明。交了说明就不再催。
function nudges(){
  const list=story.nudges, i=state.nudged||0, item=list[i];
  if(!item||toMin(state.time)<toMin(item[0]))return false;
  state.nudged=i+1;
  const [,who,body]=item;
  if(state.statement||(who==='xu'&&(state.xuAdmitted||!state.chats.xu)))return true;
  if(who==='sms')event([0,state.time,'sms',body]);
  else{addChat(who,body);if(!(page==='thread'&&detail===who))notify(who,body,state.time);}
  return true;
}
function ringTone(){
  if(audio?.state!=='running')return;
  for(const gap of [0,.24]){
    const node=audio.createOscillator(), gain=audio.createGain();
    node.frequency.value=440;gain.gain.value=.042;node.connect(gain);gain.connect(audio.destination);
    node.start(audio.currentTime+gap);node.stop(audio.currentTime+gap+.17);
  }
}
function notificationTone(){
  if(audio?.state!=='running')return;
  for(const [gap,pitch] of [[0,740],[.115,988]]){
    const at=audio.currentTime+gap;
    const node=audio.createOscillator(), gain=audio.createGain();
    node.type='sine';node.frequency.value=pitch;
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(.055,at+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,at+.19);
    node.connect(gain);gain.connect(audio.destination);
    node.start(at);node.stop(at+.2);
  }
}
function event(entry){
  const [,at,who,body,extended]=entry;
  const time=stamp(at);
  if(who==='phone'){
    if(!state.callAnswered && !state.ring){
      state.ring={time,body,end:Date.now()+story.ringDuration};
      ringTone();
    }
  }else if(who==='sms'){
    state.sms.push({time,body,read:false,cb:/回电|尽快联系|办公室终端/.test(body)});
    notify(who,body,time);
  }else if(who==='mail'){
    unlockMail('main',body);
  }else{
    if(who==='group'){
      story.group.forEach(([at,sender,line,file])=>{
        addChat(who,line,at,file);
        state.chats[who].at(-1).sender=sender;
      });
      state.newChat.group=100;
    }else{
      addChat(who,extended||body,time);
    }
    notify(who,body,time);
  }
}
function finishRing(answered){
  const call=state.ring;
  if(!call)return;
  state.calls.push({time:call.time,answered,read:answered,script:call.script||'first'});
  state.ring=null;
  if(answered){
    if(!call.script)state.callAnswered=true;
    if(call.script==='recheck')state.recheckMissed=false;
    callMuted=false;callSpeaker=false;
    const script=call.script||'first';
    state.call={script,time:call.time,began:Date.now(),index:0,lines:[],line:story.calls[script][0][0],at:Date.now(),delay:0,extra:false,shown:false,endAt:0};
    appendLine(state.call.line);
  }else if(call.script==='recheck'){
    state.recheckMissed=true;
    event([0,state.time,'sms',story.recheckSms]);
  }else if(!state.retry){
    state.retry=Date.now();
  }
  refresh();
}
function receive(id,source){
  if(!story.docs[id])return;
  if(!state.files.includes(id)) state.files.push(id);
  const sources=state.sources[id]??=[];
  if(!sources.includes(source))sources.push(source);
}
function dispatch(job){
  if(job.back){
    const away=state.npc?.[job.who];
    if(!away||!away.offlineUntil||away.offlineUntil>Date.now()+1500)return;
    away.offlineUntil=0;
  }
  if(job.who==='xu' && job.greeting){
    addChat('xu',story.xuOpening);
    notify('xu',story.xuOpening,state.time);
  }
  if(job.reply){
    addChat(job.who,job.reply);
    if(!(page==='thread'&&detail===job.who))notify(job.who,job.reply,state.time);
  }
  if(job.files)for(const id of job.files){
    if(!state.chats[job.who]?.some(msg=>!msg.mine&&msg.file===id))addChat(job.who,'',state.time,id);
  }
  if(job.text){
    addChat(job.who,job.text);
    if(!(page==='thread'&&detail===job.who))notify(job.who,job.text,state.time);
  }
  if(job.sms)event([0,state.time,'sms',job.sms]);
  if(job.mail)unlockMail(job.mail);
  if(job.flags)Object.assign(state,job.flags);
  if(job.flags?.xuAdmitted)receive('xuchat','微信');
  if(job.chaseCard&&typeof chaseCardMsg==='function')chaseCardMsg();
}
function advance(){
  if(!state.started)return;
  const now=Date.now();
  let changed=false;
  const intro=state.intro;
  let baseline=state.started;
  if(intro&&!intro.opened){
    const elapsed=now-state.started;
    const stage=elapsed<story.intro.black?'black':elapsed<story.intro.black+story.intro.light?'light':'notice';
    if(stage!==introStage){
      introStage=stage;
      if(stage==='notice'){notificationTone();navigator.vibrate?.(35);}
      go(stage==='black'?'black':'lock','',false);
    }
    return;
  }
  if(intro){
    baseline=intro.opened+story.intro.unlock+story.intro.typing;
    if(introStage==='unlock'&&now>=intro.opened+story.intro.unlock){
      introStage='';changed=true;
    }
    if(!intro.first&&now>=baseline){
      intro.first=true;addChat('chen',story.intro.body,'08:42');changed=true;
    }
  }
  const entry=()=>story.opening[state.opening];
  while(entry() && now>=(intro&&entry()[2]==='phone'&&!intro.readChen?intro.opened+story.intro.callAfter:baseline+entry()[0])){
    event(story.opening[state.opening++]);changed=true;
    if(intro&&state.opening===3&&page==='thread'&&detail==='chen'&&!document.hidden)intro.readChen=true;
  }
  if(tickClock(now))changed=true;
  if(nudges())changed=true;
  if(typeof chaseTick==='function'&&chaseTick(now))changed=true;
  if(state.ring && state.ring.end<=now){finishRing(false);changed=true;}
  const retry=story.followup[state.follow];
  if(state.retry && !state.callAnswered && retry && now>=state.retry+retry[0] && !state.ring){
    state.follow++;event(retry);changed=true;
  }
  const ready=state.pending.filter(job=>job.at<=now);
  if(ready.length){
    state.pending=state.pending.filter(job=>job.at>now);
    ready.forEach(dispatch);changed=true;
  }
  for(const [id,ends] of Object.entries(state.downloads)){
    const progress=document.getElementById('dl-'+id);
    if(progress){
      progress.value=Math.max(0,100-(ends-now)/22);
      progress.style.setProperty('--progress',progress.value+'%');
    }
    if(now>=ends){
      delete state.downloads[id];
      state.attachDownloaded[id]=true;
      receive(id,'邮件');changed=true;
    }
  }
  if(state.call?.extra && callReady())enterBeat(state.call.index+1);
  if(state.call && state.call.index===callScript().length-1 && callReady(1200))endCall();
  if(toast && now>=toastEnd){toast=null;changed=true;}
  if(lightMessage&&now>=lightUntil){lightMessage='';changed=true;}
  if(changed)refresh();
  updatePlayback(now);
}
function openTrigger(){
  if(!state.openingSeen){
    state.openingSeen=true;
    state.pending.push({who:'xu',greeting:true,at:Date.now()+4500});
  }
}
function notification(item,cls=''){
  const channel=item.who==='mail'?'邮件':item.who==='sms'?'短信':'微信';
  const app=item.who==='mail'?'mail':item.who==='sms'?'sms':'chat';
  return '<button type="button" class="notification app-notice '+cls+'" data-a="notice" data-v="'+esc(item.id)+'">'+iconImage(app)+'<span class="app-notice-copy"><span class="app-notice-meta">'+channel+'<time>'+item.time+'</time></span><strong>'+esc(item.who==='mail'?story.mails[item.mail]?.[0]||'邮件':item.who==='sms'?(state.callAnswered?'罗警官':'未知号码'):name(item.who))+'</strong><span>'+esc(item.body)+'</span></span></button>';
}
function readMail(){return mailContents(detail);}
function fileList(){
  return bar('文件',iconButton('note','打开备忘录','app','notes'))+'<div class="file-groups">'+['邮件','微信','QQ 群'].map(source=>'<section><h3>'+source+'</h3><div class="stack">'+(state.files.filter(id=>state.sources[id]?.includes(source)).map(id=>fileCard(id,'doc','打开')).join('')||'<small>暂无文件</small>')+'</div></section>').join('')+'</div>';
}
function notes(){
  const goals=state.mailOpened?'<section class="card goals"><h3>今天要弄清楚的</h3><ol>'+story.goals.map(g=>'<li>'+esc(g)+'</li>').join('')+'</ol><small>罗警官要你今天交一份说明。邮件里点“写邮件”交。</small></section>':'';
  return bar('备忘录')+'<div class="pad stack"><section class="card cast-card"><h3>人物关系</h3>'+castList()+'</section>'+goals+'<form class="card stack" id="note-form"><textarea name="body" placeholder="写下你的想法" aria-label="笔记内容" rows="4">'+esc(noteDraft.body)+'</textarea><input name="link" placeholder="粘贴网页链接" aria-label="网页链接" value="'+esc(noteDraft.link)+'"><label>附照片 <select name="photo"><option value="">无</option>'+state.photos.map((photo,i)=>'<option value="'+i+'" '+(String(i)===noteDraft.photo?'selected':'')+'>'+esc(photo.title)+'</option>').join('')+'</select></label><label>导入截图 <input name="upload" type="file" accept="image/*"></label><button class="primary">保存笔记</button></form>'+
    [...state.notes].reverse().map(note=>card(para(note.body)+(note.link?'<a target="_blank" rel="noopener noreferrer" href="'+esc(note.link)+'">'+esc(note.link)+'</a>':'')+(note.photo!==undefined&&state.photos[note.photo]?'<img alt="" src="'+esc(state.photos[note.photo].src)+'">':''))).join('')+'</div>';
}
function docs(){
  const [title,body,src,duration]=story.docs[detail];
  if(!src)return bar(title)+'<div class="pad stack">'+(detail==='audio'?'<div class="row">'+iconButton('play','播放录音','play-excerpt','','soft')+button('保存录音','save-excerpt','','soft')+'</div><div class="card caption" id="excerpt-text"></div>'+transcriptCard(story.transcripts.excerpt):'')+'<article class="paper"><h2>'+esc(title)+'</h2>'+para(body)+'</article><div class="row">'+button('保存文件','export-doc',detail,'soft')+button('记入笔记','pin',detail,'soft')+'</div></div>';
  const paperDoc=src.startsWith('assets/docs/');
  const cropping=media.crop?' cropping':'';
  const playback=duration?'<div class="row">'+iconButton('previous','上一帧','step','-1','soft')+
    iconButton(media.start?'pause':'play',media.start?'暂停':'播放','playmedia','','soft')+iconButton('next','下一帧','step','1','soft')+
    '<span id="position"></span></div><input id="seek" type="range" min="0" max="'+duration+'" step="0.04" value="'+media.position+'" aria-label="播放进度">':'';
  const original=duration?'':iconButton('file','保存原图','photo-original',detail,'soft');
  return bar(title)+'<div class="media '+(paperDoc?'paper-scan':'')+'"><div class="frame '+(media.zoom?'zoom':'')+cropping+'"><img id="evidence" src="'+src+'" alt="'+esc(title)+'"></div><div class="pad stack">'+playback+'<div class="row">'+
    iconButton('zoom',media.zoom?'缩小':'放大','zoom','','soft')+iconButton('camera','截取整个画面','capture','','soft')+iconButton('scissors',media.crop?'取消框选':'框选截取局部','cropmode','','soft'+(media.crop?' enabled':''))+
    iconButton('download','保存画面','save-frame','','soft')+iconButton('note','记入备忘录','pin',detail,'soft')+original+'</div>'+(media.crop?'<small class="crop-tip">在照片上拖一个框，框里的部分会存进相册。</small>':'')+(paperDoc?'':para(body))+(typeof chaseDocExtra==='function'?chaseDocExtra(detail):'')+'</div></div>';
}

function render(){
  Sound.music(!state.started||page==='welcome'||page==='ending'?'calm':state.ring||state.call||page==='compose'||!state.callAnswered?'tense':'calm');
  updateUnread();
  const active=Boolean(state.ring||state.call);
  const phone=$('phone');
  phone.classList.toggle('wall',['lock','home'].includes(page));
  phone.dataset.page=page;
  phone.dataset.intro=introStage;
  phone.classList.toggle('on-call',active);
  $('screen').inert=active;
  $('status').inert=active;
  $('navigation').inert=active;
  $('status').innerHTML='<div class="status-left">'+iconButton('home','主屏','home','','desktop-home')+
    iconButton('back','返回','back','','desktop-back')+'<strong class="window-title">'+esc(labels[owners[page]||page]||'末班车之后')+'</strong>'+
    '<button class="clock-status" data-a="shade">'+state.time+'</button></div><div class="status-right">'+
    '<button class="mobile-indicators" data-a="shade" aria-label="通知中心"><span class="signal"></span><span class="battery"></span><span>86%</span></button>'+
    iconButton('bell','通知中心','shade','','desktop-bell')+'</div>';
  $('navigation').innerHTML=iconButton('back','返回','back')+
    '<button type="button" data-a="home" aria-label="主屏"><span class="pill"></span></button>'+iconButton('recent','最近使用','recent');
  const shade=state.notifications.slice().reverse().map(item=>notification(item)).join('');
  $('overlay').innerHTML=active?'':overlay==='shade'?bar('通知中心',iconButton('settings','存档设置','app','save'))+'<div class="pad">'+(shade||'暂无通知')+'</div>':
    overlay==='recent'?bar('最近使用')+'<div class="pad stack">'+(recents.map(id=>button(labels[id],'resumeapp',id,'soft')).join('')||'暂无应用')+'</div>':
    overlay==='forward'?bar('转发文件')+'<div class="pad stack">'+(state.files.map(id=>fileCard(id,'sendfile','发送')).join('')||'暂无可转发文件')+'</div>':
    overlay==='care'?careCard():
    overlay.startsWith('profile:')?bar('联系人资料')+'<div class="pad profile">'+avatar(overlay.slice(8))+'<h2>'+esc(name(overlay.slice(8)))+'</h2>'+para(story.people[overlay.slice(8)]?.[1])+profileBody(overlay.slice(8))+'</div>':
    lightMessage?'<div class="light-toast" role="status">'+esc(lightMessage)+'</div>':
    toast?notification(toast,'toast'):'';
  let html='';
  switch(page){
    case 'welcome': html=welcome();break;
    case 'demo': html=bar('操作示范')+'<div class="pad demo-guide"><h2>从手机里的消息开始</h2><p>打开通知，阅读聊天或下载邮件附件。到文件里查看原件，从画面截一张图，交给你自己的 AI 查证。</p><p>在文件或相册中打开备忘录，记下你的发现。</p>'+button('返回欢迎页','back','','soft')+'</div>';break;
    case 'black': html='<div class="blackout" aria-label="手机息屏"></div>';break;
    case 'lock': html=lockScreen();break;
    case 'home': html=phoneHome();break;
    case 'chat':
    case 'thread': html=wechat();break;
    case 'mail':
    case 'mailitem': html=mailWorkspace();break;
    case 'files': html=fileList();break;
    case 'notes': html=notes();break;
    case 'doc': html=docs();break;
    case 'sms': html=bar('短信')+'<div class="pad stack">'+(state.sms.map(msg=>card('<small>罗警官 · '+msg.time+'</small>'+para(msg.body)+(msg.cb&&(!state.callAnswered||state.recheckMissed)&&!state.ring&&!state.call?button('回电','callback','','primary'):''))).join('')||'暂无短信')+'</div>';break;
    case 'phone': html=phoneHistory();break;
    case 'recording': html=bar(state.recordings[detail].title)+'<div class="pad stack">'+iconButton('play','播放录音','replay',detail,'soft')+'<div class="card caption" id="record-text"></div>'+transcriptCard(recordingTranscript(state.recordings[detail]))+'</div>';break;
    case 'gallery': html=bar('相册',iconButton('note','打开备忘录','app','notes'))+'<div class="pad gallery">'+state.photos.map((photo,i)=>'<button type="button" data-a="viewphoto" data-v="'+i+'">'+photoHTML(photo)+'</button>').join('')+'</div>'+(!state.photos.length?'<div class="pad">暂无截图</div>':'');break;
    case 'capture': html=bar(state.photos[detail].title)+'<div class="media"><div class="frame '+(media.zoom?'zoom':'')+'">'+photoHTML(state.photos[detail])+'</div><div class="pad row">'+iconButton('zoom','放大或缩小','zoom','','soft')+iconButton('download','保存画面','photo-save',detail,'soft')+iconButton('note','记入备忘录','photo-pin',detail,'soft')+'</div></div>';break;
    case 'browser': html=bar('浏览器')+'<form id="search-form" class="pad row"><input name="query" placeholder="输入网址或搜索词" aria-label="地址栏" required><button class="primary">前往</button></form>';break;
    case 'qq': html=bar('QQ')+(state.chats.group?list('旧站项目','群文件','qqgroup',''):'<div class="pad">暂无消息</div>');break;
    case 'qqgroup': html=bar('旧站项目')+'<div class="pad stack">'+fileCard('slip',state.sources.slip?.includes('QQ 群')?'doc':'receive',state.sources.slip?.includes('QQ 群')?'打开':'点击接收',state.sources.slip?.includes('QQ 群')?'slip':'slip|QQ 群')+'</div>';break;
    case 'compose': html=composePage();break;
    case 'chase': html=typeof chasePage==='function'?chasePage():'';break;
    case 'ending': html=endingPage();break;
    case 'save': html=bar('存档')+'<div class="pad stack">'+brainPanel()+button(Sound.musicOn?'背景音乐：开':'背景音乐：关','music','','soft')+button('导出存档','export','','primary')+'<label class="card">导入存档 <input id="import" type="file" accept=".json,application/json"></label><p id="save-message" role="status"></p></div>';break;
  }
  replaceSurface($('screen'),html);
  replaceSurface($('call-layer'),state.ring?incomingCall():state.call?callScreen():'');
  updatePlayback(Date.now());
}
function replaceSurface(surface,html){
  if(surface.dataset.rendered===html)return;
  const editing=surface.contains(document.activeElement)?document.activeElement:null;
  const form=editing?.form?.id;
  const field=form&&editing.name?{form,name:editing.name,value:editing.value,position:editing.selectionStart}:null;
  const log=surface.querySelector('.chatlog');
  const nearBottom=!log||log.scrollHeight-log.scrollTop-log.clientHeight<65;
  const oldContact=log?.closest('.chatview')?.querySelector('.wx-title strong')?.textContent;
  const logScroll=log?.scrollTop||0;
  const scroll=surface.scrollTop;
  const listScroll=surface.querySelector('.conversation-rows')?.scrollTop||0;
  const currentChoices=surface.querySelector('.choices')?.scrollLeft||0;
  const search=surface.querySelector('#chat-search')?.value||'';
  surface.innerHTML=html;
  surface.dataset.rendered=html;
  surface.scrollTop=scroll;
  const input=field&&document.getElementById(field.form)?.elements[field.name];
  if(input instanceof HTMLElement&&!input.disabled&&!['file','radio','checkbox'].includes(input.type)){
    input.value=field.value;input.focus({preventScroll:true});
    if(field.position!==null&&field.position!==undefined)input.setSelectionRange?.(field.position,field.position);
  }
  const updated=surface.querySelector('.chatlog');
  if(updated){
    const newContact=updated.closest('.chatview').querySelector('.wx-title strong')?.textContent;
    updated.scrollTop=nearBottom||newContact!==oldContact?updated.scrollHeight:logScroll;
  }
  const choices=surface.querySelector('.choices');
  if(choices)choices.scrollLeft=currentChoices;
  const rows=surface.querySelector('.conversation-rows');
  if(rows)rows.scrollTop=listScroll;
  const newSearch=surface.querySelector('#chat-search');
  if(newSearch&&search){newSearch.value=search;filterChats(search);}
}
function openApp(id){
  if(id==='phone')state.calls.forEach(call=>{call.read=true;});
  if(id==='sms'){
    state.sms.forEach(msg=>{msg.read=true;});
    state.notifications=state.notifications.filter(item=>item.who!=='sms');
  }
  if(id==='notes')noteDraft={};
  go(id);save();
}
function openThread(id){
  if(!state.chats[id]&&id!=='zhou')return;
  state.newChat[id]=0;
  state.notifications=state.notifications.filter(item=>item.who!==id);
  if(id==='chen'&&state.intro&&state.opening>=3)state.intro.readChen=true;
  go('thread',id);save();
}
function openMail(id){
  if(!state.mails.includes(id)&&id!=='sent'&&!(id==='statement'&&state.statement))return;
  if(!state.readMail.includes(id))state.readMail.push(id);
  if(id==='main'){
    state.mailOpened=true;
    openTrigger();
  }
  state.notifications=state.notifications.filter(item=>item.mail!==id);
  mailFolder=['sent','statement'].includes(id)?'sent':'';
  go('mailitem',id);save();
}
function match(text,rows,field){
  if(!text)return null;
  const exact=rows.find(row=>row[field-1]===text);
  if(exact)return exact;
  return rows.map(row=>{
    const hits=row[field]?text.match(new RegExp(row[field],'gi')):null;
    return [row,hits?Math.max(...hits.map(word=>word.length)):0];
  }).sort((a,b)=>b[1]-a[1]).find(entry=>entry[1]>0)?.[0];
}
function send(who,body,id='',file=''){
  if(!story.replies[who] || (!body&&!file) || (who==='chen'&&state.chenRefused) || state.pending.some(job=>job.who===who&&job.reply))return;
  if(file && !state.files.includes(file) && !(file==='signed'&&who==='gu'&&id==='signed'))return;
  if(body&&classify(body).type==='Q18'){overlay='care';render();return;}
  openTrigger();
  const table=story.replies[who];
  const find=key=>table.find(row=>row[0]===key);
  const engine=['chen','gu','tang','xu'].includes(who)&&typeof respondFor==='function';
  const me=engine?npcState(who):null;
  if(engine&&me.offlineUntil>Date.now()){
    addChat(who,body,state.time,file,true);
    if(body&&(classify(body).type==='Q11'||/道歉|对不起|抱歉|不好意思|消消气|别生气/.test(body))){
      me.offlineUntil=0;me.trust=Math.min(5,me.trust+1);
      state.pending.push({who,reply:pickVariant(story.respond[who].soothe,me.used,who+'soothe'),at:Date.now()+3500});
    }
    overlay='';refresh();return;
  }
  const special=(who==='chen'&&file==='report')||(who==='gu'&&['signed','receipt'].includes(file));
  let reply=find(id), eng=null;
  if(!reply&&special)reply=table[0];
  if(!reply){
    const fixed=match(body,table,2);
    if(engine){
      const fixedKeys={chen:{where:'Q1',witness:'Q1',ledger:'Q1',shift:'Q12',exit:'Q12',promise:'Q7',video:null},gu:{apply:null,third:null,old:'Q2',version:'Q3',signed:null,gao:null},tang:{receipt:'Q1',audio:null,seen:'Q1'},xu:{review:'Q8',report:'Q3'}}[who];
      const key=fixed?.[0];
      const asked=state.asked?.[who]?.includes(key);
      let useFixed=false, forced;
      if(fixed&&key in fixedKeys){
        forced=fixedKeys[key]||undefined;
        useFixed=forced===undefined||!asked;
        if(key==='promise'&&!state.chenAsked)useFixed=false;
        if(key==='signed'&&!/(收|签).*(1122|资料包)|(1122|资料包).*(收|签)/.test(body))useFixed=false;
        if(key==='review'&&state.xuHasPage)useFixed=!state.xuAdmitted;
        if(key==='audio'&&state.files.includes('audio'))useFixed=false,forced='Q2';
      }
      if(useFixed)reply=fixed;
      else eng=respondFor(who,body,file?'filein':(fixed&&forced)||undefined);
    }else reply=fixed||genericReply(who,body)||nextOther(who,table);
  }
  if(eng)reply=['eng','','',eng.text,eng.delay];
  if(who==='gu'&&reply[0]==='gao'&&state.chase?.start===undefined)reply=nextOther(who,table);
  if(who==='chen'){
    if(file==='report')reply=find('video');
    if(reply[0]==='video'&&state.chenAsked)reply=find('refuse');
    if(reply[0]==='video')state.chenAsked=true;
    if(reply[0]==='promise')state.chenPromises=(state.chenPromises||0)+1;
    if(reply[0]==='exit'){
      if(state.chenExit)return;
      state.chenExit=true;
    }
  }
  if(who==='gu'&&file==='signed')reply=find('signed');
  if(who==='gu'&&['apply','third'].includes(reply[0])){
    if(state.routes?.[reply[0]==='apply'?'named':'third'])reply=find('route_done');
    else if(reply[0]==='third'&&!state.files.includes('receipt'))reply=find('third_no');
  }
  if(who==='gu'&&file==='receipt'&&!state.routes?.third)reply=find('third');
  if(who==='gu'&&reply[0]==='third')(state.routes??={}).third=true;
  if(who==='tang'&&reply[0]==='audio'&&!state.routes?.named)reply=find('audio_no');
  if(who==='chen'&&['where','ledger'].includes(reply[0]))state.chenSpoke=true;
  if(reply[0]!=='other'&&reply[0]!=='eng'&&!reply[0].startsWith('generic')&&!['refuse','later'].includes(reply[0])||reply[0]==='later')((state.asked??={})[who]??=[]).push(reply[0]);
  if(who==='xu'){
    if(file==='p10'||file==='reg')state.xuHasPage=true;
    if((file==='p10'||file==='reg'||reply[0]==='review')&&state.xuHasPage)reply=find('admit');
  }
  addChat(who,body,state.time,file,true);
  if(eng&&!eng.text){
    if(eng.fx?.off){me.offlineUntil=Date.now()+eng.fx.off*(story.respondScale||1)*60000;if(eng.fx.back)state.pending.push({who,text:eng.fx.back,back:true,at:me.offlineUntil});}
    overlay='';refresh();return;
  }
  const flags=reply[0]==='refuse'?{chenRefused:true}:reply[0]==='admit'?{xuAdmitted:true}:null;
  const at=Date.now()+reply[4], bundle=reply[5];
  const chatter=!file&&(reply[0]==='other'||reply[0].startsWith('generic-')||['unk','Q12'].includes(eng?.type))&&typeof askBrain==='function'&&brain.mode!=='none';
  const sentAt=Date.now(), token=chatter?sentAt+'-'+Math.random():undefined;
  state.pending.push({who,reply:reply[3],at:chatter?sentAt+story.brain.timeout+1500:at,flags,ai:token});
  if(chatter)askBrain(who).then(say=>{
    const job=state.pending.find(item=>item.ai===token);
    if(!job)return;
    job.ai=undefined;
    if(say){job.reply=say;job.at=Math.max(Date.now()+400,sentAt+Math.min(2500+say.length*110,9000));}
    else job.at=Math.max(Date.now()+300,at);
    save();
  });
  if(bundle&&(!bundle.route||state.routes?.[bundle.route])){
    state.pending.push({who,at:at+(bundle.delay||0),files:bundle.files,mail:bundle.mail});
  }
  if(eng?.fx?.off){
    me.offlineUntil=at+eng.fx.off*(story.respondScale||1)*60000;
    if(eng.fx.back)state.pending.push({who,text:eng.fx.back,back:true,at:me.offlineUntil});
  }
  overlay='';
  refresh();
}
function callScript(){return story.calls[state.call?.script||'first'];}
function genericReply(who,text){
  if(!text)return null;
  for(const [key,pattern,lines,delay] of story.generic){
    if(new RegExp(pattern).test(text)&&lines[who])return ['generic-'+key,'','',lines[who],delay];
  }
  return null;
}
function nextOther(who,table){
  const rows=table.filter(row=>row[0]==='other');
  state.otherCount??={};
  const n=state.otherCount[who]||0;
  state.otherCount[who]=n+1;
  return rows[n%rows.length];
}
const has=id=>state.files.includes(id);
const conds={
  always:()=>true, chenAny:()=>state.chats.chen?.some(m=>m.mine), chenRefused:()=>state.chenRefused,
  chenShift:()=>state.asked?.chen?.includes('shift'), hasReport:()=>has('report')||has('pack'),
  hasSlip:()=>has('slip'), hasLedger:()=>has('ledger')||has('v2'), hasReceipt:()=>has('receipt'), hasAudio:()=>has('audio'),
  hasP10:()=>has('p10')||has('reg'), xuAdmit:()=>state.xuAdmitted, voice:()=>state.voiceHeard,
  guAny:()=>state.chats.gu?.some(m=>m.mine), tangAny:()=>state.chats.tang?.some(m=>m.mine),
  routeAny:()=>state.routes?.named||state.routes?.third, groupAny:()=>state.chats.group?.length
};
function profileBody(id){
  const profile=story.profiles[id];
  if(!profile)return para(story.people[id]?.[1]);
  const rows=profile.rows.map(([label,text,cond,hideLocked])=>{
    if(conds[cond]())return '<div class="prow"><small>'+esc(label)+'</small><p>'+esc(text)+'</p></div>';
    return hideLocked?'':'<div class="prow locked"><small>'+esc(label)+'</small><p>██████ ████ ███（还没查到）</p></div>';
  }).join('');
  const total=profile.rows.filter(row=>!row[3]).length;
  const known=profile.rows.filter(([,,cond,hide])=>!hide&&conds[cond]()).length;
  return '<small class="pcount">已了解 '+known+' / '+total+'</small>'+rows;
}
function careCard(){
  return bar('先停一下')+'<div class="pad stack care"><h2>你还好吗？</h2><p>这只是一个游戏。如果你现在真的有伤害自己的想法，请先停下来，联系身边信任的人。在中国大陆，可以拨打全国统一的心理援助热线 12356。</p><p>你的感受比这个故事重要。</p>'+button('我没事，回到游戏','care-close','','primary')+'</div>';
}
function startCallback(){
  if(state.ring||state.call)return;
  const recheck=state.callAnswered&&state.recheckMissed;
  if(state.callAnswered&&!recheck)return;
  state.ring={time:state.time,body:'罗警官',end:Date.now()+1e9,script:recheck?'recheck':undefined};
  finishRing(true);
}
// 通话里的一句：配音真正开始时字幕出现，配音放完（endAt）后才出选项或下一句。
function callReady(pause=350){
  const call=state.call;
  return Boolean(call?.endAt)&&Date.now()>=call.endAt+pause;
}
function callSay(text){
  const call=state.call;
  const seq=call.seq=(call.seq||0)+1;
  call.shown=false;call.endAt=0;
  const mine=()=>state.call===call&&call.seq===seq;
  Sound.say('罗警官',text,{phone:true,silent:callMuted,volume:callSpeaker?1:.65,
    onStart:()=>{if(mine()){call.shown=true;updatePlayback(Date.now());}},
    onEnd:()=>{if(mine()&&!call.endAt){call.shown=true;call.endAt=Date.now();save();}}});
}
function appendLine(text,who='罗警官'){
  state.call.lines.push({text,who});
  if(who==='罗警官')callSay(text);
}
function enterBeat(index){
  const call=state.call;
  Object.assign(call,{index,line:callScript()[index][0],at:Date.now(),delay:0,extra:false,shown:false,endAt:0});
  appendLine(call.line);refresh();
}
function answerCall(index,typed){
  if(!state.call||state.call.extra||!callReady())return;
  const [line,field,choices]=callScript()[state.call.index];
  if(!choices)return;
  const chosen=typed?(match(typed,choices,2)||choices[choices.length===3?2:0]):choices[index];
  if(!chosen)return;
  const [text,value,,extra,delay=0]=chosen;
  appendLine(typed||text,'林知远');
  if(field)state.stmt[field]=value;
  if(extra){
    Object.assign(state.call,{line:extra,delay,at:Date.now(),extra:true,shown:false,endAt:0,seq:(state.call.seq||0)+1});
    state.call.lines.push({text:extra,who:'罗警官',delay});
    const call=state.call;
    if(delay)window.setTimeout(()=>{if(state.call===call&&call.line===extra&&!call.shown)callSay(extra);},delay);
    else callSay(extra);
    refresh();
  }else enterBeat(state.call.index+1);
}
function endCall(){
  const call=state.call;
  state.recordings.push({title:'通话 '+call.time+' · 罗警官'+(call.script==='recheck'?'（回访）':''),lines:call.lines});
  state.call=null;
  if(call.script!=='recheck')event([0,state.time,'sms',story.afterCall]);
  if(page==='lock')go('home');
  refresh();
}
function voiceInput(){
  const status=$('mic-status');
  const fallback=()=>{if($('mic-status'))$('mic-status').textContent='麦克风不可用，请打字回答。';$('call-form')?.elements.body.focus();};
  const API=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!API){fallback();return;}
  if(recognition)return;
  try {
    recognition=new API();
    recognition.lang='zh-CN';
    recognition.onresult=e=>{
      const input=$('call-form')?.elements.body;
      if(input){input.value=e.results[0][0].transcript;status.textContent='确认后点回答。';}
    };
    recognition.onerror=fallback;
    recognition.onend=()=>{recognition=null;if(status.textContent==='正在听…')fallback();};
    recognition.start();
    status.textContent='正在听…';
  }catch{recognition=null;fallback();}
}
function updatePlayback(now){
  if(state.call){
    const timer=$('call-timer');
    const seconds=Math.floor(Math.max(0,now-(state.call.began||state.call.at))/1000);
    if(timer)timer.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    const subtitle=$('call-text');
    const text=state.call.shown?state.call.line:'';
    if(subtitle&&subtitle.textContent!==text)subtitle.textContent=text;
    if($('call-options'))$('call-options').hidden=state.call.extra||!callScript()[state.call.index][2]||!callReady();
  }
  if(caption){
    const target=$(caption.target);
    if(target&&target.textContent!==caption.text)target.textContent=caption.text;
  }
  const seek=$('seek');
  document.querySelector('.voice-bubble')?.classList.toggle('playing',motion?.target==='voice-text');
  if(!seek||page!=='doc')return;
  const duration=story.docs[detail][3];
  if(media.start){
    media.position=Math.min(duration,media.position+(now-media.start)/1000);
    media.start=now;
    if(media.position>=duration){media.start=0;queueMicrotask(render);}
  }
  seek.value=media.position;
  $('position').textContent=media.position.toFixed(2)+' / '+duration.toFixed(2)+' 秒';
  const img=$('evidence');
  const frame=frameSrc(detail,media.position);
  if(img.getAttribute('src')!==frame)img.src=frame;
  img.style.aspectRatio='16 / 9';
}
function frameSrc(id,position){
  const total=story.docs[id][3];
  return 'assets/video/'+id+'/'+String(Math.min(total,Math.floor(position)+1)).padStart(2,'0')+'.jpg';
}

// 语音消息、通话摘录、录音回放：一句的配音开始时字幕出现，放完再接下一句。
function playLines(target,lines){
  Sound.stop();
  const current=motion={target,index:-1,lines:lines.map(line=>({...line,delay:line.delay||0}))};
  caption={target,text:''};
  const live=line=>motion===current&&current.lines[current.index]===line;
  const next=()=>{
    if(motion!==current)return;
    const line=current.lines[++current.index];
    if(!line){
      motion=null;
      if(target==='voice-text'&&!state.voiceHeard){
        state.voiceHeard=true;
        state.notes.push({body:'22:29 未回复的语音'});
      }
      refresh();return;
    }
    const start=()=>{
      if(!live(line))return;
      Sound.say(line.speaker||line.who,line.text,{phone:line.phone,
        onStart:()=>{if(live(line)&&caption?.target===target){caption.text=line.hide?'（正在播放，听不清可以点“转文字”）':(line.who?line.who+'：':'')+line.text;updatePlayback(Date.now());}},
        onEnd:()=>{if(live(line))setTimeout(next,300);}});
    };
    if(line.delay)setTimeout(start,line.delay);else start();
  };
  next();
  render();
}
function download(url,title){
  const save=u=>{const link=document.createElement('a');link.href=u;link.download=title;link.click();};
  // 配音下载：有自配版（assets/voice/<编号>.mp3）就给自配版，没有再给 Edge 版
  const custom=url.replace('assets/voice/edge/','assets/voice/');
  if(custom===url||location.protocol==='file:')return save(url);
  fetch(custom,{method:'HEAD'}).then(r=>save(r.ok?custom:url)).catch(()=>save(url));
}
function saveBlob(data,filename,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  download(url,filename);
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function capture(){
  const img=$('evidence');
  if(!img?.naturalWidth)return;
  const canvas=document.createElement('canvas');
  const video=story.docs[detail][3];
  const w=Math.min(video?1280:1000,img.naturalWidth),h=Math.round(w*img.naturalHeight/img.naturalWidth);
  canvas.width=w;canvas.height=h;
  canvas.getContext('2d').drawImage(img,0,0,w,h);
  let src;
  try{src=canvas.toDataURL('image/jpeg',.82);}
  catch{src=img.getAttribute('src');}
  return {title:story.docs[detail][0]+(video?' · '+media.position.toFixed(2)+' 秒':''),src};
}
// 文字稿：给不能直接听音频的 AI 用。带时间点，背景里的声音只标“有什么声音”。
function transcriptCard(lines){
  if(!lines?.length)return '';
  return '<details class="card transcript"><summary>文字稿（可复制给你的 AI）</summary>'+lines.map(line=>'<p>'+esc(line)+'</p>').join('')+'</details>';
}
function recordingTranscript(rec){
  let t=0;
  const mmss=ms=>String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
  return ['[电话录音，罗警官一侧有轻微电流声]',...rec.lines.map(line=>{const row=mmss(t)+'　'+line.who+'：'+line.text;t+=Sound.estimate(line.text)+(line.delay||0)+600;return row;})];
}
function photoHTML(photo){
  return typeof photoView==='function'?photoView(photo):'<img alt="'+esc(photo.title)+'" src="'+esc(photo.src)+'">';
}
function note(body='',photo=''){
  noteDraft={body,photo:String(photo)};
  go('notes');
}
function validURL(value){
  try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)?url.href:'';}
  catch{return '';}
}
function addPhoto(photo){
  state.photos.push(photo);save();
  return state.photos.length-1;
}
function readScreenshot(file){
  return new Promise(resolve=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>resolve('');
    reader.readAsDataURL(file);
  });
}
document.addEventListener('paste',async e=>{
  const form=$('note-form');
  const file=[...(e.clipboardData?.files||[])].find(item=>item.type.startsWith('image/'));
  if(!form||!file||file.size>1500000)return;
  e.preventDefault();
  const src=await readScreenshot(file);
  if(!src||page!=='notes')return;
  const photo=addPhoto({title:file.name||'截图',src});
  noteDraft={body:form.elements.body.value,link:form.elements.link.value,photo:String(photo)};
  render();
  $('note-form').elements.photo.value=String(photo);
});
document.addEventListener('click',e=>{
  const castSummary=e.target.closest('.whoiswho > summary');
  if(castSummary)castOpen=!castSummary.parentElement.open;
  const target=e.target.closest('button[data-a]');
  if(!target)return;
  const {a,v}=target.dataset;
  if(state.ring&&!['answer','reject'].includes(a))return;
  if(state.call&&!['callchoice','mic','mute','speaker'].includes(a))return;
  if(['welcome','demo'].includes(page)&&!['start','demo','back'].includes(a))return;
  if(state.intro&&!state.intro.opened&&['lock','black'].includes(page)&&a!=='intro-open')return;
  switch(a){
    case 'start':
      enableSystemBack();
      state.started=Date.now();
      state.intro={opened:0,first:false,readChen:false};
      introStage='black';
      try{audio=new AudioContext();audio.resume().catch(()=>{});}catch{}
      go('black','',false);refresh();break;
    case 'intro-open':
      if(introStage!=='notice'||state.intro.opened)return;
      state.intro.opened=Date.now();
      state.chats.chen??=[];
      introStage='unlock';
      go('chat','',false);
      openThread('chen');break;
    case 'demo':go('demo');break;
    case 'home':path=[];go('home','',false);save();break;
    case 'back':back();break;
    case 'recent':overlay=overlay==='recent'?'':'recent';toast=null;render();break;
    case 'shade':overlay=overlay==='shade'?'':'shade';toast=null;render();break;
    case 'notice':{
      const item=state.notifications.find(msg=>msg.id===v);
      if(!item)return;
      if(item.who==='mail')openMail(item.mail||'main');
      else if(item.who==='sms')openApp('sms');
      else openThread(item.who);
      break;
    }
    case 'app':openApp(v);break;
    case 'resumeapp':go(...appLocations[v]);break;
    case 'profile':overlay='profile:'+v;render();break;
    case 'thread':openThread(v);break;
    case 'folder':mailFolder=v;go('mail',v,false);break;
    case 'readmail':openMail(v);break;
    case 'download':
      if(!state.attachDownloaded[v]){state.downloads[v]=Date.now()+2200;refresh();}
      break;
    case 'receive':{
      const [id,source]=v.split('|');
      receive(id,source);refresh();break;
    }
    case 'doc':
      if(state.files.includes(v)||(v==='signed'&&state.readMail.includes('sent'))){openTrigger();go('doc',v);save();}
      break;
    case 'say':send(detail,story.replies[detail].find(row=>row[0]===v)[1],v);break;
    case 'forward':overlay='forward';render();break;
    case 'light':hint(v+'暂未开放');break;
    case 'emoji':{
      const editor=$('chat-form')?.elements.body;
      if(editor&&!editor.disabled){editor.value+='🙂';editor.focus();}
      break;
    }
    case 'chat-captures':go('gallery');break;
    case 'chat-mic':chatVoice();break;
    case 'mute':callMuted=!callMuted;if(callMuted)Sound.stop();render();break;
    case 'speaker':callSpeaker=!callSpeaker;render();break;
    case 'sendfile':send(detail,'','',v);break;
    case 'send-signed':
      if(!state.chats.gu)return;
      openThread('gu');
      send('gu','','signed','signed');break;
    case 'apply':if(state.routes?.named)return;(state.routes??={}).named=true;unlockMail('old');refresh();break;
    case 'voice':
      state.voicePlayed=true;refresh();
      playLines('voice-text',[{text:story.voice[2],speaker:'周临',phone:false,length:story.voice[1]*1000}]);break;
    case 'callback':startCallback();break;
    case 'care-close':overlay='';render();break;
    case 'zhoutext':
      state.zhouText=!state.zhouText;state.voicePlayed=true;
      if(!state.voiceHeard){state.voiceHeard=true;state.notes.push({body:'22:29 未回复的语音'});}
      refresh();break;
    case 'save-excerpt':download('assets/voice/edge/excerpt-full.mp3','通话摘录.mp3');break;
    case 'save-zhou':download('assets/voice/edge/zhou-voice-2229.mp3','周临的语音.mp3');break;
    case 'answer':finishRing(true);break;
    case 'reject':finishRing(false);break;
    case 'callchoice':answerCall(Number(v));break;
    case 'mic':voiceInput();break;
    case 'recording':go('recording',v);break;
    case 'replay':playLines('record-text',state.recordings[v].lines.map(line=>({...line,phone:line.who==='罗警官'})));break;
    case 'play-excerpt':playLines('excerpt-text',story.docs.audio[1].split('\n').map(row=>{const [who,text]=row.split('：');return {who,text,phone:true};}));break;
    case 'music':Sound.toggleMusic();render();break;
    case 'qqgroup':go('qqgroup');break;
    case 'viewphoto':go('capture',v);break;
    case 'photo-pin':note(state.photos[v].title,v);break;
    case 'photo-save':download(state.photos[v].src,state.photos[v].title+'.jpg');break;
    case 'photo-original':{const src=story.downloads[v]||story.docs[v][2],ext=src.slice(src.lastIndexOf('.')),title=story.docs[v][0];download(src,title.endsWith(ext)?title:title.replace(/\.pdf$/,'')+ext);break;}
    case 'zoom':media.zoom=!media.zoom;render();break;
    case 'playmedia':
      if(media.position>=story.docs[detail][3])media.position=0;
      media.start=media.start?0:Date.now();render();break;
    case 'step':media.start=0;media.position=Math.max(0,Math.min(story.docs[detail][3],media.position+Number(v)/25));render();break;
    case 'capture':
    case 'save-frame':{
      const photo=capture();
      if(!photo)break;
      if(a==='capture'){const id=addPhoto(photo);go('capture',id);}
      else download(photo.src,photo.title+'.jpg');
      break;
    }
    case 'pin':{
      const photo=capture();
      note(story.docs[v][0],photo?addPhoto(photo):'');break;
    }
    case 'export-doc':{
      const [title,body]=story.docs[v];
      if(story.downloads[v])download(story.downloads[v],title.endsWith('.pdf')?title:title+'.pdf');
      else saveBlob(title+'\n\n'+body,title+'.txt','text/plain;charset=utf-8');
      break;
    }
    case 'export':saveBlob(JSON.stringify(state,null,2),'末班车之后-存档.json','application/json');break;
  }
});

document.addEventListener('input',e=>{
  if(e.target.id==='chat-search')filterChats(e.target.value);
  if(e.target.id==='seek'){media.position=Number(e.target.value);if(media.start)media.start=Date.now();}
});
document.addEventListener('toggle',e=>{
  if(e.target.classList.contains('suggestions')&&e.target.isConnected)replyOpen=e.target.open;
},true);
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const form=e.target, fields=new FormData(form);
  if(form.id==='chat-form')send(detail,fields.get('body').trim());
  if(form.id==='call-form'){
    form.elements.body.value='';
    answerCall(null,fields.get('body').trim());
  }
  if(form.id==='search-form'){
    const query=fields.get('query').trim();
    if(query)window.open(validURL(query)||'https://www.google.com/search?q='+encodeURIComponent(query),'_blank','noopener,noreferrer');
  }
  if(form.id==='note-form'){
    const body=fields.get('body').trim(), link=validURL(fields.get('link').trim());
    const upload=fields.get('upload');
    let photo=fields.get('photo')===''?undefined:Number(fields.get('photo'));
    if(upload.size&&upload.type.startsWith('image/')&&upload.size<=1500000){
      const src=await readScreenshot(upload);
      if(src)photo=addPhoto({title:upload.name,src});
    }else if(upload.size){
      form.elements.upload.setCustomValidity('请选择 1.5 MB 以内的图片。');
      form.elements.upload.reportValidity();
      return;
    }
    if(body||link||photo!==undefined){state.notes.push({body,link,photo});noteDraft={};form.reset();refresh();}
  }
});
function importSave(data){
  if(data?.v===1){
    const migrated=initial();
    migrated.notes=Array.isArray(data.notes)?data.notes.map(item=>({body:String(item.body||''),link:validURL(item.source||'')})):[];
    return migrated;
  }
  if(data?.v!==2)throw new Error('版本不支持');
  const defaults=initial();
  for(const [field,value] of Object.entries(defaults)){
    if(Array.isArray(value)&&!Array.isArray(data[field]))throw new Error('存档结构不完整');
    if(value&&typeof value==='object'&&!Array.isArray(value)&&(!data[field]||typeof data[field]!=='object'))throw new Error('存档结构不完整');
  }
  data.files=data.files.filter(id=>Object.hasOwn(story.docs,id));
  data.mails=data.mails.filter(id=>Object.hasOwn(story.mails,id));
  data.photos=data.photos.map(photo=>({title:String(photo.title),src:/^data:image\/(?:png|jpeg|webp|gif|bmp);base64,/i.test(photo.src)?photo.src:''}));
  data.notes=data.notes.map(item=>({...item,link:validURL(item.link)}));
  return {...defaults,...data};
}
document.addEventListener('change',async e=>{
  if(e.target.name==='upload')e.target.setCustomValidity('');
  if(e.target.id!=='import'||!e.target.files[0])return;
  const before=state;
  try{
    state=importSave(JSON.parse(await e.target.files[0].text()));
    go(state.started?'lock':'welcome','',false);
    path=[];refresh();
  }catch{
    state=before;
    if($('save-message'))$('save-message').textContent='无法导入，请选择有效的游戏存档。';
  }
});
let gesture;
$('phone').addEventListener('touchstart',e=>{
  const touch=e.changedTouches[0];
  gesture={x:touch.clientX,y:touch.clientY,id:e.target.closest('.notification')?.dataset.v,top:Boolean(e.target.closest('#status'))};
},{passive:true});
$('phone').addEventListener('touchend',e=>{
  if(!gesture||state.ring||state.call||!state.started)return;
  if(state.intro&&!state.intro.opened){gesture=null;return;}
  const touch=e.changedTouches[0], x=touch.clientX-gesture.x,y=touch.clientY-gesture.y;
  if(gesture.id&&Math.abs(x)>65&&Math.abs(x)>Math.abs(y)){
    state.notifications=state.notifications.filter(item=>item.id!==gesture.id);
    toast=null;refresh();
  }else if(gesture.top&&y>50){overlay='shade';render();}
  else if(page==='lock'&&y< -65&&!gesture.id&&$('screen').scrollHeight<=$('screen').clientHeight){go('home');}
  else if(gesture.x<24&&x>72&&Math.abs(y)<50&&page!=='lock'){back();}
  gesture=null;
},{passive:true});
let lastRing=0;
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!state.ring&&!state.call&&page!=='welcome'&&!(state.intro&&!state.intro.opened)){e.preventDefault();back();}
  if(e.key==='Enter'&&!e.shiftKey&&e.target.matches('#chat-form textarea')&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit();}
});
$('screen').addEventListener('dblclick',e=>{
  if(e.target.matches('.frame img')&&['doc','capture'].includes(page)){
    media.zoom=!media.zoom;render();
  }
});
function enableSystemBack(){
  try{if(!history.state?.gameBack)history.pushState({gameBack:true},'');}catch{}
}
window.addEventListener('popstate',()=>{
  if(!state.started||page==='welcome')return;
  enableSystemBack();
  if(!state.call&&!state.ring&&!(state.intro&&!state.intro.opened))back();
});
if(state.started)enableSystemBack();
if(state.call&&!state.call.endAt){state.call.shown=true;state.call.endAt=Date.now();}
render();
setInterval(()=>{
  advance();
  const ringInterval=2800-350*state.calls.length;
  if(state.ring&&Date.now()-lastRing>ringInterval){ringTone();lastRing=Date.now();}
},50);
