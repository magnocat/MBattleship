const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

/**
 * Cria um ícone SVG tático seguro (sem innerHTML) para cada classe de navio.
 * @param {string} shipId
 * @returns {SVGSVGElement}
 */
export function createShipIcon(shipId) {
  const svg = svgEl('svg', {
    viewBox: '0 0 64 24',
    width: '44',
    height: '18',
    'aria-hidden': 'true',
    class: 'ship-svg-icon',
  });

  if (shipId === 'submarine') {
    svg.appendChild(svgEl('rect', { x: 6, y: 11, width: 50, height: 8, rx: 4, fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 26, y: 5, width: 10, height: 6, rx: 1, fill: 'currentColor' }));
    svg.appendChild(svgEl('line', { x1: 31, y1: 2, x2: 31, y2: 5, stroke: 'currentColor', 'stroke-width': 2 }));
  } else if (shipId === 'carrier') {
    svg.appendChild(svgEl('polygon', { points: '4,14 58,14 62,19 8,19', fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 8, y: 10, width: 46, height: 4, fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 36, y: 4, width: 10, height: 6, fill: 'currentColor' }));
  } else if (shipId === 'battleship') {
    svg.appendChild(svgEl('polygon', { points: '4,14 56,14 62,19 8,19', fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 22, y: 7, width: 16, height: 7, fill: 'currentColor' }));
    svg.appendChild(svgEl('line', { x1: 38, y1: 10, x2: 52, y2: 8, stroke: 'currentColor', 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('line', { x1: 22, y1: 10, x2: 10, y2: 8, stroke: 'currentColor', 'stroke-width': 2.2 }));
  } else if (shipId === 'cruiser') {
    svg.appendChild(svgEl('polygon', { points: '6,14 54,14 60,19 10,19', fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 24, y: 8, width: 14, height: 6, fill: 'currentColor' }));
    svg.appendChild(svgEl('line', { x1: 31, y1: 3, x2: 31, y2: 8, stroke: 'currentColor', 'stroke-width': 2 }));
  } else {
    svg.appendChild(svgEl('polygon', { points: '10,14 50,14 56,19 14,19', fill: 'currentColor' }));
    svg.appendChild(svgEl('rect', { x: 26, y: 9, width: 10, height: 5, fill: 'currentColor' }));
  }

  return svg;
}
