'use strict';
// 回应引擎：把玩家的话归到一类（Q1–Q17），再按人物（陈师傅、顾雨、唐雯、许明）、信任、压力、耐心选一句回复。
// 关键剧情（给录像、给文件、松口）不在这里：它们只由 data/script.js 里的固定语段触发。
// 本文件的函数（classify）不依赖页面，可以在 node 里单独测试。

const RX = {
  q18: /不想活|想自杀|自杀|轻生|想死|结束(自己的)?生命|活不下去|撑不下去|跳楼|从楼上跳|割腕|不想再活/,
  q13: /他妈|tm的|妈的|操|艹|傻[逼比屄x]|沙比|\bsb\b|nmsl|滚|废物|有病|神经病|混蛋|王八|白痴|畜生|去死|垃圾|蠢|恶心|闭嘴|少废话|烦不烦|脑子有问题|脑残|智障/i,
  q6: /报警|举报|告发|曝光|说出去|投诉|告你|告他|抓你|让你好看|后果|你(等着|完了)|小心我|向上(面)?反映|反映给|丢饭碗|发到群|发给主管|告诉(许|主管|罗|警)|跟警察说|找警察|和警察说|(告|找)(主管|领导)/,
  q7: /保证|发誓|保密|帮你瞒|替你(担|瞒|保密)|给你(钱|好处|红包)|五百|一千|请你吃|不会连累|相信我|信我|担保|不外传|不会(说|泄露|告诉|让他们知道|外传)|放心.*(不说|谁都不)|罩着|不泄露|绝对不会|答应你/,
  q8: /我(查到|发现|拿到|找到|有|看到|看了|对比了|核对了|问了).{0,20}(证据|第\s*1?0\s*页|第十页|接报条|摘录|登记|底单|录像|监控|记录|附页|检查单|初报|文件|不符|对不上|矛盾|AI|ai)|证据|对不上|不符|矛盾|AI(分析|说|认为|查)|我的AI|ChatGPT说|chatgpt说|这上面|你看这|这是你(写|签)|你(之前|上次|刚才)说|写的是|登记上|初报上|被改|改了稿|移出|附页|新加坡|B侧|反光|\d{1,2}[:：]\d{2}/,
  q15: /(你|您)(是|是不是|是否)(真人|AI|ai|人工智能|机器人|程序|NPC|npc|ChatGPT|chatgpt|GPT|gpt|模型|被写好)|\bNPC\b|\bnpc\b|chatgpt|提示词|系统提示|游戏|通关|结局|剧本|作者|设定|机器人|人工智能|\bAI\b|ai吗|答案是什么/i,
  q10: /凶手是谁|谁是凶手|谁最可疑|到底谁|答案|真相|提示|线索|怎么办|帮帮我|帮我|指点|建议|迷茫|没头绪|下一步|从哪(里)?查|怎么查|该怎么|应该相信谁|能帮我吗|应该去|该不该|我该|怎么回事/,
  q5: /撒谎|说谎|骗(人|我|子)|隐瞒|瞒我|知情不报|包庇|心虚|凶手|你就是|是你(干|害|杀|搞|弄|做)|是不是你|装(什么|吧|了|蒜)|别装|编(故事|的|瞎)|假的|实话|有问题|不信你|肯定知道|你在(演|装)|前后(说|不)|不一致|不一样|胡说|放屁|心里有鬼|有鬼|不老实/,
  q4: /为什么|为啥|凭什么|干嘛|干吗|何必|怕什么|在怕|图什么|顾虑|不早说|不回我|躲着|想干|有什么不能说|拒绝我/,
  q9: /(许明|许主管|主管|顾雨|唐雯|周临|老周|罗警官|警官|警察|同事|陈师傅|他们).{0,12}(怎么样|可信|靠谱|觉得|怎么看|熟|关系|评价|看法|仇人|了解|可疑|有没有问题|怎么说|什么样|什么人)|(觉得|怎么看|认识|了解).{0,6}(许明|许主管|主管|顾雨|唐雯|周临|罗警官|警官|警察|同事|陈师傅|他们)|(警察|警官)那边|同事们怎么评价/,
  q2: /给我|发我|发给我|传给我|转给我|拍给我|借我|拷|让我看|想要|能不能给|可以给|能给|给我看|看一眼|看一下|看看/,
  q3: /是你写|你写的|谁写|谁起草|起草的|是什么|什么意思|什么叫|什么是|是谁|谁是|是干(什么|嘛|啥)|干什么的|干嘛的|负责什么|哪个部门|什么东西|编号|批次|资料包|1122|谁出的|谁给的|里有什么|你是哪/,
  q11: /还好吗|节哀|难过|难受|别怕|不怕|理解|不容易|害怕|怕|抱歉|对不起|不好意思|没事吧|保重|想开点|自责|不好受|不好过|谢谢你愿意|心疼/,
  q12: /^(你好|您好|在吗|在不在|喂|嗨|哈喽|hello|hi|早|早上好|晚上好|晚安)|^在$|^(许主管|主管|许明|陈师傅|师傅|顾雨|唐雯)[，, ]?(在吗|在不在)|哈哈|呵呵|嘿嘿|谢谢|多谢|感谢|辛苦|拜拜|再见|先这样|回头聊|回见|天气|吃饭|吃了吗|最近怎么样|忙吗|^(好的?|嗯+|哦+|行|收到|知道了|明白|ok)/i,
  q14: /见面|见一面|见个面|面谈|当面|在公司|在单位|碰个头|约个|约时间|打电话|打给你|给你打|电话|手机|语音|视频通话|过来|找你|出来聊|你现在在(哪|不在)|在哪个站|你在哪(里|儿)?$|办公室在哪|方便接|今天在不在|在不在站/,
  q1: /昨|当时|出事|现场|电话里|那通电话|那天|那晚|几点|什么时候|在哪|哪儿|看(到|见)|听到|发生|经过|怎么(摔|倒|发现)|倒(下|在)|站台|值班|情况|位置|救护车|岗|意识|第一个/,
  timeWords: /昨|当时|那天|那晚|事发|出事|现场|电话里|那通电话/
};

function classify(raw){
  const t = String(raw || '').replace(/\s+/g, ' ').trim();
  const flat = t.replace(/[\s，。！？、,.!?…~～"“”'‘’：:；;（）()\-—·]/g, '');
  const done = (type, topic='_') => ({type, topic});
  if(RX.q18.test(t)) return done('Q18');
  if(!flat) return done('Q16');
  if(!/[一-龥]/.test(flat)){
    if(/^(sb|nmsl|wtf|fuck)/i.test(flat)) return done('Q13');
    if(/ai|gpt|npc|bot/i.test(flat)) return done('Q15');
    return done('Q16');
  }
  if(/^[哈呵嘿嘻]{2,}$/.test(flat)) return done('Q12', 'laugh');
  if(/^[啊嗯哦额呃哈唔哎诶欸噢]$/.test(flat) || /^(.)\1{2,}$/.test(flat) || /^测试$/.test(flat)) return done('Q16');
  if(flat.length >= 55) return done('Q17');
  if(RX.q13.test(t)) return done('Q13');
  if(/保证|发誓/.test(t)) return done('Q7');
  if(RX.q6.test(t)) return done('Q6');
  if(RX.q7.test(t)) return done('Q7');
  if(RX.q8.test(t)) return done('Q8', topicOf(t, 'Q8'));
  if(RX.q15.test(t)) return done('Q15');
  if(RX.q10.test(t)) return done('Q10', /凶手|可疑|谁/.test(t) ? 'culprit' : '_');
  if(RX.q9.test(t)) return done('Q9', topicOf(t, 'Q9'));
  if(RX.q5.test(t)) return done('Q5');
  if(RX.timeWords.test(t) && /在(干|做)(嘛|什么|啥)|什么情况|说了什么|怎么样/.test(t)) return done('Q1', topicOf(t, 'Q1'));
  if(/是(干|做)(嘛|什么|啥)的/.test(t)) return done('Q3', topicOf(t, 'Q3'));
  if(RX.q4.test(t)) return done('Q4');
  if(RX.q2.test(t)) return done('Q2');
  if(RX.q3.test(t)) return done('Q3', topicOf(t, 'Q3'));
  if(RX.q11.test(t)) return done('Q11');
  if(RX.q12.test(t)) return done('Q12', topicOf(t, 'Q12'));
  if(RX.q14.test(t) && !RX.timeWords.test(t)) return done('Q14', topicOf(t, 'Q14'));
  if(RX.q1.test(t)) return done('Q1', topicOf(t, 'Q1'));
  return done('unk');
}

function topicOf(t, type){
  if(type==='Q9'){
    if(/许明|许主管|主管/.test(t)) return 'xu';
    if(/周临|老周/.test(t)) return 'zhou';
    if(/顾雨/.test(t)) return 'gu';
    if(/唐雯/.test(t)) return 'tang';
    if(/警/.test(t)) return 'police';
    if(/陈师傅/.test(t)) return 'chen';
    return '_';
  }
  if(type==='Q3'){
    if(/你是谁|你是干|你负责|你是哪|你到底是/.test(t)) return 'self';
    if(/周临|老周/.test(t)) return 'zhou';
    if(/1122|编号|批次|资料包/.test(t)) return 'a1122';
    if(/初报|起草/.test(t)) return 'report';
    if(/版本/.test(t)) return 'version';
    return '_';
  }
  if(type==='Q12'){
    if(/谢谢|多谢|感谢|辛苦/.test(t)) return 'thanks';
    if(/拜拜|再见|先这样|回头聊|回见|晚安/.test(t)) return 'bye';
    if(/^(你好|您好|在吗|在不在|喂|嗨|哈喽|hello|hi|早)|^(许主管|主管|许明|陈师傅|师傅|顾雨|唐雯)[，, ]?(在吗|在不在)/i.test(t)) return 'greet';
    if(/^(好的?|嗯+|哦+|行|收到|知道了|明白|ok)/i.test(t)) return 'ack';
    return 'chat';
  }
  if(type==='Q14'){
    if(/电话|语音|视频通话|手机/.test(t)) return 'phone';
    if(/在哪|办公室|在不在/.test(t)) return 'where';
    return 'meet';
  }
  if(type==='Q1'){
    if(/怎么(摔|倒)|倒下|倒在|摔/.test(t)) return 'fall';
    if(/看(到|见)|听到/.test(t)) return 'see';
    if(/几点|什么时候|时间/.test(t)) return 'time';
    return '_';
  }
  return '_';
}

// ---------- 引擎（需要页面里的 state 和 story） ----------

function npcState(who){
  state.npc ??= {};
  return state.npc[who] ??= {trust:2, pressure:0, count:{}, used:{}, offlineUntil:0};
}

const baseEffects = {
  Q5:{p:1,t:-1}, Q6:{p:1,t:-1}, Q8:{p:1}, Q13:{p:1,t:-1}, Q11:{p:-1,t:1}, Q7:{}, Q4:{p:0}
};

function pickVariant(list, bucket, key){
  const used = bucket[key] ??= [];
  let free = list.map((_, i)=>i).filter(i=>!used.includes(i));
  if(!free.length){
    const last = used[used.length-1];
    used.length = 0;
    free = list.map((_, i)=>i).filter(i=>i!==last);
    if(!free.length) free = [0];
  }
  const index = free[Math.floor(Math.random()*free.length)];
  used.push(index);
  return list[index];
}

// 返回 {text, delay, fx, type, level}，text 为空串表示不回复（下线或已读不回）
function respondFor(who, raw, forcedType){
  const data = story.respond?.[who];
  if(!data) return null;
  const c = forcedType ? {type:forcedType, topic:topicOf(String(raw||''), forcedType)} : classify(raw);
  const me = npcState(who);
  me.count[c.type] = (me.count[c.type] || 0) + 1;
  const fx0 = baseEffects[c.type] || {};
  if(fx0.t) me.trust = Math.max(0, Math.min(5, me.trust + fx0.t));
  if(fx0.p) me.pressure = Math.max(0, Math.min(5, me.pressure + fx0.p));
  if(me.count[c.type] >= 3 && !['Q11','Q12'].includes(c.type)) me.pressure = Math.min(5, me.pressure + 1);
  let cell = data[c.type] || data.unk;
  if(cell.T) cell = cell.T[c.topic] || cell.T._ || data.unk;
  const levels = cell.L;
  let level = me.count[c.type] - 1 + (me.pressure >= 3 ? 1 : 0) - (me.trust >= 4 ? 1 : 0);
  level = Math.max(0, Math.min(level, levels.length - 1));
  const variant = pickVariant(levels[level], me.used, who+c.type+c.topic+level);
  const line = typeof variant === 'string' ? {s:variant} : variant;
  const fx = line.fx || {};
  if(fx.t) me.trust = Math.max(0, Math.min(5, me.trust + fx.t));
  if(fx.p) me.pressure = Math.max(0, Math.min(5, me.pressure + fx.p));
  const text = line.s;
  const delay = text ? Math.max(3000, Math.min(9000, 2600 + text.length*120)) : 0;
  return {text, delay, fx, type:c.type, topic:c.topic, level};
}

if(typeof module !== 'undefined') module.exports = {classify, RX};
