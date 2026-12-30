import type { Mission } from '../core/others';
import type { Lang } from '../i18n/core';
import synchro from './data/synchro.json';
import trait from './data/trait.json';
import invites from './data/invites.json';
import coup from './data/coup.json';
import { findIn, localized } from './localized';

export interface SynchroWord { id: string; word: string; difficulty: number; theme: string }
export interface SynchroRule { id: string; label: string; short: string }
export interface TraitWord { id: string; word: string; category: string; alt?: string[]; difficulty?: number; features?: string[] }
export interface InviteQuestion { id: string; text: string; sample?: string; theme?: string; duel?: boolean }

type SynchroData = { words: SynchroWord[]; rules: SynchroRule[] };
const fr = { synchro: synchro as SynchroData, trait: trait as TraitWord[], invites: invites as InviteQuestion[], coup: coup as Mission[] };

export let SYNCHRO_WORDS: SynchroWord[] = fr.synchro.words;
export let SYNCHRO_RULES: SynchroRule[] = fr.synchro.rules;
export let TRAIT_WORDS: TraitWord[] = fr.trait;
export let INVITES_QUESTIONS: InviteQuestion[] = fr.invites;
export let MISSIONS: Mission[] = fr.coup;

export function setOthersLang(l: Lang): void {
  const s = localized('synchro', fr.synchro, l);
  SYNCHRO_WORDS = s.words;
  SYNCHRO_RULES = s.rules;
  TRAIT_WORDS = localized('trait', fr.trait, l);
  INVITES_QUESTIONS = localized('invites', fr.invites, l);
  MISSIONS = localized('coup', fr.coup, l);
}

/* Lookups in any language (see findIn): saved games survive a language switch. */
const missionIn = (id: string | null) => findIn(MISSIONS, (l) => localized('coup', fr.coup, l), (m) => m.id === id);
export const findMission = (id: string | null): Mission | undefined => missionIn(id)?.item;
/** The list a dealt mission comes from, so accusation choices are all in its language. */
export const missionPool = (id: string | null): Mission[] => missionIn(id)?.list ?? MISSIONS;
export const findSynchroRule = (id: string): SynchroRule | undefined =>
  findIn(SYNCHRO_RULES, (l) => localized('synchro', fr.synchro, l).rules, (r) => r.id === id)?.item;
/** The same twist in each language. The lists are not translations: a rule without a twin keeps its place. */
const RULE_TWINS = [
  ['sr-libre', 'en-sr-free', 'pt-sr-libre'], ['sr-un-mot', 'en-sr-one', 'pt-sr-uma-palavra'], ['sr-consonne', 'en-sr-consonant', 'pt-sr-consoante'],
  ['sr-nom', 'pt-sr-nomes'], ['sr-verbe-adj', 'en-sr-action'], ['sr-objet-lieu', 'en-sr-thing', 'pt-sr-toca-se'], ['sr-vivant', 'en-sr-alive'],
  ['sr-deux-max', 'en-sr-two', 'pt-sr-curta'], ['sr-rien-manger', 'en-sr-food', 'pt-sr-sem-comida'], ['sr-famille', 'en-sr-family'],
];
/** The rule of the current list that stands for this id, whichever language it was picked in. */
export function synchroRuleHere(id: string): SynchroRule {
  const found = findIn(SYNCHRO_RULES, (l) => localized('synchro', fr.synchro, l).rules, (r) => r.id === id);
  const twins = RULE_TWINS.find((t) => t.includes(id));
  return SYNCHRO_RULES.find((r) => r.id === id || twins?.includes(r.id)) ?? SYNCHRO_RULES[found?.list.indexOf(found.item) ?? 0] ?? SYNCHRO_RULES[0];
}
/** Trait for Trait saves the word itself, not its id. */
export const findTraitWord = (word: string, category?: string): TraitWord | undefined =>
  findIn(TRAIT_WORDS, (l) => localized('trait', fr.trait, l), (w) => w.word === word && (!category || w.category === category))?.item;
/** Synchro saves the start word itself too. */
export const findSynchroWord = (word: string): SynchroWord | undefined =>
  findIn(SYNCHRO_WORDS, (l) => localized('synchro', fr.synchro, l).words, (w) => w.word === word)?.item;
