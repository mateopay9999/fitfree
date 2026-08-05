#!/usr/bin/env python3
"""Servidor de MateoFit.

No hace nada inteligente: solo entrega los archivos al navegador. Toda la app
vive en el navegador y guarda los datos ahí. Sin base de datos, sin cuentas.

    python3 servidor.py
"""

import http.server
import socketserver
import webbrowser
import os
import sys

PUERTO = 8010
RAIZ = os.path.dirname(os.path.abspath(__file__))


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        # Sin caché de ninguna clase: cuando edites un archivo, el navegador tiene
        # que ver la versión nueva SIEMPRE. Si no, te vuelves loco creyendo que tu
        # cambio no funciona cuando en realidad ni lo ha leído.
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def send_head(self):
        # SimpleHTTPRequestHandler responde 304 "no ha cambiado" si el navegador
        # manda If-Modified-Since. En desarrollo eso estorba: lo desactivamos.
        for cabecera in ("If-Modified-Since", "If-None-Match"):
            while cabecera in self.headers:
                del self.headers[cabecera]
        return super().send_head()

    def log_message(self, formato, *args):
        pass  # sin ruido en la terminal


def main():
    os.chdir(RAIZ)
    socketserver.TCPServer.allow_reuse_address = True
    try:
        with socketserver.TCPServer(("", PUERTO), Manejador) as servidor:
            url = "http://localhost:%d" % PUERTO
            print("\n  MateoFit está en marcha")
            print("  " + url)
            print("\n  Para pararlo: Control + C\n")
            webbrowser.open(url)
            servidor.serve_forever()
    except OSError as e:
        print("\n  No se pudo abrir el puerto %d." % PUERTO)
        print("  Puede que ya haya otra copia de MateoFit abierta.")
        print("  Detalle: %s\n" % e)
        sys.exit(1)
    except KeyboardInterrupt:
        print("\n  MateoFit parado. Tus datos siguen guardados en el navegador.\n")


if __name__ == "__main__":
    main()
