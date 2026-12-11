# -*- coding: utf-8 -*-
"""把剧本里的文字合成到 assets/gen 的空白纸张上，输出 assets/docs/*.jpg 和 *.pdf。
改了剧本文字后重新运行：python 素材脚本/make_docs.py
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parent.parent / '游戏' / 'assets'
OUT = ROOT / 'docs'
OUT.mkdir(exist_ok=True)
FONTS = Path('C:/Windows/Fonts')
INK = (38, 38, 42)      # 打印黑
PEN = (28, 44, 98)      # 蓝黑墨水
RED = (168, 38, 32)

def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)

def song(s): return font('simsun.ttc', s)
def hei(s): return font('simhei.ttf', s)
def kai(s): return font('simkai.ttf', s)


class Page:
    def __init__(self, base):
        random.seed(base)
        self.base = Image.open(ROOT / 'gen' / base).convert('RGB')
        self.ink = Image.new('RGB', self.base.size, 'white')
        self.d = ImageDraw.Draw(self.ink)

    def text(self, xy, s, f, fill=INK, anchor='ls'):
        self.d.text(xy, s, font=f, fill=fill, anchor=anchor)

    def hand(self, x, y, s, size=34, fill=PEN):
        """逐字轻微抖动，像手填。y 为基线。"""
        f = kai(size)
        for ch in s:
            self.d.text((x, y + random.uniform(-2.2, 2.2)), ch, font=f, fill=fill, anchor='ls')
            x += f.getlength(ch) + random.uniform(-.6, 1.4)

    def para(self, x, y, width, s, f, gap, fill=INK):
        line = ''
        for ch in s:
            if ch == '\n' or (f.getlength(line + ch) > width and ch not in '，。、；：」）'):
                self.text((x, y), line, f, fill)
                y += gap
                line = '' if ch == '\n' else ch
            else:
                line += ch
        if line:
            self.text((x, y), line, f, fill)
            y += gap
        return y

    def tick(self, x, y):
        self.d.line([(x - 12, y), (x - 3, y + 11), (x + 17, y - 17)], fill=PEN, width=4)

    def save(self, name):
        ink = self.ink.filter(ImageFilter.GaussianBlur(.45))
        out = ImageChops.multiply(self.base, ink)   # 正片叠底：纸纹和折痕透过墨迹
        out.save(OUT / (name + '.jpg'), quality=90)
        out.save(OUT / (name + '.pdf'), resolution=130)


def checklist():
    p = Page('paper-checklist-old.png')
    p.text((530, 135), '旧站巡检检查单', hei(52), anchor='ms')
    p.text((530, 188), '北浜站 · 复查用', song(28), anchor='ms')
    p.text((76, 278), '检查时间', song(26)); p.hand(200, 279, '21:50', 34)
    p.text((772, 278), '版次　旧版', song(26))
    items = ['站台门开合状态', '站台地面与防滑垫', '应急照明', '导向指示牌', 'B 侧站厅临时围挡（复查）',
             '楼梯扶手', '排水沟盖板', '消防箱', '广播与对讲']
    for i, item in enumerate(items):
        y = 357 + i * 59.4
        p.text((78, y), f'{i + 1}', song(27))
        p.text((128, y), item, song(29))
        if i != 4:
            p.tick(950, y - 8)
    p.d.ellipse([66, 357 + 4 * 59.4 - 36, 108, 357 + 4 * 59.4 + 10], outline=RED, width=4)
    p.hand(640, 357 + 4 * 59.4, '仍松动', 36, RED)
    p.text((78, 936), '备注', hei(28))
    p.hand(90, 1004, '第 5 项：B 侧站厅临时围挡仍松动。', 38)
    p.hand(90, 1066, '前轮标为已处理。', 38)
    p.text((78, 1403), '检查人', song(27)); p.hand(200, 1404, '周临', 46)
    p.text((668, 1403), '复核人', song(27))
    p.save('slip')


def initial_report():
    p = Page('paper-initial-report.png')
    p.text((527, 155), '事　件　初　报', hei(56), anchor='ms')
    p.text((76, 260), '送审批次', song(28)); p.text((352, 260), '1122-A　　北浜站', song(30))
    f = song(33)
    y = 370
    for s in ['一、22:36 在 A 侧站台边发现周临。',
              '二、23:04 接到死亡确认。',
              '三、在送审人提供的乘车码账户下未检出对应行程。',
              '四、现场复核签收 22:43。',
              '五、暂按发现位置登记。']:
        y = p.para(90, y, 870, s, f, 54) + 34
    p.text((705, 1250), '起草：许明', song(29))
    p.text((590, 1340), '现场复核签收：林知远　22:43', song(29))
    p.save('report')


def report_page(name, number, title, blocks, footer):
    p = Page('paper-report-page.png')
    p.text((64, 104), '旧站巡检复查 · 检查报告', song(28))
    p.text((954, 109), str(number), song(26), anchor='ms')
    p.text((527, 214), title, hei(42), anchor='ms')
    y = 310
    for s in blocks:
        y = p.para(96, y, 862, s, song(32), 54) + 30
    p.text((64, 1446), footer, song(24))
    p.save(name)


def duty_slip():
    p = Page('paper-duty-slip.png')
    p.text((527, 142), '车站当班记事底单', hei(44), anchor='ms')
    p.text((62, 200), '车站', song(26)); p.hand(212, 202, '北浜站', 32)
    p.text((542, 200), '班次', song(26)); p.hand(708, 202, '夜班', 32)
    p.text((62, 258), '日期', song(26)); p.hand(212, 260, '12 月 8 日', 32)
    p.text((436, 258), '当班人', song(26)); p.hand(560, 260, '陈', 34)
    for x, s in [(80, '序'), (153, '时间'), (476, '记　　事'), (824, '签名'), (947, '备注')]:
        p.text((x, 311), s, hei(26), anchor='ms')
    rows = [('1', '19:00', '接班。设备交接清点。', '陈'),
            ('2', '20:15', '站厅巡视。', '陈'),
            ('3', '21:30', '站台门巡视。', '陈'),
            ('4', '22:36', 'A 侧发现周临。', '陈'),
            ('', '', '当班人员看到时，人已经倒地。', '')]
    for i, (n, t, s, sign) in enumerate(rows):
        y = 354 + i * 42.8
        p.hand(70, y, n, 28); p.hand(120, y, t, 25); p.hand(204, y, s, 31); p.hand(808, y, sign, 30)
    p.save('ledger')


def call_slip():
    p = Page('paper-call-slip.png')
    p.text((523, 195), '接　报　条', hei(46), anchor='ms')
    p.text((523, 250), '北浜站调度台', song(26), anchor='ms')
    p.text((322, 380), '接报时间', hei(28)); p.hand(468, 381, '22:31', 40)
    p.text((322, 470), '来电人', hei(28)); p.hand(468, 471, '周临', 40)
    p.text((322, 564), '内容：', hei(28))
    p.hand(322, 678, '来电自述在 B 侧摔伤，', 33)
    p.hand(322, 786, '拟前往 A 侧等候。', 33)
    p.text((322, 1366), '联络人', hei(28)); p.hand(450, 1368, '唐雯', 42)
    p.save('receipt')


if __name__ == '__main__':
    checklist()
    initial_report()
    duty_slip()
    call_slip()
    report_page('pack', '1–7', '检查报告（第 1 至 7 项）', [
        '1　旧站巡检复查。现场记录分别归档。', '2　A 区情况见当班底单。',
        '3　B 区临时围挡是否处理，见复查记录。', '4　周临发起复查，项目附件另行签收。',
        '5　影像另存于交接批次。', '6　送审摘要：22:43 现场复核，林知远签收。',
        '7　附页列在原始归档目录。'], '批次 1122-A　送审版')
    report_page('p8', 8, '附页一　影像来源', ['照片来源：新加坡交流。', '短片为沪西项目手机回传。'], '批次 1122-A　归档附页')
    report_page('p9', 9, '附页二　机位说明', ['V1 在 B 侧持机，拍向 A 侧。', 'V2 是东厅固定机位。'], '批次 1122-A　归档附页')
    report_page('p10', 10, '附页三　修改记录', ['次日 08:20，许明提交。', '将「收件确认」改列「现场复核」，三项附页移出。'], '批次 1122-A　归档附页')
    print('done', sorted(f.name for f in OUT.glob('*.jpg')))
