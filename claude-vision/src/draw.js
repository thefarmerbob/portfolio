// Standard 21-point MediaPipe hand graph.
export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [9, 10], [10, 11], [11, 12],
  [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

// color: one colour for all bones, or an array with one colour per HAND_CONNECTIONS entry.
export function drawSkeleton(ctx, points, { color, alpha = 1, w, h, lineWidth = 4, radius = 4 }) {
  if (!points) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  HAND_CONNECTIONS.forEach(([a, b], i) => {
    ctx.strokeStyle = Array.isArray(color) ? color[i] : color;
    ctx.beginPath();
    ctx.moveTo(points[a].x * w, points[a].y * h);
    ctx.lineTo(points[b].x * w, points[b].y * h);
    ctx.stroke();
  });
  ctx.fillStyle = Array.isArray(color) ? '#fff' : color;
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
