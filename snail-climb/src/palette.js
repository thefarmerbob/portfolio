// Colour rules:
//  - the raven is pure black, nothing else is
//  - the snails have their own coral colours so they always stand out
//  - everything else is cream plus ONE line colour (PAL.ink), and that line
//    colour follows the sky: warm rose at dusk, berry, violet, navy at night
const C2 = { cream: '#f6eedc', black: '#000000' };

const SNAIL = { main: '#ef7a5a', dark: '#8f3a30', light: '#ffd2bf' };

// altitude -> line colour (matches the sky above it)
const INK_RAMP = [
  [0, '#a0566a'], [340, '#a54d78'], [700, '#7650a6'], [1050, '#4d4a9c'], [1450, '#2f3068'],
].map(([a, c]) => [a, hexToRgb(c)]);

const PAL = {
  ink: '#a0566a',     // set every frame by Theme.update
  inkSoft: '#a0566a',
  cream: C2.cream,
  paper: C2.cream,
  raven: C2.black,

  snailInk: SNAIL.dark,
  body: SNAIL.main,
  bodyLight: SNAIL.light,
  bodyDark: SNAIL.dark,
  blush: SNAIL.light,
  heart: SNAIL.main,
  heartLight: SNAIL.light,
  pink: SNAIL.main,

  grass: C2.cream,
  wall: C2.cream,
  wallRim: '#a0566a',
  moss: '#a0566a',
  mint: C2.cream,
  peach: C2.cream,
  lilac: '#a0566a',
  snow: C2.cream,
};

const Theme = {
  step: -1,
  // returns true when the line colour changed (so cached art can be redrawn)
  update(alt) {
    const step = Math.max(0, Math.round(alt / 30));
    if (step === this.step) return false;
    this.step = step;
    const a = step * 30;
    let i = 0;
    while (i < INK_RAMP.length - 2 && a > INK_RAMP[i + 1][0]) i++;
    const [a0, c0] = INK_RAMP[i], [a1, c1] = INK_RAMP[i + 1];
    const t = clamp((a - a0) / (a1 - a0), 0, 1);
    const c = [0, 1, 2].map(k => Math.round(lerp(c0[k], c1[k], t)));
    const hex = '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
    PAL.ink = PAL.inkSoft = PAL.wallRim = PAL.moss = PAL.lilac = hex;
    return true;
  },
};

// Bouldering holds: 'ink' = solid line colour, 'cream' = cream with a line-colour ring
const HOLD_COLORS = ['ink', 'cream'];

const SHELLS = {
  player: { base: SNAIL.main, line: C2.cream, light: SNAIL.light },
  lover: { base: C2.cream, line: SNAIL.main, light: C2.cream },
};
