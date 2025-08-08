/**
 * basicAccessibilityChecks.js
 * ---------------------------
 * Reglas iniciales de accesibilidad móvil.
 * - Verifica existencia del elemento.
 * - Comprueba label / content-desc / text.
 * - Detecta si un elemento interactivo no tiene label.
 * - Devuelve estructura de reporte con issues y severidad.
 */

async function checkElementAccessibility(client, selector) {
  const result = {
    selector,
    exists: false,
    accessibilityLabel: null,
    contentDesc: null,
    hasLabel: false,
    isClickable: null,
    isEnabled: null,
    issues: []
  };

  try {
    // Intentamos localizar por accessibility id primero
    let el = await client.$(`~${selector}`);
    if (!(await el.isExisting())) {
      // Fallback: tratar selector como xpath o selector por id
      el = await client.$(selector);
    }

    const exists = await el.isExisting();
    result.exists = exists;
    if (!exists) {
      result.issues.push({ severity: 'critical', code: 'ELEMENT_NOT_FOUND', message: 'Elemento no encontrado.' });
      return result;
    }

    // Lectura de atributos comunes (Android / iOS)
    try {
      // Atributos Android (content-desc) y texto
      const contentDesc = await el.getAttribute('contentDescription');
      const text = await el.getText();
      const clickable = await el.getAttribute('clickable');
      const enabled = await el.getAttribute('enabled');

      result.accessibilityLabel = text || null;
      result.contentDesc = contentDesc || null;
      result.hasLabel = !!(contentDesc || text);
      result.isClickable = clickable === 'true' || clickable === true;
      result.isEnabled = enabled === 'true' || enabled === true;

      if (!result.hasLabel) {
        const severity = result.isClickable ? 'critical' : 'warning';
        result.issues.push({ severity, code: 'MISSING_LABEL', message: 'Elemento sin label o descripción accesible.'});
      }

      if (result.isClickable && !result.hasLabel) {
        result.issues.push({ severity: 'critical', code: 'INTERACTIVE_NO_LABEL', message: 'Elemento interactivo sin label.' });
      }

    } catch (err) {
      result.issues.push({ severity: 'warning', code: 'ATTRIBUTE_READ_ERROR', message: 'Error leyendo atributos: ' + err.message });
    }

    return result;
  } catch (err) {
    result.issues.push({ severity: 'critical', code: 'LOCATE_ERROR', message: 'Error localizando elemento: ' + err.message });
    return result;
  }
}

module.exports = { checkElementAccessibility };