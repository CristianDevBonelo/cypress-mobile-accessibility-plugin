/**
 * reportGenerator.js
 * 
 * Genera reportes detallados de las pruebas de accesibilidad ejecutadas con Cypress + Appium.
 * Este módulo permite exportar los resultados en diferentes formatos (JSON y HTML)
 * para facilitar su análisis y compartirlos con el equipo.
 * 
 * Autor: Cristian Jesús Bonelo Rios
 * Fecha: 2025-08-07
 */

const fs = require('fs').promises;
const path = require('path');

const LOG_PREFIX = '[ReportGenerator]';

function log(level, msg) {
  // eslint-disable-next-line no-console
  console.log(`${LOG_PREFIX}[${level}] ${msg}`);
}

/** Escape sencillo para HTML */
function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Asegura que exista directorio */
async function ensureDirExists(dir) {
  try {
    await fs.mkdir(dir, { recursive: true });
  } catch (err) {
    // si existe ya, ignore
    if (err.code !== 'EEXIST') throw err;
  }
}

/**
 * Genera un JSON report y lo guarda.
 * @param {object} results
 * @param {string} outputPath
 */
async function generateJSONReport(results = {}, outputPath = null) {
  try {
    if (!outputPath) {
      const reportsDir = path.resolve(__dirname, '..', '..', 'reports');
      outputPath = path.join(reportsDir, `report-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    }
    const dir = path.dirname(outputPath);
    await ensureDirExists(dir);
    await fs.writeFile(outputPath, JSON.stringify(results, null, 2), 'utf-8');
    log('INFO', `Reporte JSON guardado en ${outputPath}`);
    return outputPath;
  } catch (err) {
    log('ERROR', `Error generando reporte JSON: ${err && err.message ? err.message : err}`);
    throw err;
  }
}

/**
 * Genera un HTML report simple y seguro (escapa datos).
 * @param {object} results
 * @param {string} outputPath
 * @param {object} opts
 */
async function generateHTMLReport(results = {}, outputPath = null, opts = {}) {
  try {
    if (!outputPath) {
      const reportsDir = path.resolve(__dirname, '..', '..', 'reports');
      outputPath = path.join(reportsDir, `report-${new Date().toISOString().replace(/[:.]/g, '-')}.html`);
    }
    const dir = path.dirname(outputPath);
    await ensureDirExists(dir);

    // resumen basico
    const total = Array.isArray(results.tests) ? results.tests.length : (results.total || 0);
    const passed = Array.isArray(results.tests) ? results.tests.filter(t => t.status === 'passed').length : (results.passed || 0);
    const failed = total - passed;

    const title = escapeHtml(opts.title || 'Accessibility Report');
    const time = new Date().toLocaleString();

    const rows = (Array.isArray(results.tests) ? results.tests : []).map(t => {
      const name = escapeHtml(t.testName || 'Unnamed');
      const status = escapeHtml(t.status || 'unknown');
      const info = escapeHtml(t.details ? JSON.stringify(t.details) : '');
      return `<tr>
        <td>${name}</td>
        <td>${status}</td>
        <td><pre style="white-space:pre-wrap;">${info}</pre></td>
      </tr>`;
    }).join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    body{font-family:Arial,Helvetica,sans-serif;margin:20px}
    .summary{margin-bottom:16px}
    table{width:100%;border-collapse:collapse}
    th,td{border:1px solid #ddd;padding:8px;text-align:left;font-size:13px}
    tr:nth-child(even){background:#f9f9f9}
    .passed{color:green;font-weight:600}
    .failed{color:red;font-weight:700}
  </style>
</head>
<body>
  <h1>${title}</h1>
  <div class="summary">
    <strong>Fecha:</strong> ${escapeHtml(time)} |
    <strong>Total:</strong> ${total} |
    <strong>Passed:</strong> <span class="passed">${passed}</span> |
    <strong>Failed:</strong> <span class="failed">${failed}</span>
  </div>

  <table>
    <thead><tr><th>Test</th><th>Status</th><th>Details</th></tr></thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;

    await fs.writeFile(outputPath, html, 'utf-8');
    log('INFO', `Reporte HTML guardado en ${outputPath}`);
    return outputPath;
  } catch (err) {
    log('ERROR', `Error generando reporte HTML: ${err && err.message ? err.message : err}`);
    throw err;
  }
}

module.exports = {
  generateJSONReport,
  generateHTMLReport
};


