'use strict';
const by=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const fresh=()=>({v:1,started:false,files:['report','pack','v1','photo','signed'],log:{},notes:[],route:'',refused:false,result:'',checks:[]});
const key='last-train-demo-v1';
const storage={get(){try{return JSON.parse(localStorage.getItem(key));}catch{return null}},save(){try{localStorage.setItem(key,JSON.stringify(s));}catch{}}};
let s=storage.get()||fresh(), screen='desktop', person='chen', clock=0;
const labels={desktop:'桌面',mail:'邮件',chat:'微信',qq:'QQ',browser:'浏览器',files:'文件',notes:'笔记',case:'交接台',save:'存档'};
const icons={mail:'✉',chat:'●●',qq:'🐧',browser:'◎',files:'▰',notes:'≡',case:'▤',save:'▣'};
const running=new Set();
const shots={v1:new Image(),v2:new Image()};
for(const [id,shot] of Object.entries(shots)){
 shot.addEventListener('load',()=>{if(screen===id&&by('seek'))renderFrame(id,Number(by('seek').value));});
 shot.src=id==='v1'?'assets/station.png':'assets/station-east.png';
}
function shell(){
 by('nav').innerHTML=['chat','qq','browser','mail','files'].map(k=>'<button data-action="open" data-value="'+k+'" class="'+(screen===k?'selected':'')+'"><span aria-hidden="true" class="icon '+k+'">'+icons[k]+'</span>'+labels[k]+(k==='mail'&&!s.mailRead?'<span class="badge" aria-label="未读一封">1</span>':'')+'</button>').join('');
 by('tasks').innerHTML=[...running].map(k=>b(labels[k]||docs[k]?.[0]||'帮助','open',k,k===screen?'active':'')).join('');
 const isDesktop=screen==='desktop';
 by('window').hidden=isDesktop;
 by('monitor').classList.toggle('show-desktop',isDesktop);
 const recent=by('desktop-recent');
 recent.hidden=!isDesktop;
 if(isDesktop){
   recent.innerHTML='<h2>最近文件</h2><div class="recent-grid">'+
    desktopPreview('v1','assets/station.png','昨晚的站台录像')+
    desktopPreview('photo','assets/photo.png','交流照片')+'</div>';
 }
}
function desktopPreview(id,source,label){
 return '<button class="recent-file" data-action="open" data-value="'+id+'"><img src="'+source+'" alt=""><span>'+esc(label)+'</span></button>';
}
function openImagePreview(source,label){
 const viewer=by('image-viewer');
 viewer.querySelector('img').src=source;
 viewer.querySelector('img').alt=label;
 viewer.querySelector('strong').textContent=label;
 if(!viewer.open)viewer.showModal();
}
function closeWindow(){running.delete(screen);open('desktop');}
const names={chen:'陈师傅',gu:'顾雨',tang:'唐雯',xu:'许岑'};
const greeting={chen:'许主管给你发邮件了吧。你先看，我一会儿下班。',gu:'你问的是昨晚那份吗？我这边有好几个版本。你手上那份，底下有个编号，你看看在不在。',tang:'昨晚那个人？你想问哪个时间？',xu:'附件先看看。你认得那个签字吧？'};
const approved='但是当晚只有我一个人在值班。你说你不告诉别人，我信你。可这个事你不说也没用啊。他们来问我，说他怎么会有那段录像，你说我怎么回？那天的班就是我值的，我说是别人给的，他们能信吗？';
const docs={
 report:['初报','22:36 在 A 侧站台边发现周临。\n23:04 接到死亡确认。\n在送审人提供的乘车码账户下未检出对应行程。\n现场复核签收 22:43。暂按发现位置登记。'],
 pack:['检查报告 · 1–7','1　旧站巡检复查。现场记录分别归档。\n2　A 区情况见当班底单。\n3　B 区临时围挡是否处理，见复查记录。\n4　周临发起复查，项目附件另行签收。\n5　影像另存于交接批次。\n6　送审摘要：22:43 现场复核，林知远签收。\n7　附页列在原始归档目录。'],
 photo:['IMG_0421.jpg · 新加坡交流','出差同事回传。'],
 letter:['周临留下的便条','在旧版札袋里，和检查单放在一起。'],
 v1:['VID_2234 · 8 秒',''],v2:['22-36-东厅 · 14 秒',''],
 signed:['已收 1122-A','附件收到了。我明早再对一遍。林。\n\n22:43　操作：收件确认　批次：1122-A'],
 a:['A 侧当班底单','22:36，A 侧发现周临。当班人员看到时，人已经倒地。此前由同事陪同去 B 侧复查。'],
 call:['唐雯的接报条','22:31，周临来电，自述在 B 侧摔伤，拟前往 A 侧等候。联络人唐雯。'],
 pos:['点位登记','V1 从 B 侧持机，画面朝向 A 侧。V2 为 A 区东厅固定机位。'],
 old:['旧版附页 · 8–10','8　照片来源：新加坡交流。短片：沪西项目手机回传。分别归档。\n9　V1 在 B 侧持机，拍向 A 侧。V2 是东厅固定机位。A 侧为发现点。\n10　次日 08:20，许岑提交。将「收件确认」改列「现场复核」，三项附页移出。'],
 slip:['周临的检查单','21:50。B 侧站厅临时围挡仍松动。前轮标为已处理。请保留原记录。'],
 audio:['接报通话 · 文字工作样片','周临：我刚在 B 这儿摔了一下。我往 A 那边走，你到那儿等我，行不行？\n唐雯：你先别走了。喂，你听得见吗？']
};
const b=(text,action,value='',className='')=>'<button class="'+className+'" data-action="'+action+'" data-value="'+esc(value)+'">'+esc(text)+'</button>';
const p=text=>'<p>'+esc(text)+'</p>';
const has=id=>s.files.includes(id);
function add(...ids){s.files=[...new Set([...s.files,...ids])];storage.save()}
function notify(t){by('status').textContent=t}
function stop(){clearInterval(clock);clock=0}
function styleApp(c,id){
 if(id==='mail'||id==='signed'){
   const sent=id==='signed';
   const folder=sent?'已发送':'收件箱';
   const sender=sent?'林知远':'许岑';
   const subject=sent?'已收 1122-A':'昨晚的交接记录，今天核一下';
   const time=sent?'昨天 22:43':'今天 08:42';
   const text=sent?docs.signed[1]:'林知远，昨晚有个人在站台上倒了，后来确认是周临。初报写的是 22:43 已经做过现场复核，签收那栏是你的名字。你先看看是不是你签的，今天给我个回话。附件是现在这版。';
   const attachments=sent?[]:[['report','初报','文档','PDF'],['pack','检查报告 · 1–7','扫描件','PDF'],['photo','IMG_0421.jpg','图片','JPG'],['v1','VID_2234','8 秒录像','▶']];
   const chips=attachments.map(([ref,name,detail,type])=>'<button class="attachment" data-action="open" data-value="'+ref+'"><span class="attachment-icon">'+type+'</span><span><strong>'+name+'</strong><small>'+detail+'</small></span></button>').join('');
   c.innerHTML='<div class="mailbox"><div class="mail-tools"><strong>项目邮箱</strong><span>'+folder+'</span>'+(!sent?b('↶ 回复','person','xu'):'')+'</div><div class="mail-columns"><aside class="mail-folders" aria-label="邮箱文件夹">'+b('▤ 收件箱','open','mail',sent?'':'selected')+b('↗ 已发送','open','signed',sent?'selected':'')+'</aside><aside class="mail-list" aria-label="邮件列表"><div class="mail-list-header">'+folder+'</div><button class="mail-item" data-action="open" data-value="'+id+'" aria-current="true"><span class="mail-item-meta"><strong>'+sender+'</strong><time>'+time+'</time></span><span>'+subject+'</span><small>'+text.slice(0,24)+'</small></button></aside><section class="mail-reader"><h2>'+subject+'</h2><div class="mail-message"><div class="mail-sender"><span class="mail-avatar">'+sender[0]+'</span><div><b>'+sender+'</b><small>'+(sent?'收件人：许岑':'收件人：林知远')+'</small></div><time>'+time+'</time></div>'+(chips?'<div class="attachments" aria-label="附件">'+chips+'</div>':'')+p(text)+'</div></section></div></div>';
 }
 if(id==='chat'||id==='qq'){
   const contacts=c.firstElementChild;
   const layout=document.createElement('div');
   const reading=document.createElement('section');
   const list=document.createElement('aside');
   layout.className='app-layout messenger';reading.className='reading message-reading';list.className='app-list conversation-list';
   list.innerHTML='<div class="conversation-label">项目会话</div>'+people.map(id=>{
     const history=s.log[id]||[];
     const preview=(history.length?presentMessage(history.at(-1),id).reply:'')||greeting[id];
     return '<div class="contact '+(id===person?'selected':'')+'">'+avatarButton(id)+'<button class="contact-copy" data-action="person" data-value="'+id+'"><strong>'+esc(names[id])+'</strong><small>'+esc(preview)+'</small></button></div>';
   }).join('');
   contacts.remove();
   const heading=document.createElement('div');heading.className='message-header'; heading.innerHTML=avatarButton(person)+'<h2>'+esc(names[person])+'</h2>';
   reading.append(heading,...c.childNodes);
   const form=reading.querySelector('form'); form.classList.add('compose'); const editor=form.querySelector('textarea');editor.placeholder='输入消息';editor.value=drafts[person]?.text||'';form.elements.attachment.value=drafts[person]?.attachment||'';  reading.querySelector('.chat')?.prepend(Object.assign(document.createElement('time'),{className:'conversation-time',textContent:'今天 08:42'}));
   layout.append(list,reading);c.replaceChildren(layout); const history=reading.querySelector('.chat'); history.scrollTop=history.scrollHeight;
 }
}
function open(id){
 stop();screen=id;if(id==='mail'){s.mailRead=true;storage.save()}if(id!=='desktop')running.add(id);shell();by('title').textContent=labels[id]||docs[id]?.[0]||'帮助';
 const c=by('content'); c.classList.toggle('app',id==='mail'||id==='signed'||id==='chat'||id==='qq');
 if(id==='desktop')c.innerHTML='<h2>交接终端</h2>'+p('收件箱里有一封新邮件。')+b('打开邮件','open','mail','primary');

 if(id==='files')c.innerHTML=files(s.files);
 if(id==='chat')chat(c);
 if(id==='qq')chat(c);
 if(id==='browser')c.innerHTML='<form class="browser-search" action="https://www.google.com/search" method="get" target="_blank"><label>搜索网页 <input name="q" type="search" required placeholder="输入关键词"></label><button>在新标签页搜索</button></form>';
 if(id==='notes')c.innerHTML='<h2>调查笔记</h2><form id="note"><label>你的判断或待查问题<textarea required name="body"></textarea></label><label>来源（网址、时间或文件名） <input name="source"></label><button>保存笔记</button></form>'+s.notes.map((n,i)=>'<div class="card">'+p(n.body)+p(n.source)+b('移除','remove',i)+'</div>').join('');
 if(id==='case')review(c);
 if(id==='save')c.innerHTML='<h2>存档</h2>'+p('本浏览器会保存你的进度。也可导出文件，带到另一台设备。')+b('导出存档','save')+' <label>导入存档 <input id="import" type="file" accept=".json"></label>';
 if(id==='help')c.innerHTML=p('打开录像，播放后可暂停、逐帧或保存画面。把图片、原件或你自己的问题发给你的 AI。回到笔记保存你查到的来源。')+b('查看操作示范','open','v1');
 if(docs[id]&&id!=='signed'){if(['v1','v2'].includes(id))player(c,id);else if(['photo','letter'].includes(id))c.innerHTML='<img class="evidence-image" src="assets/'+id+'.png" alt="'+esc(docs[id][0])+'" data-action="zoom"><div class="row"><a href="assets/'+id+'.png" download>保存图片原件</a>'+b('记入笔记','pin',id)+'</div>'+p(docs[id][1]);else c.innerHTML=p(docs[id][1])+b('保存原件','download',id)+' '+b('记入笔记','pin',id)}
 styleApp(c,id); notify('');
}
function files(ids){return '<div class="row">'+ids.map(id=>b(docs[id][0],'open',id)).join('')+'</div>'}
const phrases={
 chen:[['我想问问昨晚，你当时在哪儿？','ask'],['那段录像能给我看看吗？','press'],['底单上记的是几点？','time'],['行，那我再去问问别人。','leave']],
 gu:[['你说的是哪份？我这边没看见编号。','clarify'],['有编号的那份找不到了，你那儿还有吗？','lost'],['好，我把昨晚那份发给你。','receipt','signed'],['这份少了几页，你那儿还能找到旧的吗？','old','signed']],
 tang:[['你接到他电话的时候几点？','call']],
 xu:[['我问一下，22:43 那条你是从哪儿抄进去的？','answer']]
};
const people=['chen','gu','tang','xu'];
const roles={chen:'站台值班员',gu:'项目档案联系人',tang:'值班联络员',xu:'项目主管'};
const sending=new Set();
const drafts={};
let messageAudio;
function avatarButton(id){
 return '<button type="button" class="avatar avatar-'+people.indexOf(id)+'" data-action="profile" data-value="'+id+'" aria-label="查看'+esc(names[id])+'的资料"></button>';
}
function fileMessage(id){
 if(!docs[id])return '';
 return '<button class="chat-file" data-action="open" data-value="'+id+'"><span aria-hidden="true">▤</span><span><strong>'+esc(docs[id][0])+'</strong><small>点击查看文件</small></span></button>';
}
function presentMessage(entry,who){
 if(who!=='gu'||entry.attachment)return entry;
 const previous={
   '核对收件记录（附 已收 1122-A）':['好，我把昨晚那份发给你。','signed'],
   '核旧版（附 已收 1122-A）':['这份少了几页，你那儿还能找到旧的吗？','signed']
 };
 const match=previous[entry.ask];
 const reply=entry.reply==='你这条是收件。你去交接台选一下怎么查，先别把这句记成你到过现场。'
   ?'收到了。我看一下啊……你签的是收件吧？这儿明明写着呢。我不知道他们怎么写成你到过现场了。你要查东厅那段，在交接台留个申请，我帮你找。':entry.reply;
 return match?{...entry,ask:match[0],attachment:match[1],reply}:{...entry,reply};
}
function chat(c){
 const history=(s.log[person]||[]).map(entry=>presentMessage(entry,person));
 c.innerHTML='<div class="row">'+people.map(n=>b(names[n],'person',n,n===person?'selected':'')).join('')+'</div><div class="chat" aria-label="聊天记录"><div class="message-line">'+avatarButton(person)+'<div class="bubble">'+p(greeting[person])+'</div></div>'+
 history.map(entry=>'<div class="message-line outgoing"><div class="bubble me">'+p(entry.ask)+fileMessage(entry.attachment)+'</div></div><div class="message-line">'+avatarButton(person)+'<div class="bubble">'+p(entry.reply)+(entry.files||[]).map(fileMessage).join('')+'</div></div>').join('')+
 (sending.has(person)?'<div class="upload-status" role="status"><span class="spinner"></span> 正在发送文件…</div>':'')+'</div><div class="row suggested" aria-label="可选回复">'+phrases[person].map(([text,act])=>b(text,'say',act)).join('')+'</div>'+
 '<form id="say"><label>发给 '+esc(names[person])+'<textarea name="body"></textarea></label><label>附原件 <select name="attachment"><option value="">无</option>'+s.files.map(id=>'<option value="'+id+'">'+esc(docs[id][0])+'</option>').join('')+'</select></label><button '+(sending.has(person)?'disabled':'')+'>发送</button></form>';
}
function respond(who,act,attached){
 let reply='你刚刚是问录像，还是那天的记录？我没听明白。', granted=[];
 if(who==='chen'){
  if(act==='ask'&&!s.refused)reply='哦，你来了，我知道你肯定会来。我也不想对这件事情有什么隐瞒。你给我看看他们发你的东西，哪一句是他们说我亲眼看见的？\n\n'+approved+'\n\n我下个月的班还没排出来呢。我跟你说这个，你就真的没有别的地方能问了吗？';
  if(act==='press'||(s.refused&&act!=='leave')){reply='我就不给你，那又怎样。';s.refused=true}
  if(act==='time'&&!s.refused)reply='我刚写完三十六分。你要问我他在哪儿摔的，我真没看见。';
  if(act==='leave')reply=s.refused?'嗯。':'你回去看看他们写的是看见他摔了，还是看见他倒在哪儿。这两个我可不敢给你说成一回事。';
 }
 if(who==='gu'){
  if(act==='clarify')reply='右下角那行小字。要是那页不在，你去已发送里找找，昨晚回我那封邮件的标题里应该有。';
  if(act==='lost')reply='行，先别急着找纸的。你昨晚是不是回过我一封「已收」？你看看邮箱里还在不在。';
  if(act==='receipt'){reply=attached==='signed'?'收到了。我看一下啊……你签的是收件吧？这儿明明写着呢。我不知道他们怎么写成你到过现场了。你要查东厅那段，在交接台留个申请，我帮你找。':'你把昨晚那封发我看一下，就标题里有「已收」的那封。'}
  if(act==='old'){if(s.route&&has('pos')&&has('a')&&(attached==='signed'||attached==='pack')){reply='找到了。你收的是这一批，送上去那份是另外存的。我把有改动的三张给你，你自己并着看。';granted=['old','slip','letter']}else reply='先把 1122-A 的原件或扫描页发我。得有当班记录和点位，我才知道要复核的是哪次送审。'}
 }
 if(who==='tang'&&act==='call'){reply='我没看见他摔。电话是三十一分来的，他说在 B 那边摔了一下，让我们到 A 去等。你要时间我把接报条给你，别写我亲眼看见了。';granted=['call']}
 if(who==='xu'&&act==='answer'){reply=attached==='old'?'那天让我先把东西交上去，我手头能看到的确认就你那条。我先放进去了，想着第二天问你。后来周临出了事……行，你那条确实是收文件，我把这句改回去。':'你把你看的那版发过来我看。'}
 return {reply,granted};
}
function say(act,text,attached=''){
 const who=person, activeState=s;
 if(sending.has(who)||(!text.trim()&&!attached))return; delete drafts[who];
 const current=()=>person===who&&['chat','qq'].includes(screen);
 const commit=()=>{
   if(activeState!==s){sending.delete(who);return;}
   const {reply,granted}=respond(who,act,attached);
   (s.log[who]??=[]).push({ask:text,attachment:attached,reply,files:granted});
   sending.delete(who);
   add(...granted);
   if(current())open(screen); if(attached)playMessageSound();
 };
 if(!attached){commit();return;}
 try {messageAudio??=new AudioContext();messageAudio.resume().catch(()=>{});} catch {}
 sending.add(who);
 open(screen);
 setTimeout(commit,800);
}
function playMessageSound(){
 if(!messageAudio||messageAudio.state!=='running')return;
 const now=messageAudio.currentTime;
 for(const [frequency,offset] of [[660,0],[880,.075]]){
   const tone=messageAudio.createOscillator(), volume=messageAudio.createGain(), time=now+offset;
   tone.frequency.value=frequency;volume.gain.setValueAtTime(.0001,time);
   volume.gain.exponentialRampToValueAtTime(.035,time+.012);
   volume.gain.exponentialRampToValueAtTime(.0001,time+.11);
   tone.connect(volume).connect(messageAudio.destination);tone.start(time);tone.stop(time+.12);
 }
}
function review(c){
 const checks=[['sign','签收是什么','signed'],['place','受伤地点与发现地点','a'],['edit','谁改了初报','old']];
 if(s.result){const result={full:'复核完成。22:43 已更正为收件确认。周临在 B 侧受伤，于 A 侧被发现。送审修订与林知远的签收责任分别登记。',partial:'签收性质已更正。未能证实的地点或责任仍留在复核单。',open:'本次未结案。已提交的说法未更正。'};c.innerHTML='<h2>结案回执</h2>'+p(result[s.result])+b('回案卷复盘','open','files')+' '+b('继续核对','reopen');return}
 c.innerHTML='<h2>交接台</h2>'+p('正式复核会记录你的姓名及当晚签收。第三方留存可先供核对。')+
 b('我要署名申请','route','formal')+' '+b('先查第三方留存','route','third')+p(s.route?'已选择：'+(s.route==='formal'?'署名复核':'第三方留存'):'还没发出复核请求。')+
 '<hr><h3>陈述预览</h3><form id="statement">'+checks.map(([id,t])=>'<label><input name="'+id+'" type="checkbox" '+(s.checks.includes(id)?'checked':'')+'> '+t+'</label><label><select name="'+id+'Doc" aria-label="'+t+'的原件"><option value="">选择原件</option>'+s.files.map(k=>'<option value="'+k+'" '+(s.attachments?.[id]===k?'selected':'')+'>'+esc(docs[k][0])+'</option>').join('')+'</select></label>').join('')+
 '<button>核对缺项</button></form><div class="row">'+b('提交陈述','finish','full','primary')+b('以现有证据结束','finish','partial')+b('结束本次调查','finish','open')+'</div>';
}
function grade(state){
 const h=id=>state.files.includes(id), a=state.attachments||{};
 return {sign:state.checks.includes('sign')&&a.sign==='signed'&&(h('report')||h('old')),place:state.checks.includes('place')&&['a','call','audio','v2'].includes(a.place)&&(h('call')||h('audio'))&&(h('a')||h('v2')),edit:state.checks.includes('edit')&&a.edit==='old'&&h('old')&&h('pos')};
}
if(typeof module!=='undefined')module.exports={fresh,grade};
function start(){s.started=true;storage.save();by('home').hidden=true;by('desk').hidden=false;open('desktop');}
function dl(content,filename,type='text/plain'){const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function player(c,id){
 const duration=id==='v2'?14:8;
 c.innerHTML='<small>制作样片 / 示意画面</small><canvas id="frame" width="780" height="400"></canvas>'+(id==='photo'?'':'<div><input id="seek" aria-label="视频时间" type="range" min="0" max="'+duration+'" step=".125" value="0"> <span id="time"></span></div><div class="row">'+b('播放／暂停','play')+b('上一帧','frame',-.125)+b('下一帧','frame',.125)+b('样片听写','transcript',id)+'</div>')+'<div class="row">'+b('放大画面','enlarge-frame')+b('保存画面','snapshot')+b('记入笔记','pin',id)+'</div><div id="transcript"></div>';
 renderFrame(id,0);
}
function renderFrame(id,t){
 const canvas=by('frame');if(!canvas)return;
 const g=canvas.getContext('2d');
 const box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const text=(color,content,x,y,size=18)=>{g.fillStyle=color;g.font=size+'px Microsoft YaHei, sans-serif';g.fillText(content,x,y)};
 box('#101b23',0,0,780,400);
 const station=shots[id];
 if(station?.complete&&station.naturalWidth){
   const sw=station.naturalWidth, sh=station.naturalHeight;
   const crop=id==='v2'?0.98:0.95;
   const shift=id==='v1'?t*sw*.0025:0;
   g.drawImage(station,Math.max(0,(sw-sw*crop)/2+shift),(sh-sh*crop)/2,sw*crop,sh*crop,0,0,780,400);
 }
 box('#101a1854',0,0,780,400);
 text('#ecf4ea',(id==='v1'?'22:34':'22:36')+':'+String(Math.floor(t)).padStart(2,'0'),21,35);
 text('#d2dadd','分镜样片',681,373,14);
 if(by('time'))by('time').textContent=t.toFixed(3)+' s';
}
function route(kind){s.route=kind;if(kind==='formal'){add('a','pos','v2','audio');(s.log.gu??=[]).push({ask:'署名申请复核',reply:'我看到了，你这条是收件。我先把两个点位和东厅这段发你。',files:['a','pos','v2','audio']})}else{add('a','pos');(s.log.gu??=[]).push({ask:'查第三方留存',reply:'点位登记和底单有留存。电话是唐雯接的，你可以另问她。',files:['a','pos']})}storage.save();open('case');notify('交接台已收到回复。到「消息」查看。')}
function record(){const f=document.querySelector('#statement');if(!f)return;const data=new FormData(f);s.checks=['sign','place','edit'].filter(k=>data.has(k));s.attachments=Object.fromEntries(['sign','place','edit'].map(k=>[k,data.get(k+'Doc')]));storage.save()}
function missing(){const g=grade(s);return [!g.sign&&'签收原件',!g.place&&'受伤与发现点的两份记录',!g.edit&&'旧版修订和点位'].filter(Boolean)}
if(typeof document!=='undefined'){
by('start').textContent=s.started?'继续调查':'开始调查';by('start').onclick=start;
by('demo').onclick=()=>{by('home').hidden=true;by('desk').hidden=false;open('help')};
by('close').onclick=closeWindow;
by('minimise').onclick=()=>open('desktop');
const launcher=document.createElement('section');
launcher.className='launcher';launcher.hidden=true;
launcher.innerHTML='<label>查找应用 <input type="search" aria-label="查找应用"></label><div class="launcher-apps"></div>';
by('monitor').append(launcher);
const appSearch=launcher.querySelector('input');
const drawApps=()=>{
 const query=appSearch.value.trim().toLowerCase();
 const imageApps=['chat','qq','browser','mail','files'];
 launcher.querySelector('.launcher-apps').innerHTML=Object.keys(icons)
   .filter(id=>labels[id].toLowerCase().includes(query))
   .map(id=>{
     const icon=imageApps.includes(id)?'<img src="assets/desktop-icon-'+id+'.png" alt="">':'<span aria-hidden="true">'+icons[id]+'</span>';
     return '<button data-action="open" data-value="'+id+'">'+icon+'<span>'+esc(labels[id])+'</span></button>';
   }).join('');
};
appSearch.addEventListener('input',drawApps);
by('desktop-button').onclick=by('task-search').onclick=()=>{launcher.hidden=!launcher.hidden;if(!launcher.hidden){appSearch.value='';drawApps();appSearch.focus()}};

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!launcher.hidden){launcher.hidden=true;by('desktop-button').focus()}});
launcher.addEventListener('click',e=>{if(e.target.closest('button'))launcher.hidden=true});
const win=by('window'), bar=by('window-bar');
by('maximise').onclick=()=>win.classList.toggle('maximised');
let drag=null;
bar.addEventListener('pointerdown',e=>{
 if(e.target.closest('button')||win.classList.contains('maximised'))return;
 drag={id:e.pointerId,x:e.clientX-win.offsetLeft,y:e.clientY-win.offsetTop};
 bar.setPointerCapture(e.pointerId);
});
bar.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 win.style.left=Math.min(Math.max(0,e.clientX-drag.x),Math.max(0,by('monitor').clientWidth-win.offsetWidth))+'px';
 win.style.top=Math.min(Math.max(0,e.clientY-drag.y),Math.max(0,by('monitor').clientHeight-win.offsetHeight-34))+'px';
});
bar.addEventListener('lostpointercapture',()=>{drag=null});
addEventListener('resize',()=>{win.style.removeProperty('left');win.style.removeProperty('top');});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action],button[data-open]');if(!el)return;
 const key=el.dataset.action||'open', v=el.dataset.value||el.dataset.open;
 if(key==='focus')document.querySelector('#say textarea')?.focus();
 if(key==='check')document.querySelector('#statement')?.requestSubmit();
 if(key==='zoom')openImagePreview(el.currentSrc||el.src,el.alt);
 if(key==='enlarge-frame'){stop();openImagePreview(by('frame').toDataURL(),docs[screen][0]);}
 if(key==='close-image')by('image-viewer').close();
 if(key==='open'){if(v==='qq'&&screen!=='qq')person='gu';by('home').hidden=true;by('desk').hidden=false;open(v)}
 if(key==='person'){person=v;open(screen==='qq'?'qq':'chat')}
 if(key==='profile'){
   const dialog=by('contact-profile');
   dialog.innerHTML='<div class="profile-top"><span class="avatar avatar-'+people.indexOf(v)+'" aria-hidden="true"></span>'+'<div><h2>'+esc(names[v])+'</h2><small>'+esc(roles[v])+'</small></div><button data-action="profile-close" aria-label="关闭资料">×</button></div>'+b('发消息','profile-message',v);
   if(!dialog.open)dialog.showModal();
 }
 if(key==='profile-close')by('contact-profile').close();
 if(key==='profile-message'){by('contact-profile').close();person=v;open(screen);document.querySelector('#say textarea')?.focus();}
 if(key==='say'){const choice=phrases[person].find(([,act])=>act===v);if(choice)say(choice[1],choice[0],choice[2]||(v==='answer'&&has('old')?'old':''));}
 if(key==='route'&&confirm(v==='formal'?'署名复核会登记林知远及 1122-A 签收。发送吗？':'先查看第三方留存，发送吗？'))route(v);
 if(key==='finish'){record();const g=grade(s);if(v==='full'&&missing().length||v==='partial'&&!g.sign){notify('还缺：'+missing().join('、'));return}if(confirm('确认按当前证据结束这次调查？')){s.result=v;storage.save();open('case')}}
 if(key==='reopen'){s.result='';storage.save();open('case')}
 if(key==='remove'){s.notes.splice(Number(v),1);storage.save();open('notes')}
 if(key==='pin'){s.notes.push({body:'',source:docs[v][0]+(by('seek')?' @ '+by('seek').value+' s':'')});storage.save();open('notes')}
 if(key==='save')dl(JSON.stringify(s,null,2),'末班车之后-存档.json','application/json');
 if(key==='download')dl(docs[v][1],docs[v][0]+'.txt');
 if(key==='snapshot'){const link=document.createElement('a');link.href=by('frame').toDataURL();link.download=screen+'-'+(by('seek')?.value||'0')+'.png';link.click()}
 if(key==='transcript')by('transcript').textContent=v==='v1'?'[雨声] [远处] 我在蟠龙路和徐盈路这边……':'[环境声] 有人吗？帮我叫一下人。';
 if(key==='frame'){stop();const slider=by('seek');slider.value=Number(slider.value)+Number(v);renderFrame(screen,Number(slider.value))}
 if(key==='play'){if(clock){stop();return}const slider=by('seek');if(Number(slider.value)>=Number(slider.max))slider.value=0;clock=setInterval(()=>{slider.value=Number(slider.value)+.125;renderFrame(screen,Number(slider.value));if(Number(slider.value)>=Number(slider.max))stop()},125)}
});
document.addEventListener('submit',event=>{
 const f=event.target;if(f.matches('.browser-search'))return;event.preventDefault();const data=new FormData(f);
 if(f.id==='note'){s.notes.push({body:data.get('body'),source:data.get('source')});storage.save();open('notes')}
 if(f.id==='statement'){record();const absent=missing();notify(absent.length?'还缺：'+absent.join('、'):'三项已有可核对原件，可提交。')}
 if(f.id==='say'){
  const t=data.get('body'), log=s.log[person]||[];
  let a=person==='tang'?'call':person==='xu'?'answer':person==='gu'?(/旧版|缺页|原版|附页|少了几页/.test(t)?'old':/丢了|丢失|找不到|没找到|没有了/.test(t)?'lost':/不知道|哪一份|哪个编号/.test(t)?'clarify':'receipt'):/底单|时间|几点/.test(t)?'time':/不问|先到|再见/.test(t)?'leave':/保证|保密|再问/.test(t)||log.length&&/录像|原片/.test(t)?'press':/录像|情况|昨晚|发生/.test(t)?'ask':'';
  say(a,t,data.get('attachment'));
 }
});
document.addEventListener('input',e=>{
 if(e.target.id==='seek'){stop();renderFrame(screen,Number(e.target.value))}
 if(e.target.form?.id==='say')drafts[person]={text:e.target.form.elements.body.value,attachment:e.target.form.elements.attachment.value};
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('#say textarea')&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit();}
});
document.addEventListener('change',async e=>{if(e.target.id!=='import'||!e.target.files[0])return;try{
 const data=JSON.parse(await e.target.files[0].text());if(data.v!==1||!Array.isArray(data.files)||!data.files.every(x=>Object.hasOwn(docs,x))||!Array.isArray(data.notes)||!Array.isArray(data.checks)||!data.log||typeof data.log!=='object'||Object.values(data.log).some(list=>!Array.isArray(list)||list.some(entry=>!Array.isArray(entry.files)||entry.files.some(x=>!Object.hasOwn(docs,x)))))throw Error();s={...fresh(),...data};start();notify('已导入存档。')
 }catch{notify('无法读取存档，当前进度已保留。')}});
}














