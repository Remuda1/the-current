import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_FILE = ROOT / "articles-data.js"
MAX_BODY = 25 * 1024 * 1024


class CurrentHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        if self.path.endswith((".js", ".html")):
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/articles" or self.client_address[0] not in {"127.0.0.1", "::1"}:
            self.send_error(404)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length <= 0 or length > MAX_BODY:
                raise ValueError("Article data is too large")
            articles = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(articles, list):
                raise ValueError("Article data must be a list")
            required = {"id", "title", "body", "status", "categories"}
            if any(not isinstance(item, dict) or not required.issubset(item) for item in articles):
                raise ValueError("Article data is not valid")
            payload = "window.__CURRENT_ARTICLES__ = " + json.dumps(articles, ensure_ascii=False, separators=(",", ":")) + ";\n"
            temporary = DATA_FILE.with_suffix(".tmp")
            temporary.write_text(payload, encoding="utf-8")
            os.replace(temporary, DATA_FILE)
            self.send_response(204)
            self.end_headers()
        except (ValueError, json.JSONDecodeError) as error:
            self.send_error(400, str(error))
        except OSError:
            self.send_error(500, "Could not save article data")


if __name__ == "__main__":
    address = ("127.0.0.1", 4173)
    print(f"The Current is running at http://{address[0]}:{address[1]}/index.html")
    ThreadingHTTPServer(address, CurrentHandler).serve_forever()
