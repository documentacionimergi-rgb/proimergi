#!/usr/bin/env python3
"""Script para configurar fuentes locales"""

import os
import re
import urllib.request
import urllib.parse


def get_font_urls():
    """Obtiene las URLs de las fuentes desde Google Fonts"""
    url = "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;500;700&display=swap"
    req = urllib.request.Request(url)
    req.add_header(
        "User-Agent",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36",
    )
    req.add_header("Referer", "https://fonts.googleapis.com/")

    try:
        with urllib.request.urlopen(req) as response:
            css = response.read().decode("utf-8")
            # Buscar todas las URLs de fuentes
            urls = re.findall(r"url\(([^)]+)\)", css)
            font_urls = []
            for u in urls:
                u = u.strip("'\"")
                if "woff2" in u and "fonts.gstatic.com" in u:
                    font_urls.append(u)
            return font_urls, css
    except Exception as e:
        print(f"Error obteniendo URLs: {e}")
        return [], ""


def download_font(url, filepath):
    """Descarga una fuente"""
    try:
        req = urllib.request.Request(url)
        req.add_header("Referer", "https://fonts.googleapis.com/")
        urllib.request.urlretrieve(url, filepath)
        return True
    except Exception as e:
        print(f"Error descargando {url}: {e}")
        return False


def create_local_css(font_files, original_css):
    """Crea el CSS local con las rutas correctas"""
    css_content = """/* DM Sans Font - Local */
"""

    # Mapear pesos de fuente
    weight_map = {"400": "400", "500": "500", "700": "700"}

    for font_file in font_files:
        if "400" in font_file or "Regular" in font_file:
            weight = "400"
        elif "500" in font_file or "Medium" in font_file:
            weight = "500"
        elif "700" in font_file or "Bold" in font_file:
            weight = "700"
        else:
            continue

        css_content += f"""@font-face {{
  font-family: 'DM Sans';
  font-style: normal;
  font-weight: {weight};
  font-display: swap;
  src: url('../fonts/{os.path.basename(font_file)}') format('woff2');
}}
"""

    return css_content


def main():
    os.makedirs("assets/fonts", exist_ok=True)
    os.makedirs("assets/css", exist_ok=True)

    print("Obteniendo URLs de fuentes...")
    font_urls, original_css = get_font_urls()

    if not font_urls:
        print("No se pudieron obtener las URLs. Usando URLs conocidas...")
        # URLs conocidas de DM Sans
        font_urls = [
            "https://fonts.gstatic.com/s/dmsans/v14/rP2Hp2ywxg089UriCZOIHQ.woff2",  # 400
            "https://fonts.gstatic.com/s/dmsans/v14/rP2Cp2ywxg089UriAWCrOB8D.woff2",  # 500
            "https://fonts.gstatic.com/s/dmsans/v14/rP2Cp2ywxg089UriASitOB8D.woff2",  # 700
        ]

    print(f"Descargando {len(font_urls)} fuentes...")
    downloaded_files = []

    for i, url in enumerate(font_urls, 1):
        filename = f"DM_Sans_{400 + (i-1)*150 if i <= 3 else 400}.woff2"
        filepath = f"assets/fonts/{filename}"

        if download_font(url, filepath):
            downloaded_files.append(filepath)
            print(f"✓ Descargado: {filename}")
        else:
            # Intentar con nombre alternativo
            alt_filename = os.path.basename(url).split("?")[0]
            alt_filepath = f"assets/fonts/{alt_filename}"
            if download_font(url, alt_filepath):
                downloaded_files.append(alt_filepath)
                print(f"✓ Descargado: {alt_filename}")

    # Crear CSS local
    if downloaded_files:
        css_content = create_local_css(downloaded_files, original_css)
        with open("assets/css/dm-sans.css", "w") as f:
            f.write(css_content)
        print(f"\n✓ CSS local creado: assets/css/dm-sans.css")
        print(f"✓ {len(downloaded_files)} fuentes descargadas")
    else:
        print(
            "\n⚠ No se pudieron descargar las fuentes. El CSS usará Google Fonts como fallback."
        )


if __name__ == "__main__":
    main()
