// Helpers for reading Claude's streamed answer aloud.

const ABBREVIATIONS = new Set(['e.g.', 'i.e.', 'etc.', 'vs.', 'mr.', 'mrs.', 'ms.', 'dr.', 'z.b.', 'd.h.', 'bzw.', 'usw.', 'p.ex.', 'cf.']);

// Collects streamed text and releases complete sentences, so speech can start before the answer ends.
export class SentenceBuffer {
  constructor() {
    this.buf = '';
  }

  push(text) {
    this.buf += text;
    const out = [];
    let start = 0;
    for (let i = 0; i < this.buf.length; i++) {
      const c = this.buf[i];
      let end = -1;
      if (c === '\n') {
        end = i;
      } else if ('.!?'.includes(c) && /\s/.test(this.buf[i + 1] ?? '')) {
        const token = this.buf.slice(start, i + 1).match(/(\S+)$/)[1].toLowerCase();
        if (c === '.' && ABBREVIATIONS.has(token)) continue;
        end = i + 1;
      }
      if (end < 0) continue;
      const sentence = this.buf.slice(start, end).trim();
      if (sentence) out.push(sentence);
      start = end;
    }
    this.buf = this.buf.slice(start).trimStart();
    return out;
  }

  flush() {
    const rest = this.buf.trim();
    this.buf = '';
    return rest ? [rest] : [];
  }
}

const STOPWORDS = {
  en: ['the', 'and', 'is', 'are', 'that', 'this', 'of', 'to', 'in', 'it', 'you', 'with', 'for', 'was'],
  de: ['der', 'die', 'das', 'und', 'ist', 'nicht', 'ein', 'eine', 'dass', 'mit', 'für', 'auf', 'wurde', 'diese', 'den', 'sie'],
  fr: ['le', 'la', 'les', 'et', 'est', 'que', 'des', 'une', 'un', 'pour', 'dans', 'ce', 'sont', 'pas', 'du', 'en'],
};

// Picks English, German or French by counting common words; English when unsure.
export function guessLanguage(text) {
  const words = text.toLowerCase().match(/[a-zàâäçéèêëîïôöùûüß]+/g) ?? [];
  let best = 'en', bestCount = 0;
  for (const [lang, list] of Object.entries(STOPWORDS)) {
    const set = new Set(list);
    const count = words.filter((w) => set.has(w)).length;
    if (count > bestCount) [best, bestCount] = [lang, count];
  }
  return best;
}

// Removes markdown symbols that would otherwise be read out.
export const speakable = (text) => text.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim();
