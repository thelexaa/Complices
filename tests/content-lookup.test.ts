/** A game saved in one language keeps working after a switch: ids are searched in every language. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { idLang, langAttr, localizedLangs } from '../src/content/localized';
import { fill } from '../src/core/util';
import { LANGS, type Lang } from '../src/i18n/core';
import { setContentLang } from '../src/content';
import { setTestContent } from '../src/content/localized';
import { findQuestion, questionLang, QUESTIONS } from '../src/content/mytho';
import { findMission, findSynchroRule, findTraitWord, missionPool, MISSIONS, SYNCHRO_RULES, synchroRuleHere, TRAIT_WORDS } from '../src/content/others';

describe('lookup after a language switch', () => {
  const fr = { q: QUESTIONS[0], m: MISSIONS[0], r: SYNCHRO_RULES[0], w: TRAIT_WORDS[0] };
  const undo: (() => void)[] = [];
  beforeAll(() => {
    undo.push(
      setTestContent('pt', 'faits', [{ ...fr.q, id: 'pt-f' }]),
      setTestContent('pt', 'potins', []),
      setTestContent('pt', 'coup', [{ ...fr.m, id: 'pt-m' }]),
      setTestContent('pt', 'synchro', { words: [], rules: [{ ...fr.r, id: 'pt-r' }] }),
      setTestContent('pt', 'trait', [{ id: 'pt-t', word: 'Girafa', category: 'Animal' }]),
    );
    setContentLang('pt');
  });
  afterAll(() => { undo.forEach((u) => u()); setContentLang('fr'); });

  it('resolves French ids when the language is pt', () => {
    expect(MISSIONS.map((m) => m.id)).toEqual(['pt-m']);
    expect(findQuestion(fr.q.id)).toEqual(fr.q);
    expect(findMission(fr.m.id)).toEqual(fr.m);
    expect(findSynchroRule(fr.r.id)).toEqual(fr.r);
    expect(findTraitWord(fr.w.word)).toEqual(fr.w);
    expect(missionPool(fr.m.id).length).toBeGreaterThan(3);
  });
  it('resolves ids of another language once back in French', () => {
    setContentLang('fr');
    expect(findMission('pt-m')?.text).toBe(fr.m.text);
    expect(findTraitWord('Girafa')?.id).toBe('pt-t');
    expect(findMission('nope')).toBeUndefined();
  });
});

describe('lang attribute of a dealt text', () => {
  it('follows the id of the text, not the interface', () => {
    expect(langAttr('pt-s-falesia', 'en')).toBe('pt-PT');
    expect(langAttr('en-s-beach', 'pt')).toBe('en');
    expect(langAttr('m-food-01', 'en')).toBe('fr');
    expect(langAttr('en-s-beach', 'en')).toBeUndefined();
    expect(langAttr(undefined, 'en')).toBeUndefined();
  });
});

describe('a language added later (fake es, in memory)', () => {
  const es = 'es' as Lang;
  let undo = () => {};
  beforeAll(() => {
    (LANGS as Lang[]).push(es);
    undo = setTestContent(es as 'en', 'faits', []);
  });
  afterAll(() => { undo(); (LANGS as Lang[]).pop(); });

  it('reads the language from the id prefix, so no French elision and the right lang attribute', () => {
    const q = { ...QUESTIONS[0], id: 'es-p-01', text: 'Lo primero de {name} es ___.' };
    expect(idLang(q.id)).toBe('es');
    expect(questionLang(q, es)).toBe('es');
    expect(fill(q.text, 'Ana', questionLang(q, es))).toBe('Lo primero de Ana es ___.');
    expect(langAttr(q.id, 'fr')).toBe('es');
    expect(langAttr(q.id, es)).toBeUndefined();
    expect(localizedLangs('faits')).toContain('es');
  });
});

describe('the Synchro rule picked in the setup list, after a language switch', () => {
  afterAll(() => setContentLang('fr'));
  it('stays the same twist, and comes back', () => {
    for (const [fr, en, pt] of [['sr-un-mot', 'en-sr-one', 'pt-sr-uma-palavra'], ['sr-rien-manger', 'en-sr-food', 'pt-sr-sem-comida']]) {
      setContentLang('en');
      expect(synchroRuleHere(fr).id).toBe(en);
      setContentLang('pt');
      expect(synchroRuleHere(en).id).toBe(pt);
      setContentLang('fr');
      expect(synchroRuleHere(pt).id).toBe(fr);
    }
  });
  it('falls back to the free rule without a twin, for every pair of languages', () => {
    const FREE = ['sr-libre', 'en-sr-free', 'pt-sr-libre'];
    const lone: Record<string, string[]> = {
      'fr>en': ['sr-nom'], 'fr>pt': ['sr-verbe-adj', 'sr-vivant', 'sr-famille'],
      'en>fr': ['en-sr-describe'], 'en>pt': ['en-sr-describe', 'en-sr-action', 'en-sr-alive', 'en-sr-family'],
      'pt>fr': ['pt-sr-sem-verbos', 'pt-sr-sem-cores', 'pt-sr-sem-animais'],
      'pt>en': ['pt-sr-nomes', 'pt-sr-sem-verbos', 'pt-sr-sem-cores', 'pt-sr-sem-animais'],
    };
    const ids = (l: 'fr' | 'en' | 'pt') => { setContentLang(l); return SYNCHRO_RULES.map((r) => r.id); };
    for (const from of ['fr', 'en', 'pt'] as const) {
      for (const to of ['fr', 'en', 'pt'] as const) {
        if (from === to) continue;
        const source = ids(from);
        setContentLang(to);
        const free = SYNCHRO_RULES[0].id;
        expect(FREE).toContain(free);
        expect(source.filter((id) => !FREE.includes(id) && synchroRuleHere(id).id === free), `${from}>${to}`).toEqual(lone[`${from}>${to}`]);
      }
    }
  });
  it('keeps a rule of the current list', () => {
    for (const l of LANGS) {
      setContentLang(l);
      for (const rule of SYNCHRO_RULES) expect(synchroRuleHere(rule.id)).toBe(rule);
    }
  });
});
