"""Gutterbugs dev server: serves ./game and lets dev mode save exports.

GET  /...                  static files from game/
POST /save?name=FILE       writes the request body to game/exports/FILE
                           (name is reduced to a safe basename; only .json .md .png .txt allowed)
Listens on 127.0.0.1 only.
"""
import base64, http.server, os, re, sys, urllib.parse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')
EXPORTS = os.path.join(ROOT, 'exports')
ALLOWED = ('.json', '.md', '.png', '.txt', '.js')
MAX = 32 * 1024 * 1024


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        u = urllib.parse.urlparse(self.path)
        if u.path != '/save':
            return self.send_error(404)
        name = urllib.parse.parse_qs(u.query).get('name', [''])[0]
        name = re.sub(r'[^A-Za-z0-9._-]', '_', os.path.basename(name))
        if not name or not name.lower().endswith(ALLOWED):
            return self.send_error(400, 'bad name')
        n = int(self.headers.get('Content-Length', 0))
        if n <= 0 or n > MAX:
            return self.send_error(413)
        body = self.rfile.read(n)
        if name.lower().endswith('.png') and body.startswith(b'data:'):
            body = base64.b64decode(body.split(b',', 1)[1])
        os.makedirs(EXPORTS, exist_ok=True)
        with open(os.path.join(EXPORTS, name), 'wb') as f:
            f.write(body)
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain')
        self.end_headers()
        self.wfile.write(('saved exports/' + name).encode())


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
