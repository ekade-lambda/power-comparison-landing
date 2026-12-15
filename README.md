# Power Comparison Studio — landing page

Landing page estática, responsiva y multilingüe para presentar Power Comparison Studio, abrir la aplicación web y distribuir su instalador de Windows.

## Tecnologías

- Vite y TypeScript, sin frameworks ni servicios de terceros.
- HTML semántico y CSS moderno con variables de tema y propiedades lógicas.
- Sin APIs, analíticas, trackers ni fuentes remotas.

## Requisitos e instalación

- Node.js 20.19+ (o 22.12+) y npm.

```powershell
npm install
```

## Desarrollo local

```powershell
npm run dev
```

Vite muestra la dirección local en la terminal.

## Build y vista previa

```powershell
npm run build
npm run preview
```

El sitio estático listo para publicar queda en `dist/`. El servidor de vista previa permite revisar el build localmente; no es necesario un backend para desplegarlo.

## Pruebas de navegador

```powershell
npm run test:e2e
```

El comando genera el build de producción, lo sirve con Vite Preview y ejecuta Playwright sobre Chromium. Si Chromium no está instalado en el equipo, ejecuta `npx playwright install chromium`. La suite comprueba traducciones, idioma RTL, preferencias, navegación, enlaces y una descarga real con tamaño/SHA-256; también guarda las capturas visuales en `artifacts/screenshots/`.

## Estructura

```text
.
├── index.html
├── public/
│   ├── favicon.svg
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── apple-touch-icon.png
│   └── power-comparison-studio-real-app.png
├── src/
│   ├── main.ts
│   ├── styles.css
│   └── translations.ts
├── tests/
│   └── landing.spec.ts
├── playwright.config.ts
├── package.json
└── README.md
```

## Idiomas

La interfaz y sus metadatos están traducidos en 19 idiomas: español (`es`), inglés (`en`), chino simplificado (`zh-CN`), hindi (`hi`), árabe (`ar`), bengalí (`bn`), portugués (`pt`), ruso (`ru`), japonés (`ja`), francés (`fr`), alemán (`de`), indonesio (`id`), urdu (`ur`), panyabí (`pa`), coreano (`ko`), turco (`tr`), vietnamita (`vi`), italiano (`it`) y persa (`fa`).

El español es el idioma de respaldo; cuando no existe una preferencia guardada se utiliza el idioma compatible del navegador. La elección se guarda como `pcs-landing-language` en `localStorage`. Árabe, urdu y persa activan la dirección RTL.

## Tema claro y oscuro

La página detecta `prefers-color-scheme` en la primera visita. El control de cabecera cambia inmediatamente entre claro y oscuro y guarda la elección manual como `pcs-landing-theme` en `localStorage`. También se respetan las preferencias de movimiento reducido del sistema.

## Aplicación web

El botón «Probar gratis» enlaza directamente a <https://power-comparison.ekadelambda.workers.dev>.

La versión web y la de escritorio almacenan sus proyectos por separado. La landing no afirma sincronización entre ellas; la transferencia se hace mediante importación y exportación JSON desde la aplicación.

## Logo

`public/favicon.svg` es una copia del favicon/logo original de `C:\Users\ekade\Desktop\EKADE\PROYECTOS\PAGINAS-WEB\NEW-AGE\suite-lambda\power-levels\public\favicon.svg`. Las versiones PNG de `public/` (favicon de 16 y 32 píxeles y toque de 180 píxeles) también proceden de la carpeta `public` de la aplicación original. El SVG se utiliza en la cabecera/footer y como favicon vectorial; PNG y SVG se usan en metadatos e iconos para compatibilidad.

## Captura del producto

`public/power-comparison-studio-real-app.png` es una captura real de la aplicación web pública, tomada con cinco personajes inventados: Aria Sol (46), Kael Riven (49), Nima Vey (52), Taro Flint (55) y Sora Vale (58). Sus retratos ilustrados se crearon para esta demostración y se importaron como imágenes locales en la aplicación; los niveles próximos hacen que las barras se comparen claramente. La captura se sirve como recurso estático del hero; no es una composición HTML/CSS ni una captura de la landing.

## Instalador de Windows y GitHub Releases

El instalador no se guarda en el repositorio ni se copia a `public/` o `dist/`: los ejecutables de Windows exceden el límite de tamaño de GitHub para archivos normales. El repositorio almacena el código de la landing; el instalador se distribuye como asset de una GitHub Release en <https://github.com/ekade-lambda/power-comparison-landing/releases>.

El archivo de origen es `C:\Users\ekade\Desktop\EKADE\PROYECTOS\PAGINAS-WEB\NEW-AGE\suite-lambda\power-levels\release\Power-Comparison-Studio-Setup-x64.exe`. La configuración `electron-builder.yml` del proyecto original identifica el producto y genera el instalador NSIS x64; `release/latest.yml` identifica la versión `1.0.0` y el tamaño `123149632` bytes. El botón apunta directamente a <https://github.com/ekade-lambda/power-comparison-landing/releases/latest/download/Power-Comparison-Studio-Setup-x64.exe>; GitHub resuelve ese enlace a la última Release publicada, sin página intermedia.

### Publicar una nueva versión

1. Obtén y valida el instalador NSIS x64 de distribución desde el proyecto original; confirma versión, tamaño y origen en la configuración y metadata de Electron Builder.
2. Crea una Release nueva en `ekade-lambda/power-comparison-landing` con una etiqueta de versión, por ejemplo `v1.0.1`.
3. Adjunta el archivo real con el nombre exacto `Power-Comparison-Studio-Setup-x64.exe`. No lo añadas al repositorio, a `public/` ni a `dist/`.
4. Publica la Release y comprueba que el asset aparece con ese nombre y que el enlace estable `/releases/latest/download/Power-Comparison-Studio-Setup-x64.exe` descarga la versión más reciente. No cambies los enlaces de la landing al publicar versiones posteriores.
5. Compara el SHA-256 del instalador original con el archivo descargado desde la Release.

### Comprobar la integridad

En PowerShell, compara ambos archivos con `Get-FileHash`:

```powershell
Get-FileHash -Algorithm SHA256 'ruta\al\instalador\fuente.exe'
Get-FileHash -Algorithm SHA256 'ruta\al\instalador\descargado.exe'
```

SHA-256 de referencia del instalador original versión `1.0.0`: `04177ABA1410324E3C1935FE03FA82F8D2CFA0468449200297DF22513695FCFA`.

El instalador de la versión `1.0.0` mide `123149632` bytes (aprox. `123,1 MB` decimales) y su SHA-256 de referencia es `04177ABA1410324E3C1935FE03FA82F8D2CFA0468449200297DF22513695FCFA`. Compara el archivo descargado con el ejecutable original; que los hashes coincidan verifica la integridad, no prueba que el instalador se ejecute ni que tenga firma digital.

## Despliegue estático

Publica **el contenido de `dist/`**, no el directorio fuente. El build contiene los recursos del sitio, pero no el instalador: la descarga llega directamente desde GitHub Releases. No hay dominio canónico configurado ni se necesita configurar servicios externos. La URL pública de la aplicación enlazada es <https://power-comparison.ekadelambda.workers.dev>.