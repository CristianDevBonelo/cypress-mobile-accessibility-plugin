/// <reference types="cypress" />

/**
 * cypress/e2e/accesibilidad.spec.js
 *
 * Spec profesional para ejecutar checks de accesibilidad móvil usando las tasks
 * definidas en cypress/plugins/index.js (checkAccessibility, screenshotAndContrast).
 *
 * CONFIGURACIÓN (opcional, mediante variables de entorno de Cypress):
 * - CYPRESS_APP_PATH         -> ruta al .apk / .app / .ipa (ej: C:/apps/ApiDemos-debug.apk)
 * - CYPRESS_DEVICE_NAME      -> nombre del dispositivo/emulador (ej: emulator-5554)
 * - CYPRESS_PLATFORM_VERSION -> versión Android/iOS (ej: 11.0)
 *
 * Ejecución:
 * 1. Inicia Appium: `npm run start:appium` (o `appium`)
 * 2. Ejecuta: `npx cypress run --spec "cypress/e2e/accesibilidad.spec.js"`
 */

const sanitizeFileName = (name) => name.replace(/[^a-z0-9.\-_]/gi, '_').toLowerCase();

const apkPath = Cypress.env('APP_PATH') || Cypress.env('CYPRESS_APP_PATH') || 'tests/exampleApp/ApiDemos-debug.apk';
const deviceName = Cypress.env('DEVICE_NAME') || Cypress.env('CYPRESS_DEVICE_NAME') || 'Android Emulator';
const platformVersion = Cypress.env('PLATFORM_VERSION') || Cypress.env('CYPRESS_PLATFORM_VERSION') || '';

const appiumCaps = {
  platform: 'android',
  deviceName,
  platformVersion,
  app: apkPath,
  automationName: 'UiAutomator2'
};

/**
 * Lista de selectores de ejemplo.
 * - Usa accessibility-id (recommended) o XPath / resource-id.
 * - Sustituye por los selectores reales de tu app de pruebas.
 * - Ejemplos para API Demos podrían necesitar ajustes; mejor inspeccionar con Appium Inspector.
 */
const selectorsToCheck = [
  // selectors de ejemplo — reemplaza por los que necesites
  'App',
  'Accessibility',
  'Views',
  'Buttons'
];

/**
 * Genera HTML básico a partir de los resultados.
 * @param {object} reportObj
 * @returns {string} HTML
 */
function buildHtmlReport(reportObj) {
  const rows = reportObj.results.map(r => {
    const statusClass = r.status === 'passed' ? 'passed' : 'failed';
    const details = escapeHtml(JSON.stringify(r.details || {}, null, 2));
    return `
      <tr>
        <td>${escapeHtml(r.name)}</td>
        <td class="${statusClass}">${r.status.toUpperCase()}</td>
        <td><pre style="white-space:pre-wrap;max-height:200px;overflow:auto;background:#fff;padding:8px;border-radius:4px;border:1px solid #ddd;">${details}</pre></td>
      </tr>`;
  }).join('\n');

  return `<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Accessibility Report</title>
    <style>
      body{font-family:Arial,Helvetica,sans-serif;background:#f7f9fb;color:#222;padding:20px}
      table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #e1e4e8;padding:10px;text-align:left;vertical-align:top}
      th{background:#0b5fff;color:#fff}
      tr:nth-child(even){background:#fff}
      .passed{color:green;font-weight:bold}
      .failed{color:#d32f2f;font-weight:bold}
      pre{font-family:Consolas,monospace;font-size:12px}
    </style>
  </head>
  <body>
    <h1>Reporte de accesibilidad</h1>
    <p>Generado: ${new Date().toLocaleString()}</p>
    <table>
      <thead>
        <tr><th>Prueba</th><th>Estado</th><th>Detalles</th></tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  </body>
  </html>`;
}

function escapeHtml(unsafe) {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

describe('Auditoría de accesibilidad móvil — Suite principal', () => {
  const results = [];

  // Para pruebas rápidas en local, reducir timeout puede ayudar; en CI usa valores más grandes.
  const TASK_TIMEOUT = 120000; // 2 minutos por task (ajusta si tu emulador es lento)

  it('Ejecuta checks básicos para cada selector definido', () => {
    // Recorremos la lista de selectores y ejecutamos la task checkAccessibility por cada uno.
    cy.wrap(selectorsToCheck).each((selector) => {
      cy.log(`🔎 Ejecutando checkAccessibility para selector: ${selector}`);

      cy.task('checkAccessibility', { selector, appiumCaps }, { timeout: TASK_TIMEOUT })
        .then((report) => {
          // Normalizar respuesta
          const issues = report && Array.isArray(report.issues) ? report.issues : [];
          const critical = issues.filter(i => i.severity === 'critical');
          const status = (critical.length > 0) ? 'failed' : 'passed';

          results.push({
            name: selector,
            status,
            details: report
          });

          // Si hay issues críticas, fallamos la aserción para que el pipeline lo detecte.
          expect(critical.length, `Issues críticas para selector "${selector}": ${JSON.stringify(critical)}`).to.equal(0);
        });
    })
    .then(() => {
      // Al finalizar todos los checks, generamos archivos de reporte localmente
      const out = {
        generatedAt: new Date().toISOString(),
        summary: {
          total: results.length,
          passed: results.filter(r => r.status === 'passed').length,
          failed: results.filter(r => r.status === 'failed').length
        },
        results
      };

      // Guardar JSON e HTML en carpeta reports/
      cy.writeFile('reports/accessibility-report.json', out, { encoding: 'utf-8' });

      const html = buildHtmlReport(out);
      cy.writeFile('reports/accessibility-report.html', html, { encoding: 'utf-8' });

      cy.log(`✅ Reportes generados: reports/accessibility-report.{json,html}`);
    });
  });

  it('Toma screenshot y ejecuta análisis heurístico de contraste (primer selector)', function () {
    // Si no hay selectors definidos, salimos
    if (!selectorsToCheck.length) {
      this.skip();
      return;
    }

    const selector = selectorsToCheck[0];
    const fileName = `reports/screenshot_${sanitizeFileName(selector)}.png`;

    cy.log(`📸 Tomando screenshot del selector "${selector}" y ejecutando análisis de contraste`);
    cy.task('screenshotAndContrast', { selector, appiumCaps, outFile: fileName }, { timeout: TASK_TIMEOUT })
      .then((resp) => {
        if (resp && resp.error) {
          // No queremos que una falla en el análisis de contraste bloquee si no es crítico.
          cy.log('⚠️ screenshotAndContrast devolvió error: ' + resp.error);
          // opcional: assert para hacerlo crítico: expect(resp.error).to.be.undefined
        } else {
          cy.log('📁 Screenshot guardado en: ' + resp.screenshot);
          if (resp.contrastReport && resp.contrastReport.issues && resp.contrastReport.issues.length) {
            cy.log('⚠️ Issues de contraste detectadas: ' + JSON.stringify(resp.contrastReport.issues));
          } else {
            cy.log('✔️ No se detectaron issues de contraste en la heurística.');
          }
        }
      });
  });
});
