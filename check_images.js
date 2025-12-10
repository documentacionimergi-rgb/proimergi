const { chromium } = require('playwright');
const path = require('path');

(async () => {
    const browser = await chromium.launch({ headless: false });
    const page = await browser.newPage();
    const filePath = path.resolve(__dirname, 'index.html');
    const url = 'file://' + filePath;

    console.log('📄 Cargando página:', url);

    await page.goto(url, { waitUntil: 'networkidle' });

    // Esperar a que todas las imágenes se carguen
    await page.evaluate(async () => {
        const images = Array.from(document.images);
        await Promise.all(
            images.map((img) => {
                if (img.complete) return Promise.resolve();
                return new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                });
            })
        );
    });

    // Obtener información de todas las imágenes
    const imagesInfo = await page.evaluate(() => {
        const images = Array.from(document.images);
        return images.map((img, index) => ({
            index: index + 1,
            src: img.src,
            alt: img.alt,
            complete: img.complete,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            loaded: img.complete && img.naturalWidth > 0,
            visible: img.offsetWidth > 0 && img.offsetHeight > 0,
        }));
    });

    console.log('\n📸 Estado de todas las imágenes:');
    console.log('='.repeat(60));
    imagesInfo.forEach((img) => {
        const status = img.loaded ? '✅' : '❌';
        const filename = img.src.split('/').pop() || img.src.split('\\').pop();
        console.log(`${status} Imagen ${img.index}: ${filename}`);
        console.log(`   Alt: ${img.alt}`);
        console.log(`   Cargada: ${img.loaded} | Visible: ${img.visible}`);
        console.log(`   Dimensiones: ${img.naturalWidth}x${img.naturalHeight}`);
        console.log(`   URL: ${img.src}`);
        console.log('');
    });

    const loadedCount = imagesInfo.filter((img) => img.loaded).length;
    console.log(`\n📊 Resumen: ${loadedCount}/${imagesInfo.length} imágenes cargadas correctamente`);

    await browser.close();
})();
