# -*- coding: utf-8 -*-
"""打发布包：只放游戏要用的文件，解压后双击 index.html 就能玩（纯静态，不需要中转程序）。

用法：python 素材脚本/build_release.py          打 zip
      python 素材脚本/build_release.py --web    网页版文件夹（发布/网页版/，不含 PDF）
输出：发布/末班车之后.zip（压缩包里是一个“末班车之后”文件夹）
"""
import re, sys, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME = ROOT / '游戏'
OUT = ROOT / '发布'
NAME = '末班车之后'

README = """末班车之后

玩法：解压后，双击文件夹里的 index.html，用浏览器打开（推荐 Chrome 或 Edge，电脑、手机都可以）。
不需要联网，也不需要安装任何东西。

游戏里的截图、录像、文件，可以交给你自己的 AI（ChatGPT、Claude 等）去查。游戏不会读取你 AI 的结果。
进度自动存在这个浏览器里；换浏览器或清除浏览器数据会丢进度，可以在“存档”里导出。

让你的 AI 帮你看街景照片（随包有一份看图方法，只教怎么看，不含答案）：
- Claude Code 或 Codex：用它打开解压后的这个文件夹，看图方法（.claude/skills、.agents/skills）自动生效。
- Claude 桌面版或网页版聊天：在设置里的 Skills 处上传 street-detail-skill.zip。
- 其他 AI（ChatGPT、Gemini 等）：先把《看图指南.md》的内容发给它，再发照片。
"""

SKILL = ROOT / '素材脚本' / '随包' / 'street-detail' / 'SKILL.md'


def wanted():
    files = ['index.html', 'style.css', 'interface.css']
    files += [p.name for p in GAME.glob('*.js')]
    files += ['data/' + p.name for p in (GAME / 'data').glob('*.js')]
    # 代码和样式里直接写到的素材
    text = ''.join((GAME / f).read_text(encoding='utf-8') for f in files)
    refs = set(re.findall(r'assets/[\w./-]+\.\w+', text))
    refs |= {'assets/' + m for m in re.findall(r"'([\w-]+\.(?:png|svg|webp|jpg))'", text)}
    # 按规则拼出来的素材：视频逐帧、配音、背景音
    refs |= {p.relative_to(GAME).as_posix() for p in (GAME / 'assets' / 'video').rglob('*.jpg')}
    # 配音：Edge 版在 voice/edge/，自配的同名 mp3 直接放在 voice/（有就一起带上）
    refs |= {p.relative_to(GAME).as_posix() for p in (GAME / 'assets' / 'voice').rglob('*') if p.suffix in ('.mp3', '.js', '.txt')}
    refs |= {p.relative_to(GAME).as_posix() for p in (GAME / 'assets' / 'bgm').glob('*.mp3')}
    missing = [r for r in refs if not (GAME / r).is_file()]
    if missing:
        raise SystemExit('缺少素材：' + '、'.join(sorted(missing)))
    return sorted(set(files) | refs)


def web():
    """网页版（claude.ai 网页发布用）：同一批文件，去掉 PDF（网页里不能下载，也不允许带 PDF），放到 发布/网页版/。"""
    import shutil
    target = OUT / '网页版'
    if target.exists():
        shutil.rmtree(target)
    files = [f for f in wanted() if not f.endswith('.pdf')]
    for f in files:
        (target / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(GAME / f, target / f)
    size = sum((target / f).stat().st_size for f in files)
    print(len(files), '个文件 →', target, round(size / 1048576, 1), 'MB')


def extras():
    """压缩包根目录的随包文件：看图 skill 两份（Claude Code、Codex 各认一个位置）、给聊天 AI 的看图指南、上传用的 skill 压缩包。
    都只在游戏文件夹里，不往电脑别处写东西。"""
    import io
    skill = SKILL.read_text(encoding='utf-8')
    guide = re.sub(r'^---.*?---\s*', '', skill, flags=re.S)
    guide = '把这份指南发给你的 AI，再把要看的照片或截图发给它。\n\n' + guide
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('street-detail/SKILL.md', skill)
    return {
        '.claude/skills/street-detail/SKILL.md': skill,
        '.agents/skills/street-detail/SKILL.md': skill,
        '看图指南.md': guide,
        'street-detail-skill.zip': buf.getvalue(),
        '玩法说明.txt': README,
    }


def main():
    if '--web' in sys.argv:
        return web()
    OUT.mkdir(exist_ok=True)
    target = OUT / (NAME + '.zip')
    files = wanted()
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in files:
            z.write(GAME / f, NAME + '/' + f)
        for name, data in extras().items():
            z.writestr(NAME + '/' + name, data)
    print(len(files), '个文件 →', target, round(target.stat().st_size / 1048576, 1), 'MB')


if __name__ == '__main__':
    main()
