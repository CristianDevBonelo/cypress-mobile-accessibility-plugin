/**
 * cypress/support/commands.js
 * ---------------------------
 * Comandos Cypress robustos:
 * - takeScreenshotWithName(name)
 * - safeGetByText(text, options)
 * - login(username, password, options)
 * - screenshotAndAnalyzeContrast(name, opts)
 *
 * Usa cy.task('...') para operaciones Node (análisis de contraste, screenshots desde Appium).
 */

/// <reference types="cypress" />
const path = require('path');
require('cypress-xpath');

const LOG_PREFIX = '[CypressCommands]';
function log(level, msg) {
  const timestamp = new Date().toISOString();
  cy.log(`${timestamp} ${LOG_PREFIX}[${level}] ${msg}`);
}

function escapeXpathText(text) {
  if (text.indexOf("'") === -1) return `'${text}'`;
  const parts = text.split("'");
  return "concat(" + parts.map((p, i) => {
    const wrapped = `'${p}'`;
    return i < parts.length - 1 ? `${wrapped}, "'", ` : wrapped;
  }).join('') + ")";
}

Cypress.Commands.add('takeScreenshotWithName', (name = 'screenshot') => {
  if (typeof name !== 'string' || !name.trim()) {
    throw new TypeError('takeScreenshotWithName: name debe ser string no vacío');
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${name}-${timestamp}`;
  cy.screenshot(fileName, { capture: 'fullPage' });
  log('INFO', `Captura guardada: ${fileName}`);
  return cy.wrap(fileName);
});

Cypress.Commands.add('safeGetByText', (text, options = {}) => {
  if (!text || typeof text !== 'string') {
    throw new TypeError('safeGetByText: text es requerido y debe ser string');
  }
  const escaped = escapeXpathText(text);
  const selector = `//*[contains(normalize-space(string(.)), ${escaped})]`;
  const timeout = options.timeout || Cypress.env('DEFAULT_TIMEOUT') || 10000;
  return cy.xpath(selector, { timeout });
});

Cypress.Commands.add('login', (username, password, opts = {}) => {
  if (!username || !password) {
    throw new TypeError('login: username y password son requeridos');
  }
  const timeout = opts.timeout || Cypress.env('DEFAULT_TIMEOUT') || 10000;
  cy.get('#username', { timeout }).should('exist').clear().type(username);
  cy.get('#password', { timeout }).should('exist').clear().type(password);
  cy.get('#login', { timeout }).should('exist').click();

  if (opts.assertSelector) {
    cy.get(opts.assertSelector, { timeout }).should('exist');
  } else {
    cy.wait(500);
  }
  log('INFO', `Login attempted for ${username}`);
});

Cypress.Commands.add('screenshotAndAnalyzeContrast', (name = 'capture', opts = {}) => {
  const filename = `${name}-${new Date().toISOString().replace(/[:.]/g, '-')}.png`;
  return cy.task('takeAppiumScreenshot', { filename }).then((resp) => {
    if (!resp || !resp.ok) {
      log('WARN', `Appium screenshot no disponible (${resp && resp.error}), usando cy.screenshot local`);
      return cy.screenshot(filename).then(() => {
        const localPath = path.resolve('cypress/screenshots', Cypress.spec.name, filename);
        return cy.task('analyzeContrast', { imagePath: localPath, step: opts.step, threshold: opts.threshold });
      });
    }
    return cy.task('analyzeContrast', { imagePath: resp.screenshot, step: opts.step, threshold: opts.threshold });
  }).then((analysis) => {
    if (!analysis || !analysis.ok) {
      log('WARN', `analyzeContrast falló: ${analysis && analysis.error}`);
      return cy.wrap({ ok: false, error: analysis && analysis.error });
    }
    log('INFO', `Análisis de contraste OK. Issues: ${analysis.issues.length}`);
    return cy.wrap({ ok: true, issues: analysis.issues });
  }).catch((err) => {
    log('ERROR', `screenshotAndAnalyzeContrast error: ${err && err.message ? err.message : err}`);
    return cy.wrap({ ok: false, error: err && err.message ? err.message : String(err) });
  });
});
