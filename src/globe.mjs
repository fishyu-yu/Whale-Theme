// A small, schematic orthographic globe. All geometry is local; no WebGL,
// remote map service, telemetry or simulated network measurements are used.
const rad = Math.PI / 180;
export const globeRadius = 165;
const cx = 260, cy = 224, tilt = -.16;

export function spherePoint(latitude, longitude, radius = 1) {
  const lat = latitude * rad, lon = longitude * rad;
  return [Math.cos(lat) * Math.sin(lon) * radius, -Math.sin(lat) * radius, Math.cos(lat) * Math.cos(lon) * radius];
}

export function projectPoint(point, yaw = -1.7) {
  const [x, y, z] = point;
  const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
  const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
  const vertical = y * Math.cos(tilt) - depth * Math.sin(tilt);
  return { x: cx + horizontal * globeRadius, y: cy + vertical * globeRadius, z: y * Math.sin(tilt) + depth * Math.cos(tilt) };
}

export function connectionPoint(from, to, progress, lift = .2) {
  const dot = Math.max(-1, Math.min(1, from.reduce((sum, value, i) => sum + value * to[i], 0)));
  const angle = Math.acos(dot), sin = Math.sin(angle);
  const a = Math.abs(sin) < .00001 ? 1 - progress : Math.sin((1 - progress) * angle) / sin;
  const b = Math.abs(sin) < .00001 ? progress : Math.sin(progress * angle) / sin;
  const altitude = 1 + Math.sin(progress * Math.PI) * lift;
  return from.map((value, i) => (a * value + b * to[i]) * altitude);
}

// Deliberately simplified land silhouettes: an illustration, not a map product.
const silhouettes = [
  [[-168,68],[-144,70],[-127,58],[-127,48],[-114,31],[-99,18],[-82,9],[-78,23],[-65,45],[-55,51],[-74,60],[-92,72],[-126,73]],
  [[-81,12],[-66,10],[-49,-1],[-35,-8],[-43,-25],[-53,-35],[-70,-55],[-77,-28]],
  [[-18,35],[6,37],[33,31],[51,11],[42,-14],[28,-35],[16,-34],[8,-5],[-16,14]],
  [[-11,36],[-10,54],[7,60],[21,71],[38,68],[45,52],[32,40],[17,36]],
  [[30,37],[47,55],[67,72],[111,74],[151,61],[174,54],[150,43],[134,33],[120,19],[105,1],[95,5],[79,8],[68,25],[46,31]],
  [[112,-12],[133,-10],[153,-24],[145,-39],[119,-34]],
  [[47,-13],[51,-17],[48,-27],[44,-24]],
  [[-53,60],[-42,60],[-20,76],[-40,83],[-60,76]],
  [[130,31],[141,45],[145,42],[136,31]],
  [[96,5],[117,6],[123,-11],[105,-8]],
  [[166,-34],[178,-39],[170,-48],[165,-44]]
];

function inside(x, y, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i], [bx, by] = polygon[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) result = !result;
  }
  return result;
}

export function landPoints(step = 5) {
  const points = [];
  for (let lat = -55; lat <= 80; lat += step) {
    const spacing = step / Math.max(.28, Math.cos(lat * rad));
    for (let lon = -180; lon < 180; lon += spacing) if (silhouettes.some(polygon => inside(lon, lat, polygon))) points.push(spherePoint(lat, lon));
  }
  return points;
}

const meridians = Array.from({ length: 12 }, (_, i) => Array.from({ length: 61 }, (_, n) => spherePoint(-90 + n * 3, i * 30)));
const parallels = [-60, -30, 0, 30, 60].map(lat => Array.from({ length: 121 }, (_, n) => spherePoint(lat, n * 3)));
const nodes = [[51, 0], [25, 55], [1, 104], [35, 139], [-34, 151], [38, -122]].map(([lat, lon]) => spherePoint(lat, lon));
const connections = [[0, 1], [1, 2], [2, 3], [2, 4], [0, 5]].map(([a, b]) => ({ from: nodes[a], to: nodes[b], points: Array.from({ length: 51 }, (_, i) => connectionPoint(nodes[a], nodes[b], i / 50)) }));

export function globeFallback() {
  const path = points => {
    let visible = false;
    return points.map(point => { const p = projectPoint(point); if (p.z < -.02) { visible = false; return ''; } const command = visible ? 'L' : 'M'; visible = true; return `${command}${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join('');
  };
  const dots = landPoints(6).map(point => projectPoint(point)).filter(p => p.z > 0).map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="1.7"/>`).join('');
  return `<svg class="globe-fallback" viewBox="0 0 520 448" aria-hidden="true" fill="none"><circle cx="260" cy="224" r="165" stroke="currentColor" opacity=".15"/><g stroke="currentColor" opacity=".12">${[...meridians, ...parallels].map(points => `<path d="${path(points)}"/>`).join('')}</g><g fill="currentColor" opacity=".65">${dots}</g><g stroke="currentColor" opacity=".5">${connections.map(route => `<path d="${path(route.points)}"/>`).join('')}</g></svg>`;
}

export function createGlobeRenderer(canvas, { compact = false } = {}) {
  let ctx;
  try { ctx = canvas.getContext('2d'); } catch { return null; }
  if (!ctx) return null;
  let color = '#415f75', pixelRatio = 1, size = 0;
  const dots = landPoints(compact ? 6 : 4.5);

  function resize() {
    const width = Math.max(1, Math.round(canvas.getBoundingClientRect().width || 520));
    const nextRatio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    if (width === size && pixelRatio === nextRatio) return;
    size = width; pixelRatio = nextRatio;
    canvas.width = Math.round(size * pixelRatio); canvas.height = Math.round(size * 448 / 520 * pixelRatio);
    ctx.setTransform(canvas.width / 520, 0, 0, canvas.height / 448, 0, 0);
  }

  function line(points, yaw, alpha, width = .65) {
    ctx.beginPath(); let visible = false;
    for (const point of points) {
      const p = projectPoint(point, yaw);
      if (p.z < -.025) { visible = false; continue; }
      if (visible) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y);
      visible = true;
    }
    ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.stroke();
  }

  function circle(x, y, radius, alpha, fill = true) {
    ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) ctx.fill(); else { ctx.lineWidth = .8; ctx.stroke(); }
  }

  function draw(seconds = 0) {
    resize(); ctx.clearRect(0, 0, 520, 448); ctx.strokeStyle = color; ctx.fillStyle = color;
    const yaw = -1.7 + seconds * .045;
    circle(cx, cy, globeRadius, .16, false);
    for (const points of [...meridians, ...parallels]) line(points, yaw, .1);
    for (const point of dots) {
      const p = projectPoint(point, yaw); if (p.z < 0) continue;
      circle(p.x, p.y, compact ? 1.5 : 1.25, .15 + p.z * .53);
    }
    connections.forEach((route, index) => {
      line(route.points, yaw, .38, .9);
      const progress = (seconds * .12 + index * .23) % 1;
      const packet = projectPoint(connectionPoint(route.from, route.to, progress), yaw);
      if (packet.z > 0) { circle(packet.x, packet.y, 5, .08); circle(packet.x, packet.y, 1.9, .88); }
    });
    nodes.forEach((point, index) => {
      const p = projectPoint(point, yaw); if (p.z < 0) return;
      const pulse = (seconds * .25 + index * .2) % 1;
      circle(p.x, p.y, 5 + pulse * 11, (1 - pulse) * .18, false);
      circle(p.x, p.y, 3.2, .85);
    });
    ctx.globalAlpha = 1;
  }

  return { draw, resize, setColor(value) { if (value) color = value; } };
}
