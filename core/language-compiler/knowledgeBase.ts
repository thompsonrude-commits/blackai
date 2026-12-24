import { EDO_LANGUAGE_DATA } from '../../src/lib/edoLanguageData';
import { adaptExistingLanguage } from './adapter';
import type { KnowledgeCategory, KnowledgeEntry, StructuredKnowledgeBase } from './types';

const CATEGORY_MAP: Record<string, KnowledgeCategory> = {
  pronoun: 'pronouns',
  noun: 'nouns',
  verb: 'verbs',
  adjective: 'adjectives',
  place: 'places',
  person: 'people',
  number: 'numbers',
  time: 'time',
  animal: 'animals',
  plant: 'plants',
  food: 'food',
  object: 'objects',
  color: 'colors',
  technology: 'technology',
  science: 'science',
  medicine: 'medicine',
  engineering: 'engineering',
  idiom: 'idioms',
  expression: 'expressions',
  propernoun: 'proper-nouns',
};

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

function classifyEntry(entry: { writtenForms: string[]; partOfSpeech?: string }): KnowledgeCategory {
  const written = (entry.writtenForms[0] ?? '').trim();
  const foodWords = Object.keys(EDO_LANGUAGE_DATA.food)
    .concat(Object.keys(EDO_LANGUAGE_DATA.ingredients))
    .concat(Object.keys(EDO_LANGUAGE_DATA.fruits));

  if (written && foodWords.some((word) => normalize(word) === normalize(written))) return 'food';

  const partOfSpeech = normalize(entry.partOfSpeech ?? '');
  return (CATEGORY_MAP[partOfSpeech] ?? 'words') as KnowledgeCategory;
}

export function buildStructuredKnowledgeBase(languageId: string): StructuredKnowledgeBase {
  const profile = adaptExistingLanguage(languageId);
  const categories: Partial<Record<KnowledgeCategory, KnowledgeEntry[]>> = {};

  for (const entry of profile.lexicon) {
    const category = classifyEntry(entry);
    const mapped: KnowledgeEntry = {
      category,
      language: languageId,
      writtenForm: entry.writtenForms[0] ?? '',
      meaning: entry.meanings[0] ?? '',
      partOfSpeech: entry.partOfSpeech,
      dialect: entry.dialect,
      confidence: entry.confidence,
      provenance: entry.provenance,
    };

    const current = categories[category] ?? [];
    current.push(mapped);
    categories[category] = current;
  }

  const lexicalEntries = Object.values(categories).flat();
  const grammarNotes = profile.grammar.notes ?? [];
  const result: StructuredKnowledgeBase = {
    language: languageId,
    categories,
    lexicon: {
      categories,
      entries: lexicalEntries,
    },
    grammar: {
      wordOrder: profile.grammar.wordOrder,
      sentencePatterns: profile.sentencePatterns,
      questions: [],
      negation: [],
      commands: [],
      tense: [],
      aspect: [],
      agreement: [],
      plurality: [],
      particles: [],
      notes: grammarNotes,
    },
    morphology: {
      inflection: [],
      derivation: [],
      wordFormation: [],
      notes: profile.morphology.rules,
    },
    phonology: {
      ipa: profile.phonology.vowels.concat(profile.phonology.consonantSequences),
      pronunciation: profile.pronunciation.notes,
      soundRules: [],
      notes: profile.phonology.notes,
    },
    dialects: profile.dialect ? [{ id: profile.dialect, label: profile.dialect, provenance: profile.provenance }] : [],
    semantics: lexicalEntries.slice(0, 12).map((entry) => ({
      term: entry.writtenForm,
      meaning: entry.meaning,
      notes: [`Semantic mapping for ${entry.writtenForm}`],
      provenance: entry.provenance,
    })),
    examples: [],
    provenance: profile.provenance,
    version: 1,
  };

  return result;
}

export function findKnowledgeEntry(base: StructuredKnowledgeBase, category: KnowledgeCategory, token: string): KnowledgeEntry | undefined {
  return (base.categories[category] ?? []).find((item) => normalize(item.writtenForm) === normalize(token));
}
