// Turns raw landmarks into comparable numbers, per hand:
//   shape — 21 points relative to the wrist, scaled by palm length (where the hand is doesn't matter)
//   pos   — wrist relative to the nose, scaled by face width (hand at chin vs chest)
// x is multiplied by aspect (width/height) first so distances are in square units.

const HANDS = ['right', 'left'];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function handFeature(hand, face, aspect) {
  const p = hand.map((l) => [l.x * aspect, l.y]);
  const wrist = p[0];
  const palm = dist(wrist, p[9]);
  const shape = p.flatMap(([x, y]) => [(x - wrist[0]) / palm, (y - wrist[1]) / palm]);
  const nose = [face.nose[0] * aspect, face.nose[1]];
  const faceWidth = dist([face.left[0] * aspect, face.left[1]], [face.right[0] * aspect, face.right[1]]);
  return { shape, pos: [(wrist[0] - nose[0]) / faceWidth, (wrist[1] - nose[1]) / faceWidth] };
}

export function extractFrame(frame, aspect) {
  if (!frame.face) return null;
  const f = {};
  for (const h of HANDS) f[h] = frame[h] ? handFeature(frame[h], frame.face, aspect) : null;
  return f;
}

// Moves the reference hands so they sit at the same place relative to the user's face.
export function placeGhost(refFrame, userFace, aspect) {
  if (!userFace || !refFrame.face) return { right: refFrame.right, left: refFrame.left };
  const width = (f) => dist([f.left[0] * aspect, f.left[1]], [f.right[0] * aspect, f.right[1]]);
  const scale = width(userFace) / width(refFrame.face);
  const [rx, ry] = refFrame.face.nose, [ux, uy] = userFace.nose;
  const move = (l) => ({
    x: (ux * aspect + (l.x - rx) * aspect * scale) / aspect,
    y: uy + (l.y - ry) * scale,
    z: l.z,
  });
  const out = {};
  for (const h of HANDS) out[h] = refFrame[h] ? refFrame[h].map(move) : null;
  return out;
}
