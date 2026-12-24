import { EDO_LANGUAGE_DATA } from '../../src/lib/edoLanguageData';
import { defaultLanguageRegistry } from '../language-intelligence/registry';
import type { LanguageProfile } from '../language-intelligence/types';
import type {
  CompilerContext,
  CompilerProvenance,
  LanguageCompilerProfile,
  LexicalEntry,
  Phonology,
} from './types';

type ExistingLexicalSource = {
  writtenForm: string;
  meaning: string | string[];
  pronunciationGuide?: string;
  audioEvidence?: string;
  phonology?: string;
  partOfSpeech?: string;
  dialect?: string;
  status?: LexicalEntry['verificationStatus'];
  confidence?: number;
  source?: string;
  examples?: string[];
};

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();

function provenance(source: string, status: LexicalEntry['verificationStatus'] = 'under_review', confidence = 0.8): CompilerProvenance {
  return { source, status, confidence };
}

function phonologyFor(phonemic?: string, phonetic?: string, representation?: string): Phonology | undefined {
  if (!phonemic && !phonetic && !representation) return undefined;
  return { phonemic, phonetic, representation };
}

function entry(language: string, item: ExistingLexicalSource, index: number): LexicalEntry {
  const source = item.source ?? 'existing-language-system';
  const status = item.status ?? 'candidate';
  const confidence = item.confidence ?? (status === 'verified' ? 0.95 : 0.7);
  return {
    id: `${language}-${index}-${normalize(item.writtenForm).replace(/\s+/g, '-')}`,
    language,
    dialect: item.dialect,
    writtenForms: [item.writtenForm],
    meanings: Array.isArray(item.meaning) ? item.meaning : [item.meaning],
    partOfSpeech: item.partOfSpeech,
    pronunciationGuide: item.pronunciationGuide,
    audioEvidence: item.audioEvidence,
    phonology: phonologyFor(undefined, undefined, item.phonology),
    examples: item.examples,
    provenance: [provenance(source, status, confidence)],
    confidence,
    verificationStatus: status,
  };
}

function edoEntries(): LexicalEntry[] {
  const entries: ExistingLexicalSource[] = [];
  const addMap = (values: Record<string, string>, partOfSpeech?: string) =>
    Object.entries(values).forEach(([writtenForm, meaning]) => entries.push({ writtenForm, meaning, partOfSpeech, source: 'src/lib/edoLanguageData.ts', status: 'under_review' }));
  addMap(EDO_LANGUAGE_DATA.greetings);
  addMap(EDO_LANGUAGE_DATA.commonWords);
  addMap(EDO_LANGUAGE_DATA.family, 'noun');
  addMap(EDO_LANGUAGE_DATA.food, 'noun');
  addMap(EDO_LANGUAGE_DATA.ingredients, 'noun');
  addMap(EDO_LANGUAGE_DATA.fruits, 'noun');
  addMap(EDO_LANGUAGE_DATA.numbers, 'number');
  // The compiler keeps this established orthographic form distinct from /i/.
  entries.push({
    writtenForm: 'i',
    meaning: 'I / me',
    partOfSpeech: 'pronoun',
    pronunciationGuide: 'ee',
    source: 'src/lib/edoLanguageData.ts',
    status: 'under_review',
  });
  EDO_LANGUAGE_DATA.verbNotes.examples.forEach((item) => entries.push({
    writtenForm: item.edo,
    meaning: item.english,
    partOfSpeech: 'verb',
    source: 'src/lib/edoLanguageData.ts',
    status: 'under_review',
  }));
  EDO_LANGUAGE_DATA.conversations.forEach((item) => entries.push({
    writtenForm: item.edo,
    meaning: item.english,
    source: 'src/lib/edoLanguageData.ts',
    status: 'under_review',
    examples: [item.edo],
  }));
  Object.entries(EDO_LANGUAGE_DATA.pronunciation).forEach(([writtenForm, pronunciation]) => {
    const existing = entries.find((item) => normalize(item.writtenForm) === normalize(writtenForm));
    if (existing) existing.pronunciationGuide = pronunciation;
  });
  return entries.map((item, index) => entry('edo', item, index));
}

export function adaptCompilerContext(settings: Record<string, unknown> | CompilerContext = {}): CompilerContext {
  const value = settings as Record<string, unknown>;
  const read = (...keys: string[]) => keys.map((key) => value[key]).find((item): item is string => typeof item === 'string' && item.length > 0);
  return {
    inputLanguage: read('inputLanguage', 'sourceLanguage'),
    outputLanguage: read('outputLanguage', 'responseLanguage', 'preferredLanguage'),
    preferredLanguage: read('preferredLanguage'),
    translationSource: read('translationSource'),
    translationTarget: read('translationTarget'),
    dialect: read('dialect'),
    register: read('register', 'formality'),
    speechLanguage: read('speechLanguage'),
    learningMode: typeof value.learningMode === 'boolean' ? value.learningMode : undefined,
    proficiency: read('proficiency', 'languageProficiency'),
  };
}

export function adaptLanguageProfile(
  profile: LanguageProfile,
  resources: ExistingLexicalSource[] = profile.languageId === 'edo' ? edoEntries().map((item) => ({
    writtenForm: item.writtenForms[0],
    meaning: item.meanings,
    pronunciationGuide: item.pronunciationGuide,
    phonology: item.phonology?.representation,
    partOfSpeech: item.partOfSpeech,
    dialect: item.dialect,
    status: item.verificationStatus,
    confidence: item.confidence,
    source: item.provenance[0]?.source,
    examples: item.examples,
  })) : [],
): LanguageCompilerProfile {
  const lexicon = resources.map((item, index) => entry(profile.languageId, item, index));
  const source = `existing-language-profile:${profile.languageId}`;
  const baseProvenance = provenance(source, profile.supportLevel === 'verified' ? 'verified' : 'under_review', profile.supportLevel === 'verified' ? 0.95 : 0.8);
  const edo = profile.languageId === 'edo';
  return {
    languageId: profile.languageId,
    languageName: profile.displayName,
    nativeName: profile.nativeName,
    dialect: profile.dialects[0],
    writingSystem: profile.writingSystems[0] ?? 'Latin',
    orthography: {
      preserveDiacritics: edo,
      notes: edo ? ['Native diacritics are part of the written form and must not be replaced by pronunciation aids.'] : [],
    },
    phonology: {
      vowels: edo ? Object.keys(EDO_LANGUAGE_DATA.pronunciationGuide.vowels) : [],
      consonantSequences: edo ? Object.keys(EDO_LANGUAGE_DATA.pronunciationGuide.clusters) : [],
      notes: edo ? [EDO_LANGUAGE_DATA.pronunciationGuide.note] : [],
    },
    lexicon,
    grammar: {
      wordOrder: edo ? EDO_LANGUAGE_DATA.verbNotes.wordOrder : undefined,
      patterns: edo ? EDO_LANGUAGE_DATA.grammarNotes.clausePatterns : [],
      notes: edo ? [EDO_LANGUAGE_DATA.grammarNotes.tenseAspect, EDO_LANGUAGE_DATA.grammarNotes.questionFormation] : [],
      complete: false,
    },
    morphology: { rules: [], complete: false },
    sentencePatterns: edo ? EDO_LANGUAGE_DATA.grammarNotes.clausePatterns : [],
    pronunciation: { available: lexicon.some((item) => Boolean(item.phonology)), notes: edo ? [EDO_LANGUAGE_DATA.pronunciationGuide.note] : [] },
    translationMappings: lexicon.flatMap((item) => item.meanings.map((meaning) => ({
      source: item.writtenForms[0],
      target: meaning,
      targetLanguage: 'en',
      provenance: item.provenance,
    }))),
    provenance: [baseProvenance],
    confidence: lexicon.length > 0 ? 0.82 : 0.35,
  };
}

export function adaptExistingLanguage(languageId: string, resources?: ExistingLexicalSource[]): LanguageCompilerProfile {
  const existing = defaultLanguageRegistry.get(languageId);
  if (existing) return adaptLanguageProfile(existing, resources);
  if (!languageId.trim()) throw new Error('languageId is required');
  // Keep unsupported languages explicit: metadata is only a compatibility shell
  // until the existing application registers an authoritative language profile.
  return adaptLanguageProfile({
    languageId,
    displayName: languageId,
    nativeName: languageId,
    alternativeNames: [],
    languageFamily: 'unknown',
    countryRegions: [],
    dialects: [],
    writingSystems: ['unknown'],
    supportLevel: 'planned',
    rtl: false,
    capabilities: {
      textInput: true,
      textOutput: true,
      translation: false,
      interpretation: false,
      speechRecognition: false,
      textToSpeech: false,
      conversation: false,
      learning: false,
    },
    culturalContextAvailable: false,
    trainingDataAvailable: false,
    detectionHints: [],
  }, resources);
}

export type { ExistingLexicalSource };
