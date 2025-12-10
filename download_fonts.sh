#!/bin/bash
# Script para descargar fuentes DM Sans

cd "$(dirname "$0")"
mkdir -p assets/fonts

# Descargar fuentes DM Sans desde Google Fonts CDN (usando URLs conocidas)
echo "Descargando fuentes DM Sans..."

# Usar curl con referer de Google Fonts para obtener las URLs correctas
curl -s -H "User-Agent: Mozilla/5.0" -H "Referer: https://fonts.googleapis.com/" \
  "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;500;700&display=swap" \
  > /tmp/dm-sans-temp.css

# Extraer URLs de fuentes
grep -o "https://fonts.gstatic.com[^)]*" /tmp/dm-sans-temp.css | sort -u | while read url; do
  filename=$(basename "$url" | cut -d'?' -f1)
  if [[ "$filename" == *.woff2 ]]; then
    echo "Descargando: $filename"
    curl -L -H "Referer: https://fonts.googleapis.com/" "$url" -o "assets/fonts/$filename"
  fi
done

rm /tmp/dm-sans-temp.css
echo "Fuentes descargadas"
