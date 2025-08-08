/**
 * lib/appiumClient.js
 * -------------------
 * Cliente Appium ligero y robusto usando WebdriverIO.
 * - Soporta sesión persistente (singleton) para acelerar tests.
 * - Helpers: createSession, getClient, deleteSession, takeScreenshot, findElement.
 * - Comentarios y opciones pensadas para uso en CI/CD y desarrollo local.
 *
 * AUTOR: CristianDev
 * USO RÁPIDO:
 * const { createSession, getClient, deleteSession } = require('./lib/appiumClient');
 * await createSession({ app: '/ruta/a/app.apk', deviceName: 'emulator-5554' });
 * const client = getClient();
 * // ... acciones con client ...
 * await deleteSession();
 */



const fs = require('fs');
const path = require('path');
const { remote } = require('webdriverio');

const LOG_PREFIX = '[AppiumClient]';
let _client = null;
let _sessionOpts = null;

/**
 * Log helper simple
 * @param {'INFO'|'WARN'|'ERROR'} level
 * @param {string} msg
 */
function log(level, msg) {
  // eslint-disable-next-line no-console
  console.log(`${LOG_PREFIX}[${level}] ${msg}`);
}

/**
 * Valida opciones mínimas
 * @param {object} opts
 */
function validateOptions(opts = {}) {
  if (!opts.capabilities || typeof opts.capabilities !== 'object') {
    throw new TypeError('options.capabilities es requerido y debe ser un objeto');
  }
}

/**
 * Crea o devuelve una sesión appium (singleton).
 * @param {object} options
 * @returns {Promise<import('webdriverio').Browser>}
 */
async function createSession(options = {}) {
  try {
    const opts = {
      host: process.env.APPIUM_HOST || options.host || '127.0.0.1',
      port: Number(process.env.APPIUM_PORT || options.port || 4723),
      path: options.path || process.env.APPIUM_PATH || '/wd/hub',
      capabilities: options.capabilities || JSON.parse(process.env.APPIUM_CAPABILITIES || '{}')
    };

    validateOptions(opts);
    _sessionOpts = opts;

    if (_client && _client.sessionId) {
      log('INFO', `Sesion existente encontrada (sessionId=${_client.sessionId}). Reutilizando.`);
      return _client;
    }

    log('INFO', `Creando sesión Appium -> ${opts.host}:${opts.port}${opts.path}`);
    _client = await remote({
      hostname: opts.host,
      port: opts.port,
      path: opts.path,
      connectionRetryCount: 2,
      capabilities: opts.capabilities
    });

    log('INFO', `Sesión Appium creada correctamente (sessionId=${_client.sessionId})`);
    return _client;
  } catch (err) {
    log('ERROR', `Fallo al crear sesión Appium: ${err && err.message ? err.message : err}`);
    // limpiar estado si fallo
    _client = null;
    throw err;
  }
}

/**
 * Obtiene el cliente actual (si existe).
 * @returns {import('webdriverio').Browser|null}
 */
function getClient() {
  if (!_client) {
    log('WARN', 'getClient llamado pero no existe sesión activa.');
  }
  return _client;
}

/**
 * Elimina/termina la sesión activa si existe.
 * @returns {Promise<void>}
 */
async function deleteSession() {
  try {
    if (!_client) {
      log('INFO', 'deleteSession llamado pero no hay sesión activa.');
      return;
    }
    log('INFO', `Terminando sesión Appium (sessionId=${_client.sessionId})`);
    await _client.deleteSession();
    _client = null;
    log('INFO', 'Sesión Appium terminada correctamente.');
  } catch (err) {
    log('ERROR', `Error cerrando sesión Appium: ${err && err.message ? err.message : err}`);
    // intentar limpiar referencia local
    _client = null;
    throw err;
  }
}

/**
 * Toma screenshot desde la sesión activa y lo guarda en reports/screenshots.
 * @param {string} filename
 * @returns {Promise<string>} path absoluto del archivo guardado
 */
async function takeScreenshot(filename = null) {
  try {
    if (!_client) throw new Error('No hay sesión Appium activa para tomar screenshot.');
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    const name = filename ? `${filename}-${ts}.png` : `screenshot-${ts}.png`;
    const reportsDir = path.resolve(__dirname, '..', '..', 'reports', 'screenshots');
    if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
    const outPath = path.join(reportsDir, name);
    const base64 = await _client.takeScreenshot();
    fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
    log('INFO', `Screenshot guardado en ${outPath}`);
    return outPath;
  } catch (err) {
    log('ERROR', `Error tomando screenshot: ${err && err.message ? err.message : err}`);
    throw err;
  }
}

module.exports = {
  createSession,
  getClient,
  deleteSession,
  takeScreenshot,
  // para tests/uso avanzado (exponer opts)
  _getSessionOpts: () => _sessionOpts
};
