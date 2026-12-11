# -*- coding: utf-8 -*-
"""把 assets/gen 的视频帧处理成游戏用的 assets/video/<v1|v2>/NN.jpg。
V2 是固定监控机位，叠加时间戳；V1 是手机拍摄，不加任何字。
有 ffmpeg 时另出 mp4（1 帧/秒），供玩家保存原件。
"""
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parent.parent / '游戏' / 'assets'
FONT = ImageFont.truetype('C:/Windows/Fonts/consola.ttf', 30)

for name, count in (('v1', 8), ('v2', 14)):
    out = ASSETS / 'video' / name
    out.mkdir(parents=True, exist_ok=True)
    for i in range(1, count + 1):
        im = Image.open(ASSETS / 'gen' / f'{name}-frame-{i:02d}.png').convert('RGB').resize((1280, 720), Image.LANCZOS)
        if name == 'v2':
            d = ImageDraw.Draw(im)
            stamp = f'2026-12-08  22:36:{i - 1:02d}'
            d.text((1252, 22), stamp, font=FONT, fill=(238, 240, 232), anchor='ra', stroke_width=2, stroke_fill=(20, 22, 20))
        im.save(out / f'{i:02d}.jpg', quality=86)
    if shutil.which('ffmpeg'):
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '1', '-i', str(out / '%02d.jpg'),
                        '-r', '25', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', str(ASSETS / 'video' / f'{name}.mp4')], check=True)
    print(name, count, 'frames', 'mp4' if shutil.which('ffmpeg') else 'no ffmpeg')
