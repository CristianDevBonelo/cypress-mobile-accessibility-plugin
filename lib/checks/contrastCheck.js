/**
 * contrastCheck.js
 * -----------------
 * Análisis heurístico de contraste en una captura.
 * - Usa Jimp para cargar la imagen y calcular contraste aproximado
 *   entre regiones adyacentes.
 * - Para cumplimiento WCAG exacto, usar herramientas más avanzadas.
 * -----CristianDev-----
 */

const Jimp = require('jimp');

// Umbral mínimo recomendado por WCAG (texto normal)
const MIN_CONTRAST = 4.5;

function luminance(r, g, b) {
  const a = [r, g, b].map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

function contrastRatio(rgb1, rgb2) {
  const L1 = luminance(rgb1.r, rgb1.g, rgb1.b);
  const L2 = luminance(rgb2.r, rgb2.g, rgb2.b);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

function averageColor(img, startX, startY, endX, endY) {
  let rSum = 0, gSum = 0, bSum = 0, count = 0;
  for (let y = startY; y < endX; y++) {
    for (let x = startX; x < endX; x++) {
      const rgba = Jimp.intToRGBA(img.getPixelColor(x, y));
      rSum += rgba.r;
      gSum += rgba.g;
      bSum += rgba.b;
      count++;
    }
  }
  return {
    r: Math.round(rSum / count),
    g: Math.round(gSum / count),
    b: Math.round(bSum / count)
  };
}

async function analyzeContrast(imagePath) {
  try {
    const img = await Jimp.read(imagePath);

    const w = img.bitmap.width;
    const h = img.bitmap.height;
    const cols = 8;
    const rows = 8;
    const cellW = Math.max(1, Math.floor(w / cols));
    const cellH = Math.max(1, Math.floor(h / rows));

    const issues = [];

    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const avg = averageColor(
          img,
          cx * cellW,
          cy * cellH,
          Math.min(w, (cx + 1) * cellW),
          Math.min(h, (cy + 1) * cellH)
        );

        // Comparar con celda derecha
        if (cx < cols - 1) {
          const avgRight = averageColor(
            img,
            (cx + 1) * cellW,
            cy * cellH,
            Math.min(w, (cx + 2) * cellW),
            Math.min(h, (cy + 1) * cellH)
          );
          const ratio = contrastRatio(avg, avgRight);
          if (ratio < MIN_CONTRAST) {
            issues.push({
              type: "horizontal",
              cell: [cx, cy],
              ratio: ratio.toFixed(2)
            });
          }
        }

        // Comparar con celda inferior
        if (cy < rows - 1) {
          const avgBottom = averageColor(
            img,
            cx * cellW,
            (cy + 1) * cellH,
            Math.min(w, (cx + 1) * cellW),
            Math.min(h, (cy + 2) * cellH)
          );
          const ratio = contrastRatio(avg, avgBottom);
          if (ratio < MIN_CONTRAST) {
            issues.push({
              type: "vertical",
              cell: [cx, cy],
              ratio: ratio.toFixed(2)
            });
          }
        }
      }
    }

    return issues;
  } catch (err) {
    console.error("Error analizando contraste:", err.message);
    return [];
  }
}

// Ejemplo de uso:
(async () => {
  const issues = await analyzeContrast("captura.png");
  if (issues.length) {
    console.log("Problemas de contraste detectados:", issues);
  } else {
    console.log("No se detectaron problemas de contraste significativos.");
  }
})();
