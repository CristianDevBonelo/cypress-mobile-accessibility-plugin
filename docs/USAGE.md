Uso y configuración detallada
AUTOR: CRISTIAN JESUS BONELO RIOS CristianDev
Este documento explica cómo configurar el plugin, ejecutar las pruebas de ejemplo con la aplicación de prueba API Demos APK y cómo interpretar los reportes generados.

1) Instalación
En tu proyecto, instala las dependencias necesarias:

bash
Copiar
Editar
npm install
Si vas a instalar desde cero, también puedes ejecutar:

bash
Copiar
Editar
npm install cypress appium axe-core --save-dev
2) Requisitos previos
Antes de ejecutar las pruebas, asegúrate de cumplir con lo siguiente:

Node.js versión 16 o superior.

Java JDK instalado y configurado en el PATH.

Appium Server instalado globalmente:

bash
Copiar
Editar
npm install -g appium
Android SDK instalado y configurado (ANDROID_HOME en las variables de entorno).

Dispositivo Android físico o emulador en ejecución.

APK de prueba (ejemplo: API Demos).

3) Configuración del plugin
Clona o descarga el repositorio del plugin.

En el archivo cypress/plugins/index.js configura el cliente Appium y registra los comandos personalizados.

En cypress/support/commands.js se agregan las funciones de accesibilidad que se usarán en las pruebas.

En lib/appiumClient.js configura la conexión con Appium:

URL del servidor Appium (por defecto http://localhost:4723/wd/hub).

Capacidades del dispositivo/emulador Android.

4) Estructura de carpetas
pgsql
Copiar
Editar
cypress-mobile-accessibility-plugin/
├─ package.json
├─ README.md
├─ LICENSE
├─ .gitignore
├─ cypress/
│  ├─ e2e/
│  │  └─ accesibilidad.spec.js
│  ├─ support/
│  │  └─ commands.js
│  └─ plugins/
│     └─ index.js
├─ lib/
│  ├─ appiumClient.js
│  ├─ checks/
│  │  ├─ basicAccessibilityChecks.js
│  │  └─ contrastCheck.js
│  └─ reportGenerator.js
├─ docs/
│  └─ USAGE.md
└─ .github/
   └─ workflows/
      └─ ci.yml
5) Ejecución de las pruebas
Inicia el servidor de Appium:

bash
Copiar
Editar
appium
Inicia el emulador o conecta un dispositivo Android.

Ejecuta Cypress en modo interactivo:

bash
Copiar
Editar
npx cypress open
Selecciona el archivo accesibilidad.spec.js para correr la prueba de ejemplo.

O bien, ejecútalo en modo headless:

bash
Copiar
Editar
npx cypress run --spec "cypress/e2e/accesibilidad.spec.js"
6) Interpretación de reportes
El plugin genera un reporte JSON y un HTML en la carpeta:

Copiar
Editar
reports/
Reporte JSON: Contiene datos detallados sobre cada verificación de accesibilidad.

Reporte HTML: Presenta un resumen visual con indicadores de éxito y error.

7) Mejores prácticas
Mantener el APK de prueba siempre en la misma versión para evitar falsos positivos.

Ejecutar las pruebas en varios dispositivos para validar accesibilidad en diferentes tamaños de pantalla.

Integrar el plugin en un flujo de CI/CD usando el archivo .github/workflows/ci.yml.

8) Integración con GitHub Actions (CI/CD)
El repositorio incluye un flujo de integración continua que:

Instala dependencias.

Configura Appium.

Ejecuta Cypress en modo headless.

Guarda los reportes como artefactos.

Archivo: .github/workflows/ci.yml

9) Comandos útiles
Limpiar reportes anteriores:

bash
Copiar
Editar
rm -rf reports
Ejecutar solo un test específico:

bash
Copiar
Editar
npx cypress run --spec "cypress/e2e/accesibilidad.spec.js" --env testName="nombre_del_test"
Con esta guía, el plugin quedará totalmente funcional y listo para integrarse en tus proyectos móviles con Cypress + Appium + axe-core para validaciones de accesibilidad.