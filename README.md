# 末班车之后

一款手机界面的网页推理游戏，改编自柯南·道尔的《布鲁斯-帕廷顿计划》，故事放在上海一座地铁旧站。

你是外包交接员林知远。昨晚 22:43 你签收了一份资料包，随后同事周临在站台边被发现，你成了被怀疑的人。今天之内你要交一份说明：翻微信、邮件、短信、通话录音、监控截图、纸质附页，自己判断哪些说法站得住。

游戏里的截图、录像、文件、录音，都可以交给**你自己的 AI**（ChatGPT、Claude 等）一起分析。游戏不读取你 AI 的回答，结论要你自己填。

## 怎么玩

纯静态网页，不用安装，不联网也能玩：

1. 下载本仓库（右上角 Code → Download ZIP）并解压。
2. 双击 `游戏/index.html`，用浏览器打开。手机、电脑都可以。

存档在浏览器本地。一局约 1–2 小时（游戏内时钟：现实 1 分钟 = 游戏 6 分钟）。

可选：NPC 闲聊可以接 AI。Windows 上双击 `启动游戏.bat`（本机中转，端口 8746），配置参照 `npc-bridge.example.json` 复制成 `npc-bridge.json`。不接也能完整通关。

### 打完整发布包

```
python 素材脚本/build_release.py
```

生成 `发布/末班车之后.zip`，根目录里另附给 AI 用的看图方法（`.claude/skills/street-detail`、`.agents/skills/street-detail`、`看图指南.md`）。

## 目录

- `游戏/`：游戏本体（HTML/CSS/JS 和素材）。
- `剧本与时间线_v0.*.md`：案情、规则与设计记录。
- `素材脚本/`：生成纸质文件、视频帧、配音、背景音和发布包的脚本。
- `协作区/`：开发过程中的任务单、测试结果和自动试玩脚本。
- `游戏_桌面版备份/`：最早的电脑桌面版，已不再维护。

## 出处

- 三张街景照片来自 Wikimedia Commons，许可 CC BY-SA 4.0，作者与原链接见 [`游戏/assets/CREDITS.md`](游戏/assets/CREDITS.md)，游戏内照片下方也有出处。
- 部分人物与场景图片、配音由 AI 工具生成；配音另有微软 Edge 神经语音版本作为兜底。

## 版权

All rights reserved by the author unless stated otherwise; street photos CC BY-SA 4.0 as per CREDITS.md.
