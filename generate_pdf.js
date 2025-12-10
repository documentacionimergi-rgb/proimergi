const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
    const browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();

    // Configurar viewport para mejor renderizado
    await page.setViewport({
        width: 1200,
        height: 1600,
        deviceScaleFactor: 2, // Mejor calidad de imágenes
    });

    // Ruta del archivo local - usar file:// para archivos locales
    const filePath = path.resolve(__dirname, 'index.html');
    const url = 'file://' + filePath;

    console.log('📄 Cargando página:', url);
    console.log('📁 Directorio de trabajo:', __dirname);

    // Configurar interceptores para asegurar carga de imágenes
    await page.setRequestInterception(true);
    page.on('request', (request) => {
        // Permitir todas las solicitudes, especialmente imágenes
        request.continue();
    });

    // Espera a que cargue todo (fonts, images, Tailwind, etc.)
    await page.goto(url, {
        waitUntil: 'networkidle0',
        timeout: 30000,
    });

    console.log('⏳ Esperando a que carguen las fuentes...');
    // Esperar a que las fuentes se carguen
    await page.evaluate(() => document.fonts.ready);

    console.log('⏳ Esperando a que carguen todas las imágenes...');

    // Función mejorada para esperar a que todas las imágenes se carguen
    await page.evaluate(async () => {
        const images = Array.from(document.images);
        console.log(`Total de imágenes encontradas: ${images.length}`);

        // Primero, asegurar que todas las imágenes tengan sus src correctos
        images.forEach((img) => {
            if (!img.src || img.src === window.location.href) {
                const srcAttr = img.getAttribute('src');
                if (srcAttr) {
                    img.src = srcAttr;
                }
            }
        });

        // Esperar a que todas las imágenes se carguen
        const imagePromises = images.map((img, index) => {
            return new Promise((resolve) => {
                // Si ya está cargada y tiene dimensiones válidas
                if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
                    console.log(`Imagen ${index + 1} ya cargada: ${img.src.split('/').pop()}`);
                    resolve();
                    return;
                }

                let resolved = false;
                const resolveOnce = () => {
                    if (!resolved) {
                        resolved = true;
                        console.log(`Imagen ${index + 1} cargada: ${img.src.split('/').pop()}`);
                        resolve();
                    }
                };

                img.addEventListener('load', resolveOnce, { once: true });
                img.addEventListener(
                    'error',
                    () => {
                        console.warn(`Error cargando imagen ${index + 1}: ${img.src}`);
                        // Intentar recargar
                        const src = img.src;
                        img.src = '';
                        setTimeout(() => {
                            img.src = src;
                            img.addEventListener('load', resolveOnce, { once: true });
                        }, 100);
                        // Resolver después de un timeout para no bloquear
                        setTimeout(resolveOnce, 5000);
                    },
                    { once: true }
                );

                // Timeout de seguridad aumentado
                setTimeout(() => {
                    if (!resolved) {
                        console.warn(`Timeout cargando imagen ${index + 1}: ${img.src}`);
                        // Intentar una última vez con la ruta absoluta
                        if (img.src.startsWith('file://')) {
                            const absolutePath = new URL(img.src).pathname;
                            img.src = 'file://' + absolutePath;
                        }
                        resolveOnce();
                    }
                }, 15000);
            });
        });

        await Promise.all(imagePromises);
        console.log('Todas las promesas de imágenes resueltas');
    });

    // Esperar un poco más para asegurar que todo esté renderizado
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // Scroll para asegurar que todas las imágenes sean visibles y se carguen
    await page.evaluate(async () => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 100;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if (totalHeight >= scrollHeight) {
                    clearInterval(timer);
                    window.scrollTo(0, 0);
                    resolve();
                }
            }, 100);
        });
    });

    // Esperar un poco más después del scroll
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Verificar que las imágenes estén cargadas con más detalle
    const imagesStatus = await page.evaluate(() => {
        const images = Array.from(document.images);
        return images.map((img, index) => {
            const srcAttr = img.getAttribute('src');
            return {
                index: index + 1,
                src: img.src,
                srcAttr: srcAttr,
                alt: img.alt,
                complete: img.complete,
                naturalWidth: img.naturalWidth,
                naturalHeight: img.naturalHeight,
                loaded: img.complete && img.naturalWidth > 0 && img.naturalHeight > 0,
                visible: img.offsetWidth > 0 && img.offsetHeight > 0,
            };
        });
    });

    console.log('\n📸 Estado detallado de las imágenes:');
    console.log('='.repeat(70));
    let allImagesLoaded = true;
    imagesStatus.forEach((img) => {
        const status = img.loaded ? '✅' : '❌';
        const filename = img.src.split('/').pop() || img.src.split('\\').pop() || 'imagen';
        console.log(`${status} Imagen ${img.index}: ${filename}`);
        console.log(`   Alt: ${img.alt || '(sin alt)'}`);
        console.log(`   Cargada: ${img.loaded} | Visible: ${img.visible}`);
        console.log(`   Dimensiones: ${img.naturalWidth}x${img.naturalHeight}`);
        console.log(`   Src attribute: ${img.srcAttr}`);
        console.log(`   Src actual: ${img.src}`);
        if (!img.loaded) {
            allImagesLoaded = false;
            console.log(`   ⚠️  PROBLEMA: Esta imagen no se cargó correctamente`);
        }
        console.log('');
    });

    const loadedCount = imagesStatus.filter((img) => img.loaded).length;
    console.log(`📊 Resumen: ${loadedCount}/${imagesStatus.length} imágenes cargadas correctamente\n`);

    if (!allImagesLoaded) {
        console.log('⚠️  Algunas imágenes no se cargaron correctamente. Reintentando con método alternativo...');

        // Método alternativo: forzar carga de imágenes faltantes
        await page.evaluate(() => {
            const images = Array.from(document.images);
            images.forEach((img) => {
                if (!img.complete || img.naturalWidth === 0) {
                    const src = img.getAttribute('src');
                    if (src) {
                        // Crear nueva imagen para forzar carga
                        const newImg = new Image();
                        newImg.onload = () => {
                            img.src = src;
                        };
                        newImg.src = src;
                    }
                }
            });
        });

        // Esperar más tiempo
        await new Promise((resolve) => setTimeout(resolve, 5000));

        // Verificar nuevamente
        const retryStatus = await page.evaluate(() => {
            const images = Array.from(document.images);
            return images.map((img) => ({
                loaded: img.complete && img.naturalWidth > 0 && img.naturalHeight > 0,
                src: img.src,
            }));
        });

        const retryLoadedCount = retryStatus.filter((s) => s.loaded).length;
        console.log(`📊 Después del reintento: ${retryLoadedCount}/${retryStatus.length} imágenes cargadas`);

        if (retryLoadedCount < retryStatus.length) {
            console.log('⚠️  Algunas imágenes aún no están cargadas. Verificando rutas...');
            retryStatus.forEach((status, index) => {
                if (!status.loaded) {
                    console.log(`   ❌ Imagen ${index + 1} no cargada: ${status.src}`);
                }
            });
        }
    }

    console.log('📄 Generando PDF...');
    // Generación del PDF
    await page.pdf({
        path: 'imergi-portfolio.pdf',
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: false,
        margin: {
            top: '0mm',
            right: '0mm',
            bottom: '0mm',
            left: '0mm',
        },
    });

    await browser.close();

    console.log('✅ PDF generado exitosamente: imergi-portfolio.pdf');
})();
