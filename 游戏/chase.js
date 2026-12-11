'use strict';
// 追人：高伟带着附页原件坐地铁（剧情和固定答案见 data/chase.js）。
// 顾雨在微信里转来乘车记录、群里的照片和语音；玩家在“高伟的行程”页把出站的站名报给罗警官。
// 照片可以框选截取局部，交给玩家自己的 AI 去看；游戏只核对玩家填的结论。

const chaseIds = ['gw1','gw2','gw3'];
function chaseDoc(id){return chaseIds.includes(id);}
// 双击 index.html 打开时，浏览器不让画布导出本地图片；照片改用 assets/chase/photos.js 里的内嵌版本，框选截取才能导出。
if(typeof chasePhotos==='object')for(const id of chaseIds)if(chasePhotos[id])story.docs[id][2]=chasePhotos[id];

function chaseLive(){return Boolean(state.chase&&state.chase.start!==undefined&&!state.chase.over);}
function chaseLeft(){return story.chase.tries-(state.chase?.tries?.length||0);}
const chaseFill=(text,extra={})=>text.replace(/\{(\w+)\}/g,(_,k)=>k==='time'?state.time:extra[k]??'');

function chaseSay(text,tell=true){
  addChat('gu',text);
  if(tell&&!(page==='thread'&&detail==='gu'))notify('gu',text,state.time);
}
function chaseCardMsg(){
  addChat('gu','',state.time);
  state.chats.gu.at(-1).card='chase';
}

// 每 50 毫秒由 advance() 调一次。返回 true 表示要重画。
function chaseTick(now){
  if(!state.started||(state.ending&&state.ending.kind!=='open'))return false;
  const C=story.chase;
  let c=state.chase;
  if(!c){
    if(!(state.files.includes('p10')||state.files.includes('reg')))return false;
    state.chase={armAt:now+C.armDelay,step:0,tries:[],log:[],checks:{}};
    return true;
  }
  if(c.over)return false;
  if(c.start===undefined){
    if(now<c.armAt)return false;
    c.start=toMin(state.time);
    C.intro.forEach(([ms,text])=>state.pending.push({who:'gu',at:now+ms,text}));
    const last=C.intro.at(-1)[0];
    state.pending.push({who:'gu',at:now+last+2000,chaseCard:true});
    c.ready=now+last+3000;
    return true;
  }
  if(now<c.ready)return false;
  const step=C.steps[c.step];
  if(!step||toMin(state.time)<c.start+step.at)return false;
  c.step++;
  chaseStep(step);
  return true;
}

function chaseStep(step){
  const C=story.chase, c=state.chase;
  if(step.kind==='ride')chaseSay(chaseFill(step.text));
  if(step.kind==='photo'){
    chaseSay(step.lead,false);
    addChat('gu','',state.time,step.doc);
    chaseSay(step.after);
  }
  if(step.kind==='voice'){
    chaseSay(step.lead);
    addChat('gu','',state.time);
    state.chats.gu.at(-1).voice='gao';
  }
  if(step.log)c.log.push({time:state.time,text:step.log});
  if(step.kind!=='exit')return;
  c.over=true;
  chaseSay(chaseFill(C.exitText),!c.solved);
  c.log.push({time:state.time,text:'出站：'+C.station});
  if(c.solved){
    c.caught=true;
    event([0,state.time,'sms',C.caughtSms]);
    unlockMail('orig');
    state.pending.push({who:'gu',at:Date.now()+7000,text:C.caughtGu});
  }else{
    C.escaped.forEach((text,i)=>state.pending.push({who:'gu',at:Date.now()+2500+i*3500,text}));
  }
}

function chaseReport(raw){
  const C=story.chase, c=state.chase;
  const text=String(raw||'').trim().slice(0,40);
  if(!chaseLive()||c.solved||chaseLeft()<=0||!text)return;
  const clean=text.replace(/[站\s。．.，,、]/g,'');
  const entry={time:state.time,text};
  if(C.accept.test(clean)){c.solved=true;entry.reply=C.reported;entry.ok=true;}
  else entry.reply=c.tries.length+1>=C.tries?C.out:chaseFill(C.wrong,{station:text.replace(/站$/,''),left:C.tries-c.tries.length-1});
  c.tries.push(entry);
  refresh();
}

function chaseCheck(id,raw){
  const rule=story.chase.checks[id], c=state.chase;
  const text=String(raw||'').trim().slice(0,200);
  if(!rule||!c||!text||c.checks[id]?.ok)return;
  c.checks[id]={text,ok:rule.test.every(re=>re.test(text))};
  refresh();
}

// —— 画面 ——
function chasePage(){
  const C=story.chase, c=state.chase;
  if(!c||c.start===undefined)return bar('高伟的行程')+'<div class="pad">还没有消息。</div>';
  const log=c.log.map(item=>'<li><time>'+esc(item.time)+'</time><span>'+esc(item.text)+'</span></li>').join('');
  const checks=Object.entries(C.checks).filter(([id])=>state.chats.gu?.some(m=>m.file===id)).map(([id,rule])=>{
    const got=c.checks[id];
    return '<li>'+button(story.docs[id][0],'doc-chase',id,'link-button')+'<small>'+esc(rule.q)+'</small>'+(got?'<span class="'+(got.ok?'ok':'no')+'">'+esc(got.ok?rule.ok:'你填的：'+got.text+'。'+rule.no)+'</span>':'<span class="todo">打开照片，在下面填你看出来的。</span>')+'</li>';
  }).join('');
  const tries=c.tries.map(t=>'<li class="'+(t.ok?'ok':'')+'"><time>'+esc(t.time)+'</time><span>你报：'+esc(t.text)+'</span><small>'+esc(t.reply)+'</small></li>').join('');
  let tail;
  if(c.over)tail='<div class="chase-result '+(c.caught?'caught':'gone')+'">'+(c.caught?'<strong>拦下了</strong><span>罗警官把附页原件的复印件发到了你的邮箱，可以附进说明。</span>':'<strong>他出站走了</strong><span>少了一份原件，说明照样能写。</span>')+'</div>';
  else if(c.solved)tail='<div class="chase-result wait"><strong>已经报给罗警官</strong><span>等他出站。</span></div>';
  else if(chaseLeft()<=0)tail='<div class="chase-result gone"><strong>报不了了</strong><span>罗警官那边先撤了。</span></div>';
  else tail='<form id="chase-form" class="card stack chase-form"><label for="chase-station"><strong>他会在哪一站出站？</strong><small>报给罗警官，站里在出口拦人。还能报 '+chaseLeft()+' 次，出站以后就来不及了。</small></label><div class="row"><input id="chase-station" name="station" list="chase-stations" placeholder="站名" autocomplete="off" required maxlength="40"><button class="primary">报给罗警官</button></div><datalist id="chase-stations">'+C.stations.map(s=>'<option value="'+esc(s)+'">').join('')+'</datalist></form>';
  return bar('高伟的行程')+'<div class="pad stack chase">'+
    '<section class="card chase-head"><strong>顾雨转来的乘车记录和维保群消息</strong><small>公务乘车码只记进站和出站。照片可以框选截取，交给你自己的 AI 看；音频可以自己听，也可以转文字。</small></section>'+
    '<section class="card"><h3>动向</h3><ol class="chase-log">'+log+'</ol></section>'+
    (checks?'<section class="card"><h3>照片里看出来的</h3><ul class="chase-checks">'+checks+'</ul></section>':'')+
    (tries?'<section class="card"><h3>报给罗警官</h3><ul class="chase-tries">'+tries+'</ul></section>':'')+
    tail+'<small class="credits">'+esc(C.credits)+'</small></div>';
}
// 照片页下面：核对框和出处
function chaseDocExtra(id){
  if(!chaseDoc(id))return '';
  const rule=story.chase.checks[id], got=state.chase?.checks?.[id];
  const form=!rule?'':got?.ok?'<p class="chase-ok">'+esc(rule.ok)+'</p>':
    '<form id="check-form" class="card stack" data-v="'+id+'"><label for="check-text"><strong>'+esc(rule.q)+'</strong></label>'+(got?'<small class="chase-no">'+esc(rule.no)+'</small>':'')+'<div class="row"><input id="check-text" name="text" placeholder="写你看出来的" required maxlength="200"><button class="primary">核对</button></div></form>';
  return form+(state.chase?button('回到高伟的行程','chase','','soft'):'')+'<small class="credits">'+esc(story.chase.credits)+'</small>';
}
// 微信里：行程卡片和高伟的语音
function chaseMessage(msg){
  if(msg.card==='chase')return '<button type="button" class="chase-card" data-a="chase">'+icon('compass')+'<span><strong>高伟的行程</strong><small>乘车记录 · 群消息 · 报给罗警官</small></span></button>';
  if(msg.voice==='gao'){
    const c=state.chase||{}, v=story.chase.voice;
    return '<div class="voice-line"><button class="bubble voice-bubble" type="button" data-a="chasevoice" aria-label="播放 '+v.length+' 秒语音">'+icon('wave')+'<span>'+v.length+'″</span></button>'+
      (!c.voicePlayed?'<span class="unread-dot" aria-label="未播放"></span>':'')+button('转文字','chasetext','','voice-tool')+button('保存','chasesave','','voice-tool')+'</div><div id="gvoice-text"></div>'+
      (c.transcribed?'<div class="transcript">'+v.transcript.map(line=>'<p>'+esc(line)+'</p>').join('')+'</div>':'');
  }
  return '';
}
function chasePreview(msg){
  if(msg.card==='chase')return '[行程] 高伟的行程';
  if(msg.voice)return '[语音]';
  return null;
}
// 主屏期限下面挂一条
function chasePill(){
  if(!chaseLive())return '';
  return '<button type="button" class="chase-pill" data-a="chase">高伟的行程 · '+(state.chase.solved?'已报站，等他出站':'还没报站')+' ›</button>';
}
// 结案单：另查
function chaseEnding(){
  const c=state.chase;
  if(!c||c.start===undefined)return [];
  if(c.caught)return [story.chase.caughtLine];
  if(c.over)return [story.chase.escapedLine];
  return [];
}

// —— 框选截取：在照片上拖一个框，存进相册 ——
let cropDrag=null;
function cropRect(img){
  // 图片按 object-fit 显示时，算出真正画出来的那块
  const box=img.getBoundingClientRect(), nw=img.naturalWidth, nh=img.naturalHeight;
  if(getComputedStyle(img).objectFit!=='contain')return {left:box.left,top:box.top,width:box.width,height:box.height};
  const scale=Math.min(box.width/nw,box.height/nh), w=nw*scale, h=nh*scale;
  return {left:box.left+(box.width-w)/2,top:box.top+(box.height-h)/2,width:w,height:h};
}
document.addEventListener('pointerdown',e=>{
  if(!media.crop||page!=='doc')return;
  const img=e.target.closest('.frame img');
  if(!img)return;
  e.preventDefault();
  const frame=img.closest('.frame');
  frame.setPointerCapture?.(e.pointerId);
  cropDrag={x:e.clientX,y:e.clientY,img,frame,box:document.createElement('div')};
  cropDrag.box.className='crop-box';
  frame.append(cropDrag.box);
});
document.addEventListener('pointermove',e=>{
  if(!cropDrag)return;
  const f=cropDrag.frame.getBoundingClientRect();
  const x1=Math.min(cropDrag.x,e.clientX),y1=Math.min(cropDrag.y,e.clientY);
  Object.assign(cropDrag.box.style,{left:(x1-f.left+cropDrag.frame.scrollLeft)+'px',top:(y1-f.top+cropDrag.frame.scrollTop)+'px',width:Math.abs(e.clientX-cropDrag.x)+'px',height:Math.abs(e.clientY-cropDrag.y)+'px'});
});
document.addEventListener('pointerup',e=>{
  if(!cropDrag)return;
  const {img,x,y}=cropDrag;cropDrag.box.remove();cropDrag=null;
  const r=cropRect(img);
  const fx=v=>Math.max(0,Math.min(1,(v-r.left)/r.width)), fy=v=>Math.max(0,Math.min(1,(v-r.top)/r.height));
  const a={x:fx(Math.min(x,e.clientX)),y:fy(Math.min(y,e.clientY))}, b={x:fx(Math.max(x,e.clientX)),y:fy(Math.max(y,e.clientY))};
  if(b.x-a.x<.02||b.y-a.y<.02){hint('框太小了，拖大一点');return;}
  const photo=cropPhoto(img,a.x,a.y,b.x-a.x,b.y-a.y);
  media.crop=false;lightMessage='';
  go('capture',addPhoto(photo));
});
function cropPhoto(img,x,y,w,h){
  const nw=img.naturalWidth, nh=img.naturalHeight;
  const sx=Math.round(x*nw), sy=Math.round(y*nh), sw=Math.max(1,Math.round(w*nw)), sh=Math.max(1,Math.round(h*nh));
  const scale=Math.min(1,1600/Math.max(sw,sh));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(sw*scale);canvas.height=Math.round(sh*scale);
  canvas.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
  const title=story.docs[detail][0]+' · 局部';
  try{return {title,src:canvas.toDataURL('image/jpeg',.9)};}
  // 浏览器不让导出（双击打开的本地图片）：记下框的位置，用样式显示这一块
  catch{return {title,src:img.getAttribute('src'),crop:[x,y,w,h],ratio:(w*nw)/(h*nh)};}
}
// 相册和截图页显示：有 crop 的用背景定位只显示那一块
function photoView(photo,cls=''){
  if(!photo.crop)return '<img class="'+cls+'" alt="'+esc(photo.title)+'" src="'+esc(photo.src)+'">';
  const [x,y,w,h]=photo.crop;
  const pos=(v,s)=>s>=1?0:v/(1-s)*100;
  return '<span class="crop-view '+cls+'" role="img" aria-label="'+esc(photo.title)+'" style="aspect-ratio:'+photo.ratio.toFixed(3)+';background-image:url(&quot;'+esc(photo.src)+'&quot;);background-size:'+(100/w).toFixed(2)+'% '+(100/h).toFixed(2)+'%;background-position:'+pos(x,w).toFixed(2)+'% '+pos(y,h).toFixed(2)+'%"></span>';
}

document.addEventListener('click',e=>{
  const target=e.target.closest('button[data-a]');
  if(!target||state.ring||state.call)return;
  const {a,v}=target.dataset;
  switch(a){
    case 'chase':if(state.chase?.start!==undefined)go('chase');break;
    case 'doc-chase':if(state.files.includes(v))go('doc',v);else hint('先在顾雨的聊天里点开这张照片');break;
    case 'cropmode':media.crop=!media.crop;render();if(media.crop)hint('在照片上拖一个框');break;
    case 'chasevoice':{
      const v=story.chase.voice;
      state.chase.voicePlayed=true;refresh();
      playLines('gvoice-text',[{text:v.text,speaker:v.who,hide:true}]);
      break;
    }
    case 'chasetext':state.chase.transcribed=!state.chase.transcribed;refresh();break;
    case 'chasesave':download('assets/voice/edge/gao-chase.mp3','高伟的语音.mp3');break;
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='chase-form'){e.preventDefault();chaseReport(new FormData(e.target).get('station'));}
  if(e.target.id==='check-form'){e.preventDefault();chaseCheck(e.target.dataset.v,new FormData(e.target).get('text'));}
});
