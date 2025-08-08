# Cypress Mobile Accessibility Plugin CRISTIAN BONELO

Plugin profesional para integrar comprobaciones de accesibilidad móvil (Android/iOS) dentro de suites de Cypress utilizando Appium.

## Características principales
- Conexión a Appium para inspeccionar atributos de accesibilidad en Android/iOS.
- Comprobaciones básicas de WCAG (labels, elementos interactivos sin label, estados enabled/disabled).
- Captura de pantalla y análisis heurístico de contraste (opcional).
- Comandos personalizados de Cypress: `cy.checkAccessibility(selector, options)`.
- Tareas Node disponibles para CI y automatización: `checkAccessibility`, `screenshotAndContrast`.
- Reportes JSON listos para convertir a HTML.

## Requisitos
- Node.js >= 16
- Appium (local o en CI)
- Android SDK (emuladores) o Xcode para iOS
- Cypress 10+ (se han probado con v12)

## Uso rápido
1. Instala dependencias: `npm install`
2. Inicia Appium: `npm run start:appium` (o `appium` global)
3. Levanta un emulador Android o iOS.
4. Ejecuta Cypress y abre el spec `cypress/e2e/accesibilidad.spec.js`.

Para detalles y configuración avanzada consulte `docs/USAGE.md`.