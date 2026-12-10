#!/usr/bin/env python3
"""Servidor de FitFree.

No hace nada inteligente: solo entrega los archivos al navegador. Toda la app
vive en el navegador y guarda los datos ahí. Sin base de datos, sin cuentas.

    python3 servidor.py
"""

import http.server
import webbrowser
import os
import sys

PUERTO = 8010
RAIZ = os.path.dirname(os.path.abspath(__file__))


class Manejador(http.server.SimpleHTTPRequestHandler):
    # Python responde en HTTP/1.0 por defecto. Los navegadores piden 1.1 para
    # registrar un service worker, y sin él la app no se instala.
    protocol_version = "HTTP/1.1"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        # Sin caché de ninguna clase: cuando edites un archivo, el navegador tiene
        # que ver la versión nueva SIEMPRE. Si no, te vuelves loco creyendo que tu
        # cambio no funciona cuando en realidad ni lo ha leído.
        #
        # Excepción: sw.js. WebKit (Safari) se niega a registrar un service worker
        # cuyo script venga con "no-store", y sin service worker la app no se puede
        # instalar ni funciona sin conexión. Para él usamos "no-cache", que también
        # obliga a revalidar en cada carga pero sí deja guardarlo.
        if self.path.split("?")[0].endswith("sw.js"):
            self.send_header("Cache-Control", "no-cache, must-revalidate, max-age=0")
        else:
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
    # ThreadingHTTPServer, no TCPServer: con HTTP/1.1 el navegador deja la conexión
    # abierta para reutilizarla, y un servidor de un solo hilo se quedaría esperando
    # ahí mientras el resto de archivos no llegan nunca.
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    http.server.ThreadingHTTPServer.daemon_threads = True
    try:
        with http.server.ThreadingHTTPServer(("", PUERTO), Manejador) as servidor:
            url = "http://localhost:%d" % PUERTO
            print("\n  FitFree está en marcha")
            print("  " + url)
            print("\n  Para pararlo: Control + C\n")
            webbrowser.open(url)
            servidor.serve_forever()
    except OSError as e:
        print("\n  No se pudo abrir el puerto %d." % PUERTO)
        print("  Puede que ya haya otra copia de FitFree abierta.")
        print("  Detalle: %s\n" % e)
        sys.exit(1)
    except KeyboardInterrupt:
        print("\n  FitFree parado. Tus datos siguen guardados en el navegador.\n")


if __name__ == "__main__":
    main()
