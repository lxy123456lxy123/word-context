# -*- coding: utf-8 -*-
"""词境填空本地服务：静态页面 + AI 接口中转（绕过浏览器跨域限制）"""
import json
import urllib.request
import urllib.error
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

PORT = 8765


class Handler(SimpleHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')

    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'content-type')
        self.end_headers()

    def do_POST(self):
        if self.path != '/llmproxy':
            self.send_error(404)
            return
        length = int(self.headers.get('Content-Length', 0))
        try:
            payload = json.loads(self.rfile.read(length) or b'{}')
            url = payload.get('url', '')
            method = payload.get('method', 'POST')
            headers = payload.get('headers', {})
            body = payload.get('body')
            if not url.startswith('https://'):
                raise ValueError('bad url')
            data = json.dumps(body).encode('utf-8') if body is not None else None
            req = urllib.request.Request(url, data=data, headers=headers, method=method)
            with urllib.request.urlopen(req, timeout=360) as resp:
                out, code = resp.read(), resp.status
        except urllib.error.HTTPError as e:
            out, code = e.read(), e.code
        except Exception as e:
            out, code = json.dumps({'error': str(e)}).encode('utf-8'), 502
        self.send_response(code)
        self._cors()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *args):
        pass


if __name__ == '__main__':
    print('词境填空已启动: http://localhost:%d （保持本窗口打开）' % PORT)
    ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
