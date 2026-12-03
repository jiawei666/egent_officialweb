#!/usr/bin/env python3
"""本地预览：关闭缓存，改完文件刷新即可看到。"""

import http.server
import socketserver

PORT = 4173


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, *args):
        pass


with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
    print(f"http://localhost:{PORT}/")
    httpd.serve_forever()
