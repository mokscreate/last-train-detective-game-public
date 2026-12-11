'use strict';

const iconPaths = {
  back:'M15 18l-6-6 6-6', more:'M4 12h.1m7.9 0h.1m7.9 0h.1', plus:'M12 5v14M5 12h14', search:'M21 21l-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  chat:'M20 11a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 14-4ZM8 11h.1m3.9 0h.1m3.9 0h.1',
  people:'M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2h12ZM9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 1h5m-5 4h5',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-6-4-2 6-6 2 2-6 6-2Z',
  user:'M19 21v-2a5 5 0 0 0-5-5h-4a5 5 0 0 0-5 5v2m11-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  smile:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM8 10h.1m7.9 0h.1M8 14q4 5 8 0', file:'M3 7V5h6l2 2h10v12H3V7Z',
  scissors:'M6 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6Zm0 14a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM8 7l12 13M8 17 20 4',
  mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0Zm-3 7a6 6 0 0 0 12 0m-6 6v4m-3 0h6',
  phone:'m5 3 4 1 2 5-3 2c1 3 2 4 5 5l2-3 5 2 1 4c-1 2-4 2-6 1C9 18 6 15 4 9 3 7 3 4 5 3Z',
  speaker:'M3 9v6h4l5 4V5L7 9H3m12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
  mute:'M3 9v6h4l5 4V5L7 9H3m12 0 6 6m0-6-6 6',
  mail:'M3 5h18v14H3Zm0 1 9 7 9-7', sent:'M22 3l-8 18-4-8-8-4 20-6ZM10 13l12-10',
  home:'m3 11 9-8 9 8m-2-2v12h-5v-6h-4v6H5V9', recent:'M5 5h14v14H5Z',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6 2 3 3-1 3 3-1 3 3 2-3 2 1 3-3 3-3-1-2 3-2-3-3 1-3-3 1-3-3-2 3-2-1-3 3-3 3 1 2-3Z',
  play:'m8 4 12 8-12 8Z', pause:'M9 5v14m6-14v14', previous:'M6 5v14m13-14-10 7 10 7Z', next:'M18 5v14M5 5l10 7-10 7Z',
  zoom:'M21 21l-5-5m2-4a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-9 0h6m-3-3v6',
  camera:'M3 7h5l2-3h4l2 3h5v13H3Zm13 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', note:'M5 3h14v18H5Zm3 5h8m-8 4h8m-8 4h5',
  bell:'M6 9a6 6 0 0 1 12 0v4l2 4H4l2-4V9Zm4 11h4',
  bellOff:'M4 4l16 16M9 5a6 6 0 0 1 9 5v3m-11-6c-1 2-1 4-1 6l-2 4h12m-6 3h4',
  wave:'M4 10v4m4-7v10m4-14v18m4-13v8m4-6v4', document:'M5 3h9l5 5v13H5Zm9 0v6h5M8 13h8m-8 4h6'
};
const appImages = {chat:'desktop-icon-chat.png',qq:'desktop-icon-qq.png',mail:'desktop-icon-mail.png',browser:'desktop-icon-browser.png',files:'desktop-icon-files.png',phone:'dock-phone.svg',sms:'dock-sms.svg',gallery:'dock-gallery.svg'};
const sizes = {report:'166 KB',pack:'149 KB',photo:'492 KB',slip:'233 KB',ledger:'384 KB',receipt:'243 KB',p8:'241 KB',p9:'240 KB',p10:'244 KB',reg:'18 KB',xuchat:'6 KB',signed:'2 KB',orig:'1.2 MB',gw1:'95 KB',gw2:'205 KB',gw3:'198 KB'};
function icon(id){
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+iconPaths[id]+'"/></svg>';
}
function iconButton(id,label,action,value='',cls=''){
  return '<button type="button" class="icon-button '+cls+'" data-a="'+action+'" data-v="'+esc(value)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+icon(id)+'</button>';
}
function iconImage(id){
  return '<img src="assets/'+appImages[id]+'" alt="" draggable="false" width="96" height="96">';
}
function launcher(ids,cls){
  return '<div class="'+cls+'">'+ids.map(id=>{
    // 免打扰的群不计数，只在没有别的未读时挂一个小红点（和微信一样）
    const count=id==='chat'?state.unread.chat+state.unread.voice:state.unread[id];
    const mark=count?badge(count):id==='chat'&&state.unread.group?'<span class="badge dot-badge" aria-label="群消息未读"></span>':'';
    return '<button type="button" class="appicon" data-a="app" data-v="'+id+'"><span class="app-art">'+iconImage(id)+mark+'</span><span>'+labels[id]+'</span></button>';
  }).join('')+'</div>';
}
// 紧迫感：知道要交说明以后，锁屏和主屏的时钟下面一直挂着期限和未读数。
function deadline(){
  if(state.ending&&state.ending.kind!=='open')return '';
  const known=state.callAnswered||state.mailOpened||state.sms.length;
  const unread=state.unread.chat+state.unread.mail+state.unread.sms+state.unread.phone+state.unread.voice;
  if(!known&&!unread)return '';
  // 离罗警官要说明的时间（story.clock.deadline）还有多久
  const left=toMin(story.clock.deadline)-toMin(state.time);
  const remain=state.statement?'':left>0?'还剩 '+(left>=60?Math.floor(left/60)+' 小时'+(left%60?' '+left%60+' 分':''):left+' 分钟'):'已过 '+story.clock.deadline;
  const urgent=!state.statement&&left<=120;
  const sub=[remain,known&&unread?unread+' 条未读':''].filter(Boolean).join(' · ');
  return '<div class="deadline'+(urgent?' urgent':'')+'" role="status">'+(known?'<span><b>'+story.clock.deadline+' 前</b>交 22:43 签收的说明</span>':'<span><b>'+unread+'</b> 条未读消息</span>')+(known&&sub?'<small>'+sub+'</small>':'')+'</div>'+(typeof chasePill==='function'?chasePill():'');
}
function phoneHome(){
  return '<section class="home launcher-page"><div class="clock"><strong>'+state.time+'</strong><span>12月9日 星期三</span>'+deadline()+'</div>'+
    launcher(['chat','qq','mail','browser','files'],'apps')+launcher(['phone','sms','gallery'],'dock')+'</section>';
}
function welcome(){
  return '<section class="welcome"><div class="welcome-copy"><h1>末班车之后</h1><p>昨晚，有人在站台上倒下了。<br>一份文件上，22:43 的签收写着你的名字。<br>今天之内，你得对警察和主管说清楚那是什么。<br>带上你自己的 AI，从手机里的消息查起。</p>'+button('开始','start','','primary')+'</div></section>';
}
function lockScreen(){
  const opening=state.intro&&!state.intro.opened;
  const notice=opening ? (introStage==='notice'?'<button type="button" class="notification intro-notice" data-a="intro-open">'+iconImage('chat')+'<span class="notice-copy"><strong>微信</strong><span>你有一条新消息</span></span><time>现在</time></button>':'') :
    state.notifications.slice(-2).reverse().map(item=>notification(item)).join('');
  return '<section class="lock '+(opening?'intro-lock':'')+'"><div class="clock"><strong>'+state.time+'</strong><span>12月9日 星期三</span>'+(opening?'':deadline())+'</div><div class="lock-notices">'+notice+'</div>'+
    (opening?'':button('轻触解锁','home','','unlock'))+'</section>';
}
function contentIcon(id){
  const [,,src,video]=story.docs[id];
  const picture=!video&&src&&!src.startsWith('assets/docs/');
  return '<span class="file-kind '+(video?'video':picture?'picture':'')+'">'+icon(video?'play':picture?'camera':'document')+'</span>';
}
function fileDetails(id){
  return sizes[id] || (story.docs[id][3]?'00:'+String(story.docs[id][3]).padStart(2,'0'):id==='audio'?'00:11':'文档');
}
function fileCard(id,action,status,value=id){
  const thumb=action==='doc'&&story.docs[id][2]&&page==='files'?'<img class="file-thumb" src="'+story.docs[id][2]+'" alt="">':contentIcon(id);
  return '<button type="button" class="attachment file-card" data-a="'+action+'" data-v="'+esc(value)+'">'+thumb+'<span class="file-label"><strong>'+esc(story.docs[id][0])+'</strong><small>'+fileDetails(id)+' · '+esc(status)+'</small></span>'+
    (action==='download'?'<span class="download-ring">'+icon('download')+'</span>':'')+'</button>';
}
function messageFile(msg){
  const id=msg.file, doc=story.docs[id];
  const received=msg.mine||state.sources[id]?.includes(msg.source);
  const action=received?'doc':'receive';
  const value=received?id:id+'|'+msg.source;
  if(doc[2]&&!doc[2].startsWith('assets/docs/')){
    return '<button type="button" class="message-media" data-a="'+action+'" data-v="'+value+'"><img src="'+doc[2]+'" alt="'+esc(doc[0])+'">'+
      (doc[3]?'<span class="media-glyph">'+icon('play')+'</span><span class="media-length">'+fileDetails(id)+'</span>':'')+
      (!received?'<span class="media-receive">点击接收</span>':'')+'</button>';
  }
  return fileCard(id,action,msg.mine?'已发送':received?'已接收，点击打开':'点击接收',value);
}
function wechat(){
  const current=page==='thread'?detail:'';
  const people=['chen','group','gu','tang','xu','zhou'].filter(id=>state.chats[id]||id==='zhou');
  const rows=people.map(id=>{
    const last=state.chats[id]?.at(-1);
    const unread=id==='zhou'?state.unread.voice:state.newChat[id]||0;
    const muted=id==='group';
    // 列表预览照微信：文件写“[文件] 文件名”，群聊带发言人，免打扰群有未读时前面加“[n条]”
    let preview=id==='zhou'?'[语音]':last?msgPreview(last):'';
    if(muted&&last&&!last.mine&&last.sender)preview=last.sender+': '+preview;
    if(muted&&unread)preview='['+(unread>99?'99+':unread)+'条] '+preview;
    const mark=!unread?'':muted?'<span class="avatar-dot" aria-label="有未读"></span>':badge(unread);
    return '<button type="button" class="conversation-row '+(current===id?'selected':'')+(unread?' has-unread':'')+'" data-a="thread" data-v="'+id+'" '+(current===id?'aria-current="true"':'')+' aria-label="'+esc(name(id))+(unread?'，'+(muted?'有':unread+' 条')+'未读':'')+'"><span class="avatar contact-avatar" data-v="'+id+'">'+name(id)[0]+mark+'</span><span class="conversation-copy"><strong>'+esc(name(id))+'</strong><small>'+esc(preview)+'</small></span><span class="conversation-meta"><time>'+esc(last?listTime(last):id==='zhou'?'昨天':'')+'</time>'+
      (muted?icon('bellOff'):'')+'</span></button>';
  }).join('');
  const tabs=[['chat','微信'],['people','通讯录'],['compass','发现'],['user','我']];
  const tabButton=([id,label])=>'<button type="button" class="'+(id==='chat'?'chosen':'')+'" data-a="'+(id==='chat'?'app':'light')+'" data-v="'+(id==='chat'?'chat':label)+'" aria-label="'+label+'">'+icon(id)+'<span>'+label+'</span></button>';
  const tools='<label class="wechat-search">'+icon('search')+'<input id="chat-search" placeholder="搜索" aria-label="搜索会话"></label>'+iconButton('plus','更多','light','更多');
  const sidebar='<aside class="wx-rail">'+avatar('player')+'<div>'+tabs.map(tabButton).join('')+'</div></aside>';
  const conversations='<aside class="conversation-list"><header class="wx-list-header"><strong>微信</strong><div>'+tools+'</div></header><div class="conversation-rows">'+castPanel()+rows+'</div><nav class="wx-tabs" aria-label="微信标签">'+tabs.map(tabButton).join('')+'</nav></aside>';
  return '<section class="wechat '+(current?'has-thread':'')+'">'+sidebar+conversations+(current?chatDetail(current):'<section class="chat-empty">'+icon('chat')+'<span>选择一个会话</span></section>')+'</section>';
}
// 消息的预览文字与时间标签
function msgPreview(msg){
  const special=typeof chasePreview==='function'?chasePreview(msg):null;
  if(special)return special;
  if(!msg.file)return msg.body||'';
  const doc=story.docs[msg.file];
  if(doc[3])return '[视频]';
  if(doc[2]&&!doc[2].startsWith('assets/docs/'))return '[图片]';
  return '[文件] '+doc[0];
}
// 昨天的消息（时间晚于收到时的钟点）在列表里写“昨天”，在会话里写“昨天 21:50”
function listTime(msg){return msg.yesterday?'昨天 '+msg.time:msg.time;}
function msgMinutes(msg){return toMin(msg.time)+(msg.yesterday?0:1440);}
// 群里的发言人：认识的人用他们的头像，其他同事用灰色字头像
function senderAvatar(sender=''){
  const id=Object.keys(story.people).find(key=>story.people[key][0]===sender);
  return id?avatar(id):'<span class="avatar group-member" aria-hidden="true">'+esc(sender.slice(0,1)||'群')+'</span>';
}
let castOpen=null;
function castList(){
  return '<div class="cast-rows">'+story.cast.map(([who,line])=>'<p><b>'+esc(who)+'</b><span>'+esc(line)+'</span></p>').join('')+'</div>';
}
function castPanel(){
  const fresh=!Object.values(state.chats).some(log=>log.some(msg=>msg.mine))&&!Object.keys(state.asked||{}).length;
  return '<details class="whoiswho" '+((castOpen??fresh)?'open':'')+'><summary>人物关系：谁是谁</summary>'+castList()+'</details>';
}
function chatDetail(who){
  const opening=who==='chen'&&state.intro?.opened&&!state.intro.first;
  const pending=opening||state.pending.some(job=>job.who===who&&job.reply);
  // 时间条照微信：第一条和与上一条隔了 5 分钟以上才显示
  let previous=null;
  const messages=(state.chats[who]||[]).map(msg=>{
    const group=who==='group';
    const showTime=previous===null||msgMinutes(msg)-previous>=5;
    previous=msgMinutes(msg);
    const special=(msg.card||msg.voice)&&typeof chaseMessage==='function';
    const body=msg.file?messageFile(msg):special?chaseMessage(msg):para(msg.body);
    return (showTime?'<time class="conversation-time">'+(msg.yesterday?'昨天 ':'')+esc(msg.time)+'</time>':'')+'<div class="msg '+(msg.mine?'mine':'')+'">'+
      (msg.mine?'':group?senderAvatar(msg.sender):avatar(who))+'<div class="message-content">'+(group?'<small>'+esc(msg.sender||name(who))+'</small>':'')+(msg.voice?body:'<div class="bubble '+(msg.file||msg.card?'media-bubble':'')+'">'+body+'</div>')+'</div>'+
      (msg.mine?avatar('player'):'')+'</div>';
  }).join('');
  const voice=who==='zhou'?'<time class="conversation-time">昨天 '+story.voice[0]+'</time><div class="msg">'+avatar(who)+'<div class="message-content"><div class="voice-line"><button class="bubble voice-bubble" type="button" data-a="voice" aria-label="播放 8 秒语音">'+icon('wave')+'<span>8″</span></button>'+
    (!state.voicePlayed?'<span class="unread-dot" aria-label="未播放"></span>':'')+button('转文字','zhoutext','','voice-tool')+button('保存','save-zhou','','voice-tool')+'</div><div id="voice-text"></div>'+(state.zhouText?'<div class="transcript">'+story.transcripts.zhou.map(line=>'<p>'+esc(line)+'</p>').join('')+'</div>':'')+'</div></div>':'';
  const allowed=story.replies[who]&&!(who==='chen'&&state.chenRefused);
  const started=(state.chats[who]||[]).some(msg=>msg.mine);
  const rowsNow=allowed?chipSet(who,started).map(id=>story.replies[who].find(row=>row[0]===id)).filter(Boolean):[];
  const hidden=row=>(row[0]==='exit'&&state.chenExit)||(who==='gu'&&row[0]==='apply'&&state.routes?.named)||(who==='gu'&&row[0]==='third'&&(state.routes?.third||!state.files.includes('receipt')));
  const choices=allowed?rowsNow.filter(row=>row&&row[1]&&!hidden(row)).map(row=>button(row[1],'say',row[0],'reply-chip',pending)).join(''):'';
  const composer=allowed?'<form class="compose" id="chat-form"><details class="suggestions" '+(replyOpen?'open':'')+'><summary>想说的话</summary><div class="choices">'+choices+'</div></details><div class="compose-panel"><textarea name="body" aria-label="输入消息" placeholder="输入消息" rows="2" maxlength="1000" '+(pending?'disabled':'')+'></textarea><div class="compose-actions"><div>'+
    iconButton('smile','表情','emoji')+iconButton('file','文件','forward')+iconButton('scissors','截图','chat-captures')+iconButton('mic','语音输入','chat-mic')+'</div><button class="wx-send" '+(pending?'disabled':'')+'>发送</button></div></div></form>':'';
  return '<section class="chatview '+(opening?'opening-thread':'')+'"><header class="wx-title">'+iconButton('back','返回','back','','wx-back')+'<div><strong>'+esc(name(who))+'</strong>'+
    (pending?'<small role="status">对方正在输入…</small>':state.npc?.[who]?.offlineUntil>Date.now()?'<small role="status">对方暂时没有回应</small>':'')+'</div>'+iconButton('more','会话资料','profile',who)+'</header><div class="chatlog" role="log" aria-label="聊天记录">'+messages+voice+(pending?'<div class="msg typing-row">'+avatar(who)+'<div class="message-content"><div class="bubble typing-bubble" aria-label="对方正在输入"><i></i><i></i><i></i></div></div></div>':'')+'</div>'+composer+'</section>';
}
function chipSet(who,started){
  const asked=state.asked?.[who]||[];
  const used=id=>asked.includes(id);
  const take=(pool,fill=[])=>[...pool,...fill].filter((id,i,all)=>all.indexOf(id)===i).slice(0,3);
  if(!started){
    return {chen:['o_what','o_xu','later'],gu:['o_yes','o_what','later'],tang:['o_what','o_who','later'],xu:['o_yes','o_no','later']}[who]||[];
  }
  if(who==='chen'){
    const pool=used('video')?['promise','ledger','exit']:used('witness')?['video','ledger','shift']:['where','witness','later'];
    return take(pool.filter(id=>!used(id)&&!(id==='exit'&&state.chenExit)),['ledger','shift','where','later'].filter(id=>!used(id)));
  }
  if(who==='gu'){
    const pool=[!state.routes?.named&&'apply',!state.routes?.third&&state.files.includes('receipt')&&'third',!used('old')&&'old','later'].filter(Boolean);
    return take(pool);
  }
  if(who==='tang'){
    return take(['receipt',used('receipt')&&!state.files.includes('audio')&&'audio','seen','later'].filter(id=>id&&(id==='audio'||!used(id))),['later']);
  }
  if(who==='xu'){
    return take(['review',!used('report')&&'report','later'].filter(Boolean));
  }
  return [];
}
let replyOpen=true;
let mailFolder='';
function mailWorkspace(){
  const sent=mailFolder==='sent';
  const current=page==='mailitem'?detail:'';
  const folders=[['','收件箱','mail'],['sent','已发送','sent']];
  const compose=canCompose()?'<button type="button" class="compose-button" data-a="compose">'+icon('plus')+'<span>写邮件</span></button>':'';
  // 手机上收件箱右下角的悬浮“写邮件”，和手机邮箱 App 一样
  const fab=canCompose()&&!current?'<button type="button" class="compose-fab" data-a="compose" aria-label="写邮件">'+icon('plus')+'<span>写邮件</span></button>':'';
  const folderLinks=folders.map(([id,name,glyph])=>'<button type="button" data-a="folder" data-v="'+id+'" class="'+(mailFolder===id?'active':'')+'">'+icon(glyph)+'<span>'+name+'</span>'+(id===''&&state.unread.mail?'<b>'+state.unread.mail+'</b>':'')+'</button>').join('');
  const mailRows=(sent?[...(state.statement?['statement']:[]),'sent']:[...state.mails].reverse()).map(id=>{
    const [sender,subject,time,body,attachments]=mailEntry(id);
    const unread=!['sent','statement'].includes(id)&&!state.readMail.includes(id);
    const who=sent?(id==='sent'?'许明':'罗警官'):sender;
    return '<button type="button" class="mail-row '+(id===current?'active':'')+(unread?' unread':'')+'" data-a="readmail" data-v="'+id+'" aria-label="'+(unread?'未读，':'')+esc(who+'：'+subject)+'"><span class="mail-person" data-v="'+esc(who)+'">'+who[0]+'</span><span class="mail-copy"><span class="mail-line"><strong>'+esc((sent?'发给 ':'')+who)+'</strong><time>'+esc(mailTime(id,time))+'</time></span><span class="mail-line"><b>'+esc(subject)+'</b>'+
    (attachments.length?'<span class="mail-clip" aria-label="有附件">'+icon('file')+attachments.length+'</span>':'')+'</span><small>'+esc(body.replace(/\s+/g,' '))+'</small></span></button>';
  }).join('');
  return '<section class="mailbox '+(current?'has-mail':'')+'"><aside class="mail-folders"><h2>项目邮箱</h2>'+compose+folderLinks+'</aside><section class="mail-inbox"><header class="mail-heading"><h2>'+ (sent?'已发送':'收件箱')+'</h2>'+compose+'<nav>'+folderLinks+'</nav></header>'+
    (mailRows||'<div class="mail-blank">'+icon('mail')+'<span>'+(sent?'还没有发出的邮件':'收件箱是空的')+'</span></div>')+'</section>'+(current?readMail():'<section class="mail-empty">'+icon('mail')+'<span>选择一封邮件</span></section>')+fab+'</section>';
}
// 邮件时间：收到时记下的钟点；没有记录的（旧存档）用原来的写法
function mailTime(id,time){
  const at=state.mailAt?.[id];
  if(id==='sent')return '昨天 22:43';
  if(id==='statement')return state.statement?.time||time;
  return at||time;
}
function mailContents(id){
  const [sender,subject,time0,body,attachments]=mailEntry(id);
  const time=mailTime(id,time0);
  const rows=attachments.map(ref=>{
    if(state.attachDownloaded[ref])return fileCard(ref,'doc','已下载，点击打开');
    if(!state.downloads[ref])return fileCard(ref,'download','下载');
    const progress=Math.max(0,100-(state.downloads[ref]-Date.now())/22);
    return '<div class="attachment file-card">'+contentIcon(ref)+'<span class="file-label"><strong>'+esc(story.docs[ref][0])+'</strong><small>正在下载</small></span><progress class="progress-ring" id="dl-'+ref+'" value="'+progress+'" max="100" aria-label="下载进度"></progress></div>';
  });
  return '<article class="mail-reading"><header class="mail-reading-header">'+iconButton('back','返回','back')+'<h2>'+esc(subject)+'</h2></header><div class="mail-paper"><div class="mail-sender"><span class="mail-person" data-v="'+esc(sender)+'">'+sender[0]+'</span><div><b>'+esc(sender)+'</b><small>收件人：'+(id==='sent'?'许明':id==='statement'?'罗警官'+(state.statement?.cc?'；抄送：许明':''):'林知远')+'</small></div><time>'+time+'</time></div>'+
    (rows.length?'<div class="mail-attachments"><small class="mail-attach-head">'+icon('file')+rows.length+' 个附件'+(attachments.some(r=>!state.attachDownloaded[r])?'　·　点击下载':'')+'</small>'+rows.join('')+'</div>':'')+para(body)+(id==='main'&&canCompose()?button('写说明给罗警官','compose','','soft'):'')+(id==='sent'?button('转发给顾雨','send-signed','','soft'):'')+(id==='apply'&&!state.routes?.named?button('署名提交申请','apply','','primary'):'')+(id==='luo'&&state.ending?button('查看结案单','ending','','primary'):'')+'</div></article>';
}
function incomingCall(){
  const attempt=state.calls.filter(call=>!call.answered).length;
  return '<section class="ring" role="dialog" aria-modal="true" aria-label="来电"><div class="ring-head"><div class="caller">'+icon('user')+'</div><h2>'+esc(state.ring.body)+'</h2><p class="masked-number">021 · •••• ••••</p><p>'+
    (attempt?'再次来电 · 第 '+(attempt+1)+' 次':'上海座机来电')+'</p></div><div class="call-actions">'+
    '<div>'+iconButton('phone','拒接','reject','','call-decline')+'<span>拒接</span></div>'+
    '<div>'+iconButton('phone','接听','answer','','call-answer')+'<span>接听</span></div></div></section>';
}
function phoneHistory(){
  let recording=0;
  const entries=state.calls.map(call=>{
    if(call.answered&&state.recordings[recording]){
      const i=recording++;
      return list('罗警官','已接听 · 回放录音','recording',i,'<time>'+call.time+'</time>','<span class="history-icon">'+icon('wave')+'</span>');
    }
    return card('<div class="row"><span class="history-icon">'+icon('phone')+'</span><strong>'+(call.script==='recheck'?'罗警官':'未知号码')+'</strong><small>未接来电</small><time>'+call.time+'</time></div>'+((!state.callAnswered||state.recheckMissed)&&!state.ring&&!state.call?button('回电','callback','','soft'):''));
  });
  return bar('电话')+'<div class="pad stack phone-history"><h2>最近通话</h2>'+(entries.reverse().join('')||'<p>暂无通话</p>')+'</div>';
}
function callScreen(){
  const call=state.call, choices=callScript()[call.index][2];
  return '<section class="callbody" role="dialog" aria-modal="true" aria-label="正在通话"><div class="call-head"><div class="caller">'+icon('user')+'</div><h2>罗警官</h2><time id="call-timer">00:00</time>'+
    '<span class="record-mark">录音中</span><div class="call-actions"><div>'+iconButton('mute','静音','mute','',callMuted?'enabled':'')+'<span>静音</span></div><div>'+
    iconButton('speaker','免提','speaker','',callSpeaker?'enabled':'')+'<span>免提</span></div></div></div>'+
    '<div class="dialogue"><div class="caption" id="call-text"></div><div id="call-options" '+(call.extra||!choices?'hidden':'')+'><div class="stack">'+
    (choices||[]).map(([label],i)=>button(label,'callchoice',i,'soft')).join('')+'</div><form id="call-form" class="row"><input name="body" aria-label="打字回答" placeholder="打字回答" required maxlength="400">'+
    iconButton('mic','麦克风','mic','','soft')+'<button class="primary">回答</button></form><small id="mic-status"></small></div></div></section>';
}
function filterChats(query){
  const term=query.trim().toLowerCase();
  document.querySelectorAll('.conversation-row').forEach(row=>{row.hidden=Boolean(term&&!row.textContent.toLowerCase().includes(term));});
}
function hint(message){
  lightMessage=message;lightUntil=Date.now()+2000;render();
}
function chatVoice(){
  const API=window.SpeechRecognition||window.webkitSpeechRecognition;
  const editor=$('chat-form')?.elements.body;
  const fallback=()=>hint('麦克风不可用，请输入文字');
  if(!editor||editor.disabled||recognition)return;
  if(!API){fallback();return;}
  try{
    recognition=new API();
    recognition.lang='zh-CN';
    recognition.onresult=event=>{if(editor.isConnected)editor.value+=event.results[0][0].transcript;};
    recognition.onerror=fallback;
    recognition.onend=()=>{recognition=null;};
    recognition.start();
  }catch{recognition=null;fallback();}
}
