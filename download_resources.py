#!/usr/bin/env python3
"""Script para descargar recursos externos y actualizar referencias"""

import os
import re
import urllib.request
import urllib.parse
from pathlib import Path


def download_file(url, filepath):
    """Descarga un archivo desde una URL"""
    print(f"Descargando {url} -> {filepath}")
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    urllib.request.urlretrieve(url, filepath)
    print(f"✓ Descargado: {filepath}")


def download_font_awesome_fonts():
    """Descarga las fuentes de Font Awesome"""
    # URLs comunes de Font Awesome fonts
    font_urls = [
        "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2",
        "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-regular-400.woff2",
        "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2",
    ]

    os.makedirs("assets/webfonts", exist_ok=True)
    for url in font_urls:
        filename = os.path.basename(url)
        filepath = f"assets/webfonts/{filename}"
        download_file(url, filepath)


def download_dm_sans_fonts():
    """Descarga las fuentes DM Sans desde Google Fonts"""
    # URLs directas de las fuentes DM Sans
    font_urls = {
        "DM_Sans_400.woff2": "https://fonts.gstatic.com/s/dmsans/v14/rP2Hp2ywxg089UriCZOIHQ.woff2",
        "DM_Sans_500.woff2": "https://fonts.gstatic.com/s/dmsans/v14/rP2Cp2ywxg089UriAWCrOB8D.woff2",
        "DM_Sans_700.woff2": "https://fonts.gstatic.com/s/dmsans/v14/rP2Cp2ywxg089UriASitOB8D.woff2",
    }

    os.makedirs("assets/fonts", exist_ok=True)
    for filename, url in font_urls.items():
        filepath = f"assets/fonts/{filename}"
        download_file(url, filepath)

    # Crear CSS local para DM Sans
    css_content = """/* DM Sans Font - Local */
@font-face {
  font-family: 'DM Sans';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('../fonts/DM_Sans_400.woff2') format('woff2');
}
@font-face {
  font-family: 'DM Sans';
  font-style: normal;
  font-weight: 500;
  font-display: swap;
  src: url('../fonts/DM_Sans_500.woff2') format('woff2');
}
@font-face {
  font-family: 'DM Sans';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('../fonts/DM_Sans_700.woff2') format('woff2');
}
"""
    with open("assets/css/dm-sans.css", "w") as f:
        f.write(css_content)
    print("✓ Creado: assets/css/dm-sans.css")


def update_font_awesome_css():
    """Actualiza el CSS de Font Awesome para usar fuentes locales"""
    css_path = "assets/css/font-awesome.min.css"
    if not os.path.exists(css_path):
        return

    with open(css_path, "r") as f:
        content = f.read()

    # Reemplazar URLs de fuentes con rutas locales
    content = re.sub(
        r"url\(['\"]?https://cdnjs\.cloudflare\.com/ajax/libs/font-awesome/6\.4\.0/webfonts/([^'\"]+)['\"]?\)",
        r"url('../webfonts/\1')",
        content,
    )

    with open(css_path, "w") as f:
        f.write(content)
    print("✓ Actualizado: assets/css/font-awesome.min.css")


if __name__ == "__main__":
    print("Descargando recursos externos...")
    download_font_awesome_fonts()
    download_dm_sans_fonts()
    update_font_awesome_css()
    print("\n✓ Todos los recursos han sido descargados!")
