#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
本地代理 —— 解决 file:// 打开时调 API 被 CORS 拦掉的问题。

为什么需要它：
  直接双击 index.html 打开时，页面地址是 file://…，浏览器发请求时 Origin 是 "null"，
  不少 API 会直接拒绝（表现是"连不上"）。这个脚本在你本机起一个小服务器：
    · 把网页从 http://127.0.0.1:8765/ 提供出去（有了正常的 Origin）
    · 把 /__proxy/<真实地址> 的请求原样转发给 API，再把流式响应原样送回来

用法：
  cd c-course/web
  python3 本地代理.py
  然后在浏览器打开 http://127.0.0.1:8765/index.html

  在"接口设置"里点一下「走本地代理」，接口地址会自动变成
    http://127.0.0.1:8765/__proxy/https://api.deepseek.com/v1
  密钥仍然从页面发出，代理只是转发，不保存、不记录。

只监听 127.0.0.1，外面连不进来。按 Ctrl+C 停止。
"""

import os
import sys
import urllib.request
import urllib.error
import http.server
import socketserver

PORT = 8765
ROOT = os.path.dirname(os.path.abspath(__file__))
PREFIX = "/__proxy/"

HOP_BY_HOP = {
    "host", "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailers", "transfer-encoding", "upgrade", "content-length",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    # ---------- 公共：CORS 头 ----------
    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, fmt, *args):
        # 不打日志，避免把请求内容（含密钥头）落盘
        pass

    # ---------- 转发 ----------
    def do_POST(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404, "只有 /__proxy/ 开头的请求会被转发")
            return

        target = self.path[len(PREFIX):]
        if not target.startswith(("http://", "https://")):
            self.send_error(400, "目标地址必须以 http:// 或 https:// 开头")
            return

        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length) if length else b""

        req = urllib.request.Request(target, data=body, method="POST")
        for k, v in self.headers.items():
            if k.lower() in HOP_BY_HOP:
                continue
            req.add_header(k, v)
        if not req.has_header("Content-Type"):
            req.add_header("Content-Type", "application/json")

        try:
            upstream = urllib.request.urlopen(req, timeout=120)
        except urllib.error.HTTPError as e:
            upstream = e           # 4xx/5xx 也照样把响应体透回去，让页面自己解释
        except Exception as e:
            msg = ("代理连不上目标：%s\n目标地址：%s" % (e, target)).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(msg)))
            self.end_headers()
            self.wfile.write(msg)
            return

        status = getattr(upstream, "status", None) or upstream.getcode() or 200
        ctype = upstream.headers.get("Content-Type", "application/json; charset=utf-8")
        self.send_response(status)
        self.send_header("Content-Type", ctype)

        chunked = "text/event-stream" in ctype
        if chunked:
            # 流式：不声明长度，边读边写
            self.send_header("Connection", "close")
            self.end_headers()
            try:
                while True:
                    piece = upstream.read(1024)
                    if not piece:
                        break
                    self.wfile.write(piece)
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                pass          # 用户点了"停止"
            self.close_connection = True
            return

        data = upstream.read()
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print("端口 %d 被占用了。改 PORT 再试，或者先关掉上次的进程。" % PORT)
        return 1

    print("本地代理已启动：")
    print("  打开  http://127.0.0.1:%d/index.html" % PORT)
    print("  接口地址里点「走本地代理」，或手动写成")
    print("  http://127.0.0.1:%d/__proxy/https://api.deepseek.com/v1" % PORT)
    print("按 Ctrl+C 停止。")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
