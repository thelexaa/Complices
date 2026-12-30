import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { bump, finishedGames, GAME_IDS, initial, inProgress, restore } from '../src/store';

const base = { v: 1, rev: 1 };

describe('a corrupted save', () => {
  it.each([
    ['synchro', {}], ['synchro', { step: 'duel' }], ['synchro', { step: 'duel', s: {} }],
    ['mytho', { step: 'intro' }], ['trait', { step: 'nowhere', t: null, scores: {} }], ['coup', { step: 'dash', k: {}, choices: [] }],
    ['ecart', { step: 'guess', s: null }], ['meche', []], ['invites', 'x'], ['host', {}], ['guest', {}],
  ])('drops a %s slice of the wrong shape (%j)', (slice, value) => {
    expect(restore({ ...base, [slice]: value })).toMatchObject({ [slice]: null });
  });

  it('keeps only the statistics of the right type', () => {
    const s = restore({ ...base, stats: { games: null, paywall: { fetes: 'x' }, purchases: { fetes: 2 }, opens: '3', shares: 4 } });
    expect(s.stats).toMatchObject({ games: {}, paywall: {}, purchases: { fetes: 2 }, opens: 0, shares: 4 });
    expect(bump(s.stats, 'games', 'mytho').games).toEqual({ mytho: 1 });
  });

  it('never makes the home screen or a counter throw', () => {
    const slices = fc.record(
      Object.fromEntries([...GAME_IDS, 'host', 'guest', 'stats'].map((k) => [k, fc.oneof(fc.jsonValue(), fc.record({ step: fc.constantFrom('setup', 'duel', 'dash', 'end'), s: fc.jsonValue(), k: fc.jsonValue() }, { requiredKeys: [] }))])),
      { requiredKeys: [] },
    );
    fc.assert(fc.property(slices, (saved) => {
      const s = restore({ ...base, ...saved });
      for (const g of GAME_IDS) { inProgress(s, g); bump(s.stats, 'games', g); }
      finishedGames(s);
    }));
  });

  it('a fresh store is left as it is', () => expect(restore(initial()).stats).toEqual(expect.objectContaining({ games: {} })));
});
