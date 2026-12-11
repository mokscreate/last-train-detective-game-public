"""追人用的街景照片：写出处清单，并把照片内嵌成 assets/chase/photos.js。

为什么要内嵌：双击 index.html（file://）打开时，浏览器不让画布导出本地图片，
“框选截取”就存不出局部。照片换成 data: 地址后，本地打开也能截。

照片来自 Wikimedia Commons，都是 CC BY-SA 4.0，已缩小到长边 1280 像素、压到 400 KB 以内。
换照片：把新图放进 游戏/assets/chase/（同名），改下面的 PHOTOS，重跑本脚本。

用法：python 素材脚本/make_chase.py
"""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / '游戏' / 'assets' / 'chase'

# 编号 → (文件, 游戏里的用途, Commons 页面, 作者, 许可, 拍摄时间, 画面里能核对的东西)
PHOTOS = {
    'gw1': ('platform.jpg', '高伟在维保群发的站台照片',
            'https://commons.wikimedia.org/wiki/File:201512_People%27s_Square_station_line_1_platform_sign.jpg',
            'Another Believer', 'CC BY-SA 4.0', '2015-12',
            '人民广场站 1 号线站台站名牌：红色色带，“下一站 新闸路”，另一侧是黄陂南路'),
    'gw2': ('oldplace.jpg', '高伟朋友圈里“老地方楼下”的照片',
            'https://commons.wikimedia.org/wiki/File:Sign_on_Wanrong_Road_near_Wenshui_Road.jpg',
            'そらみみ', 'CC BY-SA 4.0', '2018-09-25',
            '万荣路上的指路牌：汶水路、共和新路、沪太路、永和路；背后是高架'),
    'gw3': ('exit.jpg', '罗警官转来的拦人地点',
            'https://commons.wikimedia.org/wiki/File:View_in_front_of_entrance_No.4_of_Wenshui_Road_Station.jpg',
            'そらみみ', 'CC BY-SA 4.0', '2018-09-25',
            '汶水路站 4 号出入口前，站名“汶水路站 WENSHUI RD. STATION”'),
}


def main():
    lines = ["'use strict';", '// 由 素材脚本/make_chase.py 生成，勿手改。追人照片的内嵌版本（本地双击打开时框选截取要用）。', 'const chasePhotos={']
    for pid, (name, *_rest) in PHOTOS.items():
        data = base64.b64encode((DIR / name).read_bytes()).decode()
        lines.append("  %s:'data:image/jpeg;base64,%s'," % (pid, data))
    lines.append('};')
    (DIR / 'photos.js').write_text('\n'.join(lines) + '\n', encoding='utf-8')

    md = ['# 素材出处', '',
          '游戏里“追人”一段用到的街景照片，都来自 Wikimedia Commons，按原许可使用。',
          '改动：缩小到长边 1280 像素并重新压缩，未做其他修改。改动后的图片同样按 CC BY-SA 4.0 提供。', '',
          '| 文件 | 游戏里的用途 | 作者 | 许可 | 拍摄 | 原图 |', '|---|---|---|---|---|---|']
    for pid, (name, use, url, author, lic, date, _seen) in PHOTOS.items():
        md.append('| `assets/chase/%s` | %s | %s | [%s](https://creativecommons.org/licenses/by-sa/4.0/) | %s | [Commons](%s) |' % (name, use, author, lic, date, url))
    md += ['', '配音：微软 Edge 神经语音（edge-tts）生成，见 `协作区/tasks/T-20261210-03-语音.md`。', '']
    (ROOT / '游戏' / 'assets' / 'CREDITS.md').write_text('\n'.join(md), encoding='utf-8')
    print('photos.js', (DIR / 'photos.js').stat().st_size // 1024, 'KB')


main()
