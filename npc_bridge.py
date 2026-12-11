#!/usr/bin/env python3
"""《末班车之后》本机中转程序。

作用：1. 提供游戏页面；2. 接收网页发来的“NPC 闲聊”请求，交给你电脑上的 AI 工具，再把一两句话还给网页。
只用 Python 标准库。只监听本机 127.0.0.1。不保存、不打印任何对话内容。
配置：同目录的 npc-bridge.json，见 npc-bridge.example.json。
"""
import functools, json, os, shutil, subprocess, sys, tempfile, threading, urllib.error, urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.join(HERE, '游戏')
CONFIG = os.path.join(HERE, 'npc-bridge.json')
LIMIT = threading.Semaphore(2)

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass


def load_config():
    cfg = {'adapter': 'none', 'port': 8746, 'timeout': 25}
    try:
        with open(CONFIG, encoding='utf-8') as handle:
            cfg.update(json.load(handle))
    except FileNotFoundError:
        pass
    except Exception as error:
        print('npc-bridge.json 读取失败：', error)
    return cfg


CFG = load_config()


def available():
    adapter = CFG.get('adapter', 'none')
    if adapter == 'claude':
        return shutil.which(CFG.get('exe', 'claude')) is not None
    if adapter == 'command':
        command = CFG.get('command') or []
        return bool(command) and shutil.which(command[0]) is not None
    if adapter == 'openai':
        return bool(CFG.get('base_url') and CFG.get('model') and (CFG.get('api_key') or os.environ.get(CFG.get('api_key_env', ''))))
    return False


def run(command, stdin_text, timeout):
    with tempfile.TemporaryDirectory() as empty:  # 在空目录里运行，避免读到别的项目文件
        done = subprocess.run(command, input=stdin_text, capture_output=True, text=True, encoding='utf-8',
                              timeout=timeout, cwd=empty)
    if done.returncode != 0:
        raise RuntimeError('命令返回 %s' % done.returncode)
    return done.stdout


def ask_claude(system, user):
    exe = shutil.which(CFG.get('exe', 'claude'))
    with tempfile.NamedTemporaryFile('w', suffix='.txt', delete=False, encoding='utf-8') as handle:
        handle.write(system)
        path = handle.name
    try:
        command = [exe, '-p', '--model', CFG.get('model', 'haiku'), '--tools', '', '--setting-sources', '',
                   '--no-session-persistence', '--output-format', 'text', '--system-prompt-file', path]
        return run(command, user, CFG.get('timeout', 25))
    finally:
        os.unlink(path)


def ask_command(system, user):
    # 通用命令：{system} {user} {prompt} 会被替换；stdin 默认把 系统提示+对话 一起写进去
    prompt = system + '\n\n' + user
    command = [part.replace('{system}', system).replace('{user}', user).replace('{prompt}', prompt) for part in CFG['command']]
    mode = CFG.get('stdin', 'prompt')
    stdin_text = prompt if mode == 'prompt' else user if mode == 'user' else None
    return run(command, stdin_text, CFG.get('timeout', 25))


def ask_openai(system, user):
    key = CFG.get('api_key') or os.environ.get(CFG.get('api_key_env', ''), '')
    body = json.dumps({'model': CFG['model'], 'max_tokens': 150, 'temperature': 0.8,
                       'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}]}).encode('utf-8')
    request = urllib.request.Request(CFG['base_url'].rstrip('/') + '/chat/completions', data=body,
                                     headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key})
    with urllib.request.urlopen(request, timeout=CFG.get('timeout', 25)) as response:
        return json.load(response)['choices'][0]['message']['content']


ADAPTERS = {'claude': ask_claude, 'command': ask_command, 'openai': ask_openai}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def local_only(self):
        host = self.headers.get('Host', '').rsplit(':', 1)[0]
        origin = self.headers.get('Origin', '')
        ok_origin = not origin or origin.split('//', 1)[-1].rsplit(':', 1)[0] in ('127.0.0.1', 'localhost')
        return host in ('127.0.0.1', 'localhost') and ok_origin

    def reply(self, code, payload):
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self.local_only():
            return self.reply(403, {'error': 'forbidden'})
        if self.path.split('?')[0] == '/npc/health':
            return self.reply(200, {'ok': available(), 'adapter': CFG.get('adapter', 'none')})
        return super().do_GET()

    def do_POST(self):
        if not self.local_only() or self.path != '/npc':
            return self.reply(403, {'error': 'forbidden'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if size <= 0 or size > 8192:
                return self.reply(413, {'error': 'size'})
            payload = json.loads(self.rfile.read(size).decode('utf-8'))
            system, user = str(payload['system'])[:3000], str(payload['user'])[:3000]
        except Exception:
            return self.reply(400, {'error': 'bad request'})
        if not available():
            return self.reply(503, {'error': 'adapter unavailable'})
        if not LIMIT.acquire(timeout=1):
            return self.reply(429, {'error': 'busy'})
        try:
            say = ADAPTERS[CFG['adapter']](system, user).strip()[:400]
            return self.reply(200, {'say': say})
        except Exception as error:
            return self.reply(502, {'error': type(error).__name__})
        finally:
            LIMIT.release()


def main():
    port = int(CFG.get('port', 8746))
    server = ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=GAME))
    print('游戏地址：http://127.0.0.1:%d/' % port)
    print('NPC 闲聊 AI：%s（%s）' % (CFG.get('adapter', 'none'), '可用' if available() else '不可用，将使用规则回复'))
    print('关闭这个窗口即停止。')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
