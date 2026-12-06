#!/usr/bin/env bash
cd "$(dirname "$0")"
port=8765
echo "Trên máy này: http://127.0.0.1:${port}/"
lan=$(hostname -I 2>/dev/null | awk '{print $1}')
if [ -n "$lan" ]; then
  echo "Điện thoại cùng Wi-Fi: http://${lan}:${port}/"
fi
echo "Mở hai tab để chơi với nhau. Tắt bằng Ctrl+C."
exec python3 - "$port" <<'PY'
import os
import sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        local = self.translate_path(path)
        if path not in ("/", "/index.html") and not os.path.exists(local):
            self.path = "/index.html"
        return super().do_GET()

class Server(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

port = int(sys.argv[1])
server = Server(("0.0.0.0", port), Handler)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
finally:
    server.server_close()
    print(f"Đã tắt cổng {port}.", flush=True)
PY
