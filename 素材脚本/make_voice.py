"""生成电话、语音消息、通话摘录的配音（微软 Edge 神经语音，免费，无需密钥），并写配音清单。

用法：python 素材脚本/make_voice.py          生成缺的 Edge 配音、重写对照表和清单
      python 素材脚本/make_voice.py --force  Edge 配音全部重做

每句台词有一个固定编号（例如 luo-call1-03）。文件放法：
  游戏/assets/voice/edge/<编号>.mp3   本脚本生成的 Edge 配音（默认）
  游戏/assets/voice/<编号>.mp3        真人或别的配音。放进来就优先用它，不用改代码；删掉就回到 Edge。
游戏按配音实际长度走字幕（播放结束才出下一句），换成长短不同的录音也能对上。

输出：
  游戏/assets/voice/edge/*.mp3
  游戏/assets/voice/index.js           台词 → 编号 对照表（勿手改）
  协作区/tasks/T-20261210-03-语音.md   配音清单：每句的说话人、台词、情绪、语速、停顿、文件名
台词或下面的表演说明改了以后重跑。
"""
import asyncio, json, subprocess, sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / '游戏'
OUT = GAME / 'assets' / 'voice'
EDGE = OUT / 'edge'
TASK = ROOT / '协作区' / 'tasks' / 'T-20261210-03-语音.md'

# 角色 → (中文名, Edge 声音, 默认语速, 默认音高)
CAST = {
    'luo':  ('罗警官', 'zh-CN-YunyangNeural', '-8%', '-4Hz'),    # 中年、稳、公事公办
    'lin':  ('林知远', 'zh-CN-YunjianNeural', '-12%', '-6Hz'),   # 回放通话录音时用
    'zhou': ('周临', 'zh-CN-YunxiNeural', '+4%', '-2Hz'),        # 年轻，有点急
    'tang': ('唐雯', 'zh-CN-XiaoxiaoNeural', '-6%', '-14Hz'),    # 声音偏低，克制
    'gao':  ('高伟', 'zh-CN-YunjianNeural', '+6%', '-20Hz'),     # 维保负责人，粗一点、快一点
}
# 追人语音前面那句车厢报站（小声，当背景）
BROADCAST = ('zh-CN-XiaoxiaoNeural', '-10%', '+0Hz', '-65%')

# 每句的表演说明：编号 → (情绪, 语速, 停顿与处理[, Edge 语速覆盖])
# 语速：慢 / 偏慢 / 正常 / 偏快 / 快。停顿写在哪里停、停多久。
DIRECTION = {
    'luo-call1-01': ('公事公办，客气，略带试探', '正常', '“喂，”后停 0.3 秒；“请问是林知远吗”句尾上扬'),
    'luo-call1-01b-reply': ('略尴尬，马上恢复正式', '正常', '“哦，对不起，”后停 0.3 秒；自报家门处放慢'),
    'luo-call1-02': ('平稳，进入正题前犹豫', '偏慢', '“就是……”拖长停 0.8 秒，再问“您认识周临吗”'),
    'luo-call1-03': ('压低声音，克制，告知坏消息', '偏慢', '“人……”停 1 秒再说“确认是不在了”；后半句恢复公事语气'),
    'luo-call1-03b-reply': ('放缓，安抚', '慢', '整句轻，句末留 0.5 秒'),
    'luo-call1-04': ('例行询问，平', '正常', '无明显停顿，问句干脆'),
    'luo-call1-05': ('例行，略追问', '正常', '“那”后小停 0.2 秒'),
    'luo-call1-06': ('认真，带压力但不凶', '偏慢', '“写的是 22:43”“签收人是您”两处各停 0.4 秒，数字读“二十二点四十三”'),
    'luo-call1-07': ('缓和，收尾', '正常', '“您别紧张，”后停 0.3 秒'),
    'luo-call2-01': ('客气但带着疑点，盯得更紧', '偏慢', '“不好意思又打扰您。”后停 0.5 秒；“可系统显示”前停 0.4 秒，重音落在“办公室终端”'),
    'luo-call2-02': ('平静记录，不评判', '正常', '“好，我记一下。”后停 0.5 秒'),
    'zhou-voice-2229': ('喘、急，边走边说，压着慌', '快（全句约 8 秒）',
                        '气息不稳，像在快走；“知远，在吗？”后喘一口；两处“……”各约 0.4 秒换气；“围挡那边”略带痛感；结尾“处理过了”压低收住',
                        '+32%'),
    'zhou-excerpt': ('吃痛、强装镇定', '偏快', '“摔了一下。”后停 0.3 秒；“行不行？”带恳求，电话音质'),
    'gao-chase': ('在车厢里打电话，压着声音，有点得意又谨慎', '偏快',
                  '开头是一句小声的车厢报站“下一站，中山北路。”（背景，人声在它后面）；“我在车上……”停 0.4 秒；“刚过火车站，还有四站”要说清楚（玩家靠耳朵听这句）；结尾“放心”放松'),
    'tang-excerpt': ('急切、提高音量叫住对方', '正常', '“你先别走了。”后停 0.4 秒；“喂，你听得见吗？”音量提高，电话音质'),
    # 林知远（只在“回放录音”里出现）
    'lin-call1-01a': ('刚接起电话，有点戒备', '正常', '短促，不拖音'),
    'lin-call1-01b': ('警惕', '正常', '句尾上扬'),
    'lin-call1-02a': ('意识到出了事，克制', '偏慢', '“认识，”后停 0.3 秒'),
    'lin-call1-02b': ('想撇清，有点心虚', '偏快', '一口气说完'),
    'lin-call1-03a': ('强作镇定', '正常', '“方便，”后停 0.3 秒'),
    'lin-call1-03b': ('震惊，声音发紧', '慢', '“我……”停 0.8 秒，后半句轻'),
    'lin-call1-04a': ('回忆，平', '正常', '无明显停顿'),
    'lin-call1-04b': ('急着解释', '偏快', '“在家。”后停 0.3 秒'),
    'lin-call1-04c': ('犹豫、含糊', '慢', '“记不太清了……”停 0.6 秒'),
    'lin-call1-05a': ('干脆', '正常', '短'),
    'lin-call1-05b': ('解释，略防御', '正常', '“没有，”后停 0.2 秒'),
    'lin-call1-06a': ('配合，紧张', '正常', '“可以，”后停 0.2 秒'),
    'lin-call1-06b': ('推脱，没底气', '偏慢', '“主管，”后停 0.3 秒'),
    'lin-call2-01a': ('被拆穿后尴尬改口', '偏慢', '“我记错了，”后停 0.4 秒'),
    'lin-call2-01b': ('硬撑', '正常', '重音落在“确实”'),
}
LIN_DEFAULT = ('林知远自己的回答：平、略紧张', '正常', '无特别停顿（通话录音回放时用）')

DUMP = r"""
const fs=require('fs');eval(fs.readFileSync('data/script.js','utf8')+fs.readFileSync('data/chase.js','utf8')+';globalThis.s=story');
const L=[], two=n=>String(n).padStart(2,'0'), abc='abcdefg';
for(const [k,call] of [['first','call1'],['recheck','call2']])s.calls[k].forEach((b,i)=>{
  L.push(['luo-'+call+'-'+two(i+1),'luo',b[0],'第'+(k==='first'?'一':'二（回访）')+'通电话 · 第 '+(i+1)+' 句']);
  (b[2]||[]).forEach((c,j)=>{
    L.push(['lin-'+call+'-'+two(i+1)+abc[j],'lin',c[0],'玩家选项 '+abc[j]]);
    if(c[3])L.push(['luo-'+call+'-'+two(i+1)+abc[j]+'-reply','luo',c[3],'玩家选 '+abc[j]+' 后罗警官的回应'+(c[4]?'（先停 '+c[4]/1000+' 秒）':'')]);
  });
});
L.push(['zhou-voice-2229','zhou',s.voice[2],'微信语音 22:29，8″，未读']);
for(const row of s.docs.audio[1].split('\n')){
  const [who,text]=row.split('：');
  L.push([who==='周临'?'zhou-excerpt':'tang-excerpt',who==='周临'?'zhou':'tang',text,'通话摘录 11 秒（唐雯给的录音）']);
}
L.push(['gao-chase','gao',s.chase.voice.text,'追人：高伟在维保群里发的语音（前面带一句车厢报站：'+s.chase.voice.pre+'）']);
console.log(JSON.stringify(L));
"""


async def chase_clip(path, text, voice, rate, pitch):
    # 报站（小声）+ 高伟的话，两段 Edge mp3 格式相同，直接首尾相接
    pre = path.with_suffix('.pre.mp3')
    body = path.with_suffix('.body.mp3')
    bv, br, bp, vol = BROADCAST
    pre_text = json.loads(subprocess.run(['node', '-e', "eval(require('fs').readFileSync('data/script.js','utf8')+require('fs').readFileSync('data/chase.js','utf8')+';globalThis.s=story');console.log(JSON.stringify(s.chase.voice.pre))"],
                                         cwd=GAME, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
    await edge_tts.Communicate(pre_text, bv, rate=br, pitch=bp, volume=vol).save(str(pre))
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(body))
    path.write_bytes(pre.read_bytes() + body.read_bytes())
    pre.unlink(); body.unlink()


def seconds(path):
    # Edge 输出 24kHz 48kbps 单声道 CBR mp3，按字节估时长
    return path.stat().st_size * 8 / 48000 if path.exists() else 0


async def main(force):
    lines = json.loads(subprocess.run(['node', '-e', DUMP], cwd=GAME, capture_output=True,
                                      text=True, encoding='utf-8', check=True).stdout)
    EDGE.mkdir(parents=True, exist_ok=True)
    table, rows = {}, []
    for vid, who, text, where in lines:
        table[who + '|' + text] = vid
        name, voice, rate, pitch = CAST[who]
        direction = DIRECTION.get(vid) or (LIN_DEFAULT if who == 'lin' else ('', '', ''))
        if len(direction) > 3:
            rate = direction[3]
        path = EDGE / (vid + '.mp3')
        if force or not path.exists():
            if vid == 'gao-chase':
                await chase_clip(path, text, voice, rate, pitch)
            else:
                await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(path))
            print('生成', path.name, text[:20])
        custom = OUT / (vid + '.mp3')
        rows.append((vid, name, text, direction, where, seconds(path), custom.exists()))
    # 通话摘录整段（“保存录音”下载用）：两句 Edge 配音首尾相接
    (EDGE / 'excerpt-full.mp3').write_bytes((EDGE / 'zhou-excerpt.mp3').read_bytes() + (EDGE / 'tang-excerpt.mp3').read_bytes())
    (OUT / 'index.js').write_text(
        "'use strict';\n// 由 素材脚本/make_voice.py 生成，勿手改。键：角色|台词 → 配音编号。\n"
        "// 播放时先找 assets/voice/<编号>.mp3（自配），没有再用 assets/voice/edge/<编号>.mp3。\n"
        "const voiceLines=" + json.dumps(table, ensure_ascii=False, indent=0) + ";\n", encoding='utf-8')
    write_task(rows)
    print('共', len(table), '条')


def write_task(rows):
    md = ['# 任务单：配音清单（可换成真人配音）', '',
          '- 编号：T-20261210-03', '- 派出方：Claude', '- 执行方：配音的人（真人或别的语音工具）',
          '- 状态：待办（默认用微软 Edge 语音，已经能玩；本单是想换成更有情绪的配音时用）', '- 创建时间：2026-12-10',
          '- 本文件由 `素材脚本/make_voice.py` 生成。改台词或表演说明，改 `data/script.js` 或脚本里的 DIRECTION 后重跑，不要手改这里。', '',
          '## 怎么换', '',
          '1. 按下表录一句，存成 mp3，文件名就是表里的“文件名”，放进 `游戏/assets/voice/`（和 `index.js` 同一层）。',
          '2. 刷新游戏就生效，不用改代码。没放的句子继续用 `assets/voice/edge/` 里的 Edge 配音。删掉自配的文件就回到 Edge。',
          '3. 长短不用和 Edge 一样：字幕在声音真正开始时出现，放完（ended）才出选项或下一句。',
          '4. 罗警官、通话摘录在游戏里会自动加电话音质（带通滤波），录干净的人声即可，不要自己加电话效果。',
          '5. 建议：单声道，44.1 kHz 或 48 kHz，128 kbps 以上；句首句尾留 0.1–0.2 秒空白；音量统一（约 -16 LUFS）。',
          '6. 打发布包（`python 素材脚本/build_release.py`）会把自配的 mp3 一起带上。', '',
          '## 重点', '',
          '- **周临 22:29 语音（zhou-voice-2229.mp3）**：全片最重要的一句。要**喘、急**，像边快走边按住说话，压着慌；**总长约 8 秒**（聊天里显示 8″）。两处“……”是换气，不是沉默。结尾压低收住，不要演成哭腔。',
          '- 罗警官全程克制，不凶。第一通电话“人……确认是不在了”那里停顿要够；回访电话盯得更紧，但仍然客气。',
          '- 林知远的句子只在“电话 → 回放录音”里出现，玩家自己打字的回答没有配音（用浏览器朗读）。', '',
          '## 逐句', '',
          '| 文件名 | 说话人 | 台词 | 情绪 | 语速 | 停顿与处理 | 出现在 | Edge 版时长 | 已自配 |',
          '|---|---|---|---|---|---|---|---|---|']
    for vid, name, text, (emo, pace, pause, *_), where, sec, custom in rows:
        md.append('| `%s.mp3` | %s | %s | %s | %s | %s | %s | %.1f 秒 | %s |' % (
            vid, name, text.replace('|', '｜'), emo, pace, pause, where, sec, '是' if custom else ''))
    md += ['', '## 验收', '', '- 换上的句子在游戏里能听到，字幕和声音同时出现，声音放完才出下一句或选项。',
           '- 周临 22:29 语音约 8 秒，听得出喘和急。', '',
           '## 限制', '', '- 不得删除 `assets/voice/edge/` 里的文件（那是兜底）。', '- 不得输出或写入任何密码、token、密钥。', '']
    TASK.write_text('\n'.join(md), encoding='utf-8')


asyncio.run(main('--force' in sys.argv))
