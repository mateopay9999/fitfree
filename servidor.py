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
        # Sin caché: así, cuando cambie el código, el navegador ve la versión nueva.
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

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
