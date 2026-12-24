"""Local-only preview. Serve the app without exposing contributor or design files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import os

PUBLIC = set("""
index.html projectile.html app.js shared.js viewer.js scene-gl.js physics.js chemistry.js
biology.js projectile.js library.css style.css mayon.webp mango.webp durian.webp grass.webp orbit.webp orbit.js earth-maps.js
""".split())


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path != "/" and path[1:] not in PUBLIC:
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parent)
    with ThreadingHTTPServer(("127.0.0.1", 8765), Preview) as server:
        print("Alamanac at http://127.0.0.1:8765/")
        server.serve_forever()
