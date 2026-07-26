import http.server
import os
import socketserver
import threading

PORT = 5173


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/shutdown":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"stopping")
            threading.Thread(target=self.server.shutdown, daemon=True).start()
            return
        self.send_error(404)

    def do_GET(self):
        if self.path == "/shutdown":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"stopping")
            threading.Thread(target=self.server.shutdown, daemon=True).start()
            return
        super().do_GET()


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Wish Studio: http://localhost:{PORT}")
        httpd.serve_forever()
