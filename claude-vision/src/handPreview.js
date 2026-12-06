// Turns a saved command shape (21 points relative to the wrist, in palm lengths) back into
// normalized {x, y} points in [0, 1] so drawSkeleton can draw a thumbnail of it.

const PAD = 0.1; // fraction of the box left empty around the hand

export function shapeToPoints(shape, { mirror = false } = {}) {
  if (!shape || shape.length !== 42) return null;
  const pts = [];
  for (let i = 0; i < 42; i += 2) pts.push([mirror ? -shape[i] : shape[i], shape[i + 1]]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  const scale = (1 - 2 * PAD) / span;
  // Centre the hand's bounding box in the unit square.
  const ox = (1 - (maxX - minX) * scale) / 2, oy = (1 - (maxY - minY) * scale) / 2;
  return pts.map(([x, y]) => ({ x: ox + (x - minX) * scale, y: oy + (y - minY) * scale }));
}

// Lays out every hand a command uses side by side in one unit-wide box.
export function commandPreview(command) {
  const hands = command.hands.filter((h) => command.shape?.[h]);
  const n = hands.length;
  return hands.map((hand, i) => {
    const pts = shapeToPoints(command.shape[hand].shape, { mirror: hand === 'left' });
    return { hand, points: pts.map((p) => ({ x: (p.x + i) / n, y: p.y })) };
  });
}
