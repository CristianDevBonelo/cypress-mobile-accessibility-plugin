const path = require('path');
const appiumClient = require('../../lib/appiumClient');
const reportGen = require('../../lib/reportGenerator');
const contrastCheck = require('../../lib/checks/contrastCheck');

const LOG_PREFIX = '[CypressPlugins]';

function log(level, msg) {
  const timestamp = new Date().toISOString();
  console.log(`${timestamp} ${LOG_PREFIX}[${level}] ${msg}`);
}

function formatError(err) {
  return String(err && err.message ? err.message : err);
}

module.exports = (on, config) => {
  on('task', {
    async log(message) {
      log('INFO', String(message));
      return null;
    },

    async startAppiumSession(args) {
      try {
        log('INFO', 'startAppiumSession called');
        if (!args || typeof args !== 'object') {
          throw new TypeError('startAppiumSession: args object is required');
        }
        const client = await appiumClient.createSession(args);
        return { ok: true, sessionId: client.sessionId };
      } catch (err) {
        log('ERROR', `startAppiumSession failed: ${formatError(err)}`);
        return { ok: false, error: formatError(err) };
      }
    },

    async stopAppiumSession() {
      try {
        log('INFO', 'stopAppiumSession called');
        await appiumClient.deleteSession();
        return { ok: true };
      } catch (err) {
        log('WARN', `stopAppiumSession encountered error: ${formatError(err)}`);
        return { ok: false, error: formatError(err) };
      }
    },

    async takeAppiumScreenshot({ filename }) {
      try {
        log('INFO', `takeAppiumScreenshot called: ${filename}`);
        if (!filename || typeof filename !== 'string') {
          throw new TypeError('takeAppiumScreenshot: filename must be a non-empty string');
        }
        const p = await appiumClient.takeScreenshot(filename);
        return { ok: true, screenshot: p };
      } catch (err) {
        log('ERROR', `takeAppiumScreenshot failed: ${formatError(err)}`);
        return { ok: false, error: formatError(err) };
      }
    },

    async analyzeContrast({ imagePath, step, threshold }) {
      try {
        log('INFO', `analyzeContrast called: ${imagePath}`);
        if (!imagePath || typeof imagePath !== 'string') {
          throw new TypeError('analyzeContrast: imagePath must be a non-empty string');
        }
        const issues = await contrastCheck.analyzeContrastFromImage(imagePath, { step, threshold });
        return { ok: true, issues };
      } catch (err) {
        log('ERROR', `analyzeContrast failed: ${formatError(err)}`);
        return { ok: false, error: formatError(err) };
      }
    },

    async generateReport({ results, outputPath, html = true }) {
      try {
        log('INFO', `generateReport called: ${outputPath}`);
        if (!results) throw new TypeError('generateReport: results is required');
        const outPaths = {};
        if (html) {
          outPaths.html = await reportGen.generateHTMLReport(results, outputPath);
        } else {
          outPaths.json = await reportGen.generateJSONReport(results, outputPath);
        }
        return { ok: true, paths: outPaths };
      } catch (err) {
        log('ERROR', `generateReport failed: ${formatError(err)}`);
        return { ok: false, error: formatError(err) };
      }
    }
  });

  return config;
};
