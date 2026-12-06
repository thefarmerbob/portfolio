// Leaderboard (optional). Everyone's best height is kept on the server (api/scores).
// You only show up once you choose a name (N). Your id/name/best live in localStorage.
//   L  open / close the board        N  type your name
const LB = {
  id: localStorage.getItem('snail.id'),
  name: localStorage.getItem('snail.name') || '',
  sent: +localStorage.getItem('snail.sent') || 0,   // best height already on the board
  top: null, err: false, open: false, typing: false,

  init() {
    if (!this.id) {
      this.id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
      localStorage.setItem('snail.id', this.id);
    }
    this.form = document.getElementById('name-form');
    this.input = document.getElementById('name-input');
    this.form.addEventListener('submit', e => {
      e.preventDefault();
      const n = this.input.value.toUpperCase().replace(/[^A-Z0-9 !?.'-]/g, '').trim().slice(0, 12);
      if (n) { this.name = n; localStorage.setItem('snail.name', n); }
      this.closeName();
      if (n && this.pending) { this.submit(this.pending, true); }
    });
    this.input.addEventListener('keydown', e => { if (e.key === 'Escape') this.closeName(); e.stopPropagation(); });
    this.input.addEventListener('blur', () => this.closeName());
    this.load();
  },

  async load() {
    try {
      const r = await fetch('api/scores');
      if (!r.ok) throw 0;
      this.top = (await r.json()).top; this.err = false;
    } catch { this.err = true; }
  },

  // returns true if it will be saved (player has a name)
  submit(meters, force) {
    if (!this.name || meters < 1 || (!force && meters <= this.sent)) return !!this.name;
    this.sent = Math.max(this.sent, meters);
    localStorage.setItem('snail.sent', this.sent);
    fetch('api/scores', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: this.id, name: this.name, meters }),
    }).then(r => r.ok ? r.json() : Promise.reject()).then(d => { this.top = d.top; this.err = false; }).catch(() => { this.err = true; });
    return true;
  },

  // leaving the page: save the run so far (only if named)
  beacon(meters) {
    if (!this.name || meters <= this.sent) return;
    navigator.sendBeacon('api/scores', new Blob([JSON.stringify({ id: this.id, name: this.name, meters })], { type: 'application/json' }));
  },

  askName(pending) {
    this.pending = pending;
    this.typing = true;
    this.input.value = this.name;
    this.form.hidden = false;
    this.input.focus();
  },
  closeName() {
    if (!this.typing) return;
    this.typing = false; this.form.hidden = true; this.input.blur();
  },

  toggle() { this.open = !this.open; if (this.open) this.load(); },

  draw(ctx, time, best) {
    HUD.bar(ctx, 70, 10, 180, 160, 'none', 0.94);
    const head = 'LEADERBOARD';
    drawText(ctx, head, 160 - textWidth(head, 2) / 2, 16, PAL.paper, 2);
    if (this.err && !this.top) {
      const t = "CAN'T REACH THE BOARD RIGHT NOW";
      drawText(ctx, t, 160 - textWidth(t) / 2, 70, PAL.paper);
    } else if (!this.top) {
      drawText(ctx, 'LOADING...', 160 - textWidth('LOADING...') / 2, 70, PAL.paper);
    } else if (!this.top.length) {
      const t = 'NOBODY YET. BE THE FIRST!';
      drawText(ctx, t, 160 - textWidth(t) / 2, 70, PAL.paper);
    } else {
      this.top.slice(0, 12).forEach((r, i) => {
        const y = 34 + i * 9, me = this.name && r.name === this.name;
        if (me) rect(ctx, 80, y - 2, 160, 9, PAL.paper);
        const c = me ? PAL.ink : PAL.paper;
        drawText(ctx, String(i + 1).padStart(2, ' ') + '.', 84, y, c);
        drawText(ctx, r.name, 100, y, c);
        const m = r.meters + 'M';
        drawText(ctx, m, 234 - textWidth(m), y, c);
      });
    }
    const you = this.name ? 'YOU: ' + this.name + ' · BEST ' + Math.max(best, this.sent) + 'M' : 'YOUR BEST: ' + best + 'M · NOT ON THE BOARD';
    drawText(ctx, you, 160 - textWidth(you) / 2, 146, PAL.paper);
    const hint = this.name ? 'N: CHANGE NAME   L: CLOSE' : 'N: ADD YOUR NAME (OPTIONAL)   L: CLOSE';
    drawText(ctx, hint, 160 - textWidth(hint) / 2, 158, PAL.paper);
  },
};
