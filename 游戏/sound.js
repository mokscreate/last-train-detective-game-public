'use strict';
// 配音与背景音。Edge 配音由 素材脚本/make_voice.py 生成；同编号的自配 mp3 放进 assets/voice/ 会优先使用（见 assets/voice/README.txt），背景音由 make_bgm.py 生成 wav、再用 bgm_to_mp3.js 压成 mp3。
// 没有对应配音的台词（例如玩家自己打的字）回落到浏览器朗读。
const Sound = (() => {
  const speakers = {罗警官:'luo', 林知远:'lin', 周临:'zhou', 唐雯:'tang', 高伟:'gao'};
  const MUSIC_KEY = 'last-train-music';
  let ctx = null, unlocked = false, current = null;
  let musicOn = localStorage.getItem(MUSIC_KEY) !== 'off';
  let mode = '', ducked = false;
  const tracks = {};

  function unlock(){
    if(unlocked)return;
    unlocked = true;
    try{ctx = new AudioContext();}catch{ctx = null;}
    for(const name of ['calm','tense']){
      const el = new Audio('assets/bgm/'+name+'.mp3');
      el.loop = true; el.preload = 'none'; el.volume = 0;
      tracks[name] = {el, level:0};
    }
    probePhone();
    // 等这次点击处理完（例如“开始”会把背景音切到紧张版）再起音乐，免得先起一段又马上停
    setTimeout(applyMusic, 300);
  }
  ['pointerdown','keydown','touchstart'].forEach(type => document.addEventListener(type, unlock, {capture:true}));

  // 配音编号见 assets/voice/index.js。先用自配的 assets/voice/<编号>.mp3，没有再用 Edge 版 assets/voice/edge/<编号>.mp3。
  // 哪个能放就记住，下次直接用。
  const found = {};
  function clip(who, text){
    const id = speakers[who] || who;
    return (typeof voiceLines === 'object' && voiceLines[id+'|'+text]) || null;
  }
  function sources(vid){
    if(found[vid]) return [found[vid]];
    return ['assets/voice/'+vid+'.mp3', 'assets/voice/edge/'+vid+'.mp3'];
  }

  // 电话音质要把声音接进 Web Audio。双击 index.html（file://）打开时，或音频来自别的域名时，浏览器会让接进去的声音变成静音。
  // 所以先用一句配音静音试一下：真有声音才加电话音质，否则直接放原声。
  let phoneOK = location.protocol==='file:' ? false : undefined;
  function probePhone(){
    if(phoneOK!==undefined || !ctx)return;
    try{
      ctx.resume().catch(()=>{});
      const el = new Audio('assets/voice/edge/luo-call1-05.mp3');
      const src = ctx.createMediaElementSource(el), an = ctx.createAnalyser(), mute = ctx.createGain();
      mute.gain.value = 0; src.connect(an); an.connect(mute); mute.connect(ctx.destination);
      const buf = new Float32Array(an.fftSize);
      let peak = 0;
      const done = () => {clearInterval(timer); el.pause(); if(phoneOK===undefined)phoneOK = peak>0.01;};
      const timer = setInterval(() => {
        an.getFloatTimeDomainData(buf);
        for(const v of buf)peak = Math.max(peak, Math.abs(v));
        if(el.currentTime>1.2 || peak>0.01)done();
      }, 50);
      setTimeout(done, 5000);
      el.play().catch(done);
    }catch{phoneOK = false;}
  }

  // 电话音质：300–3400Hz 带通 + 轻微失真
  function phoneChain(el){
    if(!ctx)return;
    const src = ctx.createMediaElementSource(el);
    const lo = ctx.createBiquadFilter(); lo.type = 'highpass'; lo.frequency.value = 320;
    const hi = ctx.createBiquadFilter(); hi.type = 'lowpass'; hi.frequency.value = 3300;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1500; mid.gain.value = 5;
    src.connect(lo); lo.connect(hi); hi.connect(mid); mid.connect(ctx.destination);
  }

  // 正在说的这一句：{el, finish}。被打断（stop 或下一句）也算说完，回调 onEnd。
  let speaking = null;
  const estimate = text => Math.max(1200, String(text).length*230);

  function stop(){
    const was = speaking; speaking = null;
    if(current){current.onended = null; current.onerror = null; current.pause(); current = null;}
    try{window.speechSynthesis?.cancel();}catch{}
    duck(false);
    was?.finish();
  }

  // who：说话人（中文名或 luo/lin/zhou/tang）。opts.phone 走电话音质，opts.volume 音量。
  // opts.onStart()：声音真正开始（字幕此刻出现）；opts.onEnd()：这一句完全说完（或被打断）。
  // opts.silent：不出声，只按估计时长走（静音通话）。没有配音时用浏览器朗读，时长至少按估计值。
  // 返回 true 表示用了配音。
  function say(who, text, opts={}){
    stop();
    let started = false, ended = false, timers = [];
    const begin = () => {if(!started && !ended){started = true; opts.onStart?.();}};
    const job = {finish(){
      if(ended)return;
      begin(); ended = true; timers.forEach(clearTimeout);
      if(speaking===job)speaking = null;
      opts.onEnd?.();
    }};
    speaking = job;
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const fallback = () => {if(ended)return; begin(); later(() => {duck(false); job.finish();}, estimate(text));};
    const url = opts.silent ? null : clip(who, text);
    if(!url){
      begin();
      let timed = false, spoken = !('speechSynthesis' in window) || opts.silent;
      const check = () => {if(timed && spoken)job.finish();};
      later(() => {timed = true; check();}, estimate(text));
      later(() => job.finish(), estimate(text)*3);
      if(!spoken){
        try{
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'zh-CN'; u.volume = opts.volume ?? 1;
          u.onend = u.onerror = () => {spoken = true; check();};
          speechSynthesis.speak(u);
        }catch{spoken = true;}
      }
      return false;
    }
    const urls = sources(url);
    duck(true);
    // 一个来源放不了（文件不存在、格式不对）就换下一个，都不行再按估计时长走
    const attempt = n => {
      if(ended)return;
      if(n>=urls.length){if(current)current = null; fallback(); return;}
      const el = new Audio(urls[n]);
      let failed = false;
      const fail = () => {if(failed||ended)return; failed = true; el.onplaying = el.onended = el.onerror = null; if(current===el)current = null; attempt(n+1);};
      el.volume = opts.volume ?? 1;
      if(opts.phone && ctx && phoneOK){ctx.resume().catch(()=>{}); phoneChain(el);}
      el.onplaying = () => {found[url] = urls[n]; begin();};
      el.onloadedmetadata = () => later(() => job.finish(), el.duration*1000 + 4000);
      el.onended = () => {if(current===el){current = null; duck(false);} job.finish();};
      el.onerror = fail;
      current = el;
      el.play().catch(err => {if(err?.name==='NotAllowedError'){if(current===el)current = null; fallback();} else fail();});
    };
    attempt(0);
    later(() => {if(!started)fallback();}, 6000);
    return true;
  }

  function duration(who, text){
    return new Promise(resolve => {
      const vid = clip(who, text);
      if(!vid)return resolve(0);
      const urls = sources(vid);
      const probe = n => {
        if(n>=urls.length)return resolve(0);
        const el = new Audio(urls[n]);
        el.preload = 'metadata';
        el.onloadedmetadata = () => {found[vid] ??= urls[n]; resolve(el.duration*1000);};
        el.onerror = () => probe(n+1);
      };
      probe(0);
    });
  }

  // —— 背景音 ——
  function fade(track, target){
    track.target = target;
    if(target>0 && track.el.paused)track.el.play().catch(()=>{});
    if(track.timer)return;
    track.timer = setInterval(() => {
      const step = 0.02;
      track.level += Math.sign(track.target-track.level)*Math.min(step, Math.abs(track.target-track.level));
      track.el.volume = Math.max(0, Math.min(1, track.level));
      if(track.level<=0 && !track.el.paused)track.el.pause();
      if(track.level===track.target){clearInterval(track.timer); track.timer = null;}
    }, 60);
  }
  function applyMusic(){
    if(!unlocked)return;
    const base = {calm:.32, tense:.38};
    for(const [name, track] of Object.entries(tracks)){
      const on = musicOn && name===mode;
      fade(track, on ? base[name]*(ducked ? .35 : 1) : 0);
    }
  }
  function duck(on){if(ducked!==on){ducked = on; applyMusic();}}
  function music(next){
    if(next===mode)return;
    mode = next; applyMusic();
  }
  function toggleMusic(){
    musicOn = !musicOn;
    localStorage.setItem(MUSIC_KEY, musicOn ? 'on' : 'off');
    applyMusic();
    return musicOn;
  }

  const debug = () => ({phoneOK, mode, ducked, speaking:Boolean(current), line:Boolean(speaking), tracks:Object.fromEntries(Object.entries(tracks).map(([k,t]) => [k, {volume:+t.el.volume.toFixed(2), paused:t.el.paused}]))});
  return {say, stop, estimate, debug, clip, duration, music, duck, toggleMusic, get musicOn(){return musicOn;}, unlock};
})();
