import { afterEach, describe, expect, it, vi } from 'vitest';
import { initial, KEY, load, restore, save } from '../src/store';

describe('language setting of a saved game', () => {
  const { lang: _, ...old } = initial();
  it('a save from before the setting follows the phone', () => expect(restore(old).lang).toBe('auto'));
  it('an unsupported value follows the phone', () => expect(restore({ ...old, lang: 'de' }).lang).toBe('auto'));
  it('a supported choice is kept', () => expect(restore({ ...old, lang: 'pt' }).lang).toBe('pt'));
});

describe('a save of the French-only release, loaded by the multilingual one', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps everything under the same key and follows the phone (« Auto »)', () => {
    const production = {
      v: 1, rev: 41, amb: 'jour', screen: 'home', pending: null,
      players: [{ id: 'p1', name: 'Léa', color: '#ff8a5b' }, { id: 'p2', name: 'Hugo', color: '#5ec8ff' }],
      ent: { packs: ['dossiers'], passUntil: 5, lifetime: true, subUntil: 7, delivered: ['tok'] },
      customQ: ['Le pire cadeau de {nom} ?'],
      me: { cid: 'cabc123', name: 'Léa' },
      seen: { mytho: ['f-1', 'f-2'] },
      stats: { firstOpen: 1, opens: 9, games: { mytho: 3 }, paywall: {}, purchases: {}, interests: {}, shares: 2 },
      review: { finished: 4, askedAt: 12 }, reminderAt: 99,
      meche: { step: 'setup', mode: 'solo', levels: ['facile'], custom: [], mute: false, s: null, elapsed: 0 },
    };
    const disk = new Map([['complices.v1', JSON.stringify(production)]]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => disk.set(k, v) });
    expect(KEY).toBe('complices.v1');
    const s = load(null);
    expect(s).toMatchObject(production);
    expect(s.lang).toBe('auto');
    // Own questions were all written in French: they keep the French elision under any interface.
    expect(s.customQFr).toEqual(production.customQ);
    expect(save({ ...s, rev: 42 })).toBe(true);
    expect(load(null)).toMatchObject({ ...production, rev: 42, lang: 'auto' });
  });
});
