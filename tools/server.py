#!/usr/bin/env python3
"""Local server for Kringspel: serves the site and imitates the part of Firebase that online.js uses.

    python3 tools/server.py          this computer only: http://localhost:4178
    python3 tools/server.py --lan    also other devices on the same network

Sessions live in memory and disappear when the server stops. The checks in allowed() mirror
database.rules.json; change them together.
"""
import argparse, functools, json, os, queue, re, secrets, socket, threading, time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lock = threading.RLock()
sessions, tokens, refreshers, listeners = {}, {}, {}, {}


def is_int(v): return isinstance(v, (int, float)) and not isinstance(v, bool)


def valid_meta(m):
    return isinstance(m, dict) and set(m) == {"host", "status", "round", "events", "created"} and m["status"] in ("lobby", "play", "end") \
        and is_int(m["round"]) and 0 <= m["round"] <= 20 and isinstance(m["events"], str) and is_int(m["created"])


def valid_team(t):
    return isinstance(t, dict) and set(t) == {"naam", "round", "ready", "state"} and isinstance(t["naam"], str) and 0 < len(t["naam"]) <= 20 \
        and is_int(t["round"]) and is_int(t["ready"]) and isinstance(t["state"], str) and len(t["state"]) <= 6000


def allowed(uid, keys, new):
    """new is the full value after the write, or None for a delete."""
    code, rest = keys[0], keys[1:]
    s = sessions.get(code, {})
    meta, teams = s.get("meta"), s.get("teams", {})
    host = meta and meta["host"]
    if not re.fullmatch(r"[A-Z2-9]{5}", code): return False
    if not rest: return new is None and host == uid
    if rest == ["meta"]: return valid_meta(new) and new["host"] == uid and host in (None, uid)
    if len(rest) == 2 and rest[0] == "teams":
        if new is None: return uid in (rest[1], host)
        return meta is not None and uid == rest[1] and valid_team(new) and (uid in teams or meta["status"] == "lobby")
    return False


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a): pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, value, status=200):
        body = (value if isinstance(value, str) else json.dumps(value)).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self): return self.rfile.read(int(self.headers.get("Content-Length") or 0)).decode()

    def new_token(self, uid):
        t, r = secrets.token_urlsafe(24), secrets.token_urlsafe(24)
        tokens[t], refreshers[r] = uid, uid
        return t, r

    def do_POST(self):
        data, path = self.body(), urlparse(self.path).path
        if path == "/__dev/signUp":
            uid = secrets.token_hex(10)
            t, r = self.new_token(uid)
            return self.reply({"localId": uid, "idToken": t, "refreshToken": r, "expiresIn": "3600"})
        if path == "/__dev/token":
            uid = refreshers.get(parse_qs(data).get("refresh_token", [""])[0])
            if not uid: return self.reply({"error": "INVALID_REFRESH_TOKEN"}, 400)
            t, r = self.new_token(uid)
            return self.reply({"user_id": uid, "id_token": t, "refresh_token": r, "expires_in": "3600"})
        self.reply({"error": "not found"}, 404)

    def db(self):
        u = urlparse(self.path)
        m = re.fullmatch(r"/__dev/db/sessions/([^?]+)\.json", u.path)
        uid = tokens.get(parse_qs(u.query).get("auth", [""])[0])
        return (m.group(1).split("/") if m else None), uid

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/__dev/ping": return self.reply("kringspel")
        if not path.startswith("/__dev/"): return super().do_GET()
        keys, uid = self.db()
        if not keys: return self.reply({"error": "not found"}, 404)
        if not uid: return self.reply({"error": "Permission denied"}, 401)
        if "text/event-stream" in self.headers.get("Accept", ""): return self.stream(keys[0])
        with lock:
            node = sessions
            for k in keys: node = (node or {}).get(k)
            self.reply(node)

    def stream(self, code):
        q = queue.Queue()
        with lock:
            listeners.setdefault(code, []).append(q)
            q.put(("put", {"path": "/", "data": json.loads(json.dumps(sessions.get(code)))}))
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True
        try:
            while True:
                try: kind, msg = q.get(timeout=15)
                except queue.Empty: kind, msg = "keep-alive", None
                self.wfile.write(f"event: {kind}\ndata: {json.dumps(msg)}\n\n".encode())
                self.wfile.flush()
        except OSError: pass
        finally:
            with lock: listeners[code].remove(q)

    def write(self, method):
        raw = self.body()
        keys, uid = self.db()
        if not keys: return self.reply({"error": "not found"}, 404)
        data = json.loads(raw) if raw else None
        with lock:
            parent = sessions
            for k in keys[:-1]: parent = parent.get(k, {})
            new = {**(parent.get(keys[-1]) or {}), **data} if method == "PATCH" else data
            if not uid or not allowed(uid, keys, new): return self.reply({"error": "Permission denied"}, 401)
            node = sessions
            for k in keys[:-1]: node = node.setdefault(k, {})
            if new is None: node.pop(keys[-1], None)
            else: node[keys[-1]] = new
            for q in listeners.get(keys[0], []):
                q.put(("patch" if method == "PATCH" else "put", {"path": "/" + "/".join(keys[1:]), "data": data}))
        self.reply(data)

    def do_PUT(self): self.write("PUT")
    def do_PATCH(self): self.write("PATCH")
    def do_DELETE(self): self.write("DELETE")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=4178)
    ap.add_argument("--lan", action="store_true", help="let other devices on this network join")
    a = ap.parse_args()
    srv = ThreadingHTTPServer(("0.0.0.0" if a.lan else "127.0.0.1", a.port), functools.partial(Handler, directory=ROOT))
    srv.daemon_threads = True
    print(f"Kringspel: http://localhost:{a.port}", flush=True)
    if a.lan:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try: s.connect(("192.0.2.1", 9)); print(f"Andere toestellen: http://{s.getsockname()[0]}:{a.port}", flush=True)
        except OSError: pass
        finally: s.close()
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
