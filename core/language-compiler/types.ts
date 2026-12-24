export type CompilerConfidence = 'high' | 'medium' | 'low' | 'unknown' | 'conflicting';
export type VerificationStatus = 'candidate' | 'under_review' | 'verified' | 'community_supported' | 'rejected' | 'conflicting';

export interface CompilerProvenance {
  source: string;
  status: VerificationStatus;
  confidence: number;
  note?: string;
}

export interface Phonology {
  representation?: string;
  phonemic?: string;
  phonetic?: string;
  tone?: string;
  stress?: string;
  variants?: string[];
}

export interface LexicalEntry {
  id: string;
  language: string;
  dialect?: string;
  writtenForms: string[];
  meanings: string[];
  partOfSpeech?: string;
  grammaticalFeatures?: Record<string, string>;
  morphology?: Record<string, string>;
  pronunciationGuide?: string;
  audioEvidence?: string;
  phonology?: Phonology;
  examples?: string[];
  provenance: CompilerProvenance[];
  confidence: number;
  verificationStatus: VerificationStatus;
}

export interface GrammarModel {
  wordOrder?: string;
  patterns: string[];
  notes: string[];
  complete: boolean;
}

export interface LanguageCompilerProfile {
  languageId: string;
  languageName: string;
  nativeName: string;
  dialect?: string;
  writingSystem: string;
  orthography: { preserveDiacritics: boolean; notes: string[] };
  phonology: { vowels: string[]; consonantSequences: string[]; notes: string[] };
  lexicon: LexicalEntry[];
  grammar: GrammarModel;
  morphology: { rules: string[]; complete: boolean };
  sentencePatterns: string[];
  pronunciation: { available: boolean; notes: string[] };
  translationMappings: Array<{ source: string; target: string; targetLanguage: string; provenance: CompilerProvenance[] }>;
  provenance: CompilerProvenance[];
  confidence: number;
}

export interface CompilerContext {
  inputLanguage?: string;
  outputLanguage?: string;
  preferredLanguage?: string;
  translationSource?: string;
  translationTarget?: string;
  dialect?: string;
  register?: string;
  speechLanguage?: string;
  learningMode?: boolean;
  proficiency?: string;
}

export interface LexicalCandidate {
  token: string;
  entry?: LexicalEntry;
  match: 'exact' | 'normalized' | 'unknown';
  confidence: number;
}

export interface SemanticFrame {
  sourceText: string;
  sourceLanguage: string;
  targetLanguage?: string;
  meaning: string;
  tokens: LexicalCandidate[];
  confidence: number;
  provenance: CompilerProvenance[];
}

export type KnowledgeCategory =
  | 'words'
  | 'pronouns'
  | 'nouns'
  | 'verbs'
  | 'adjectives'
  | 'places'
  | 'people'
  | 'numbers'
  | 'time'
  | 'animals'
  | 'plants'
  | 'food'
  | 'objects'
  | 'colors'
  | 'technology'
  | 'science'
  | 'medicine'
  | 'engineering'
  | 'professional-terminology'
  | 'idioms'
  | 'expressions'
  | 'proper-nouns';

export interface KnowledgeEntry {
  category: KnowledgeCategory;
  language: string;
  writtenForm: string;
  meaning: string;
  partOfSpeech?: string;
  dialect?: string;
  confidence: number;
  provenance: CompilerProvenance[];
}

export interface GrammarKnowledge {
  wordOrder?: string;
  sentencePatterns: string[];
  questions: string[];
  negation: string[];
  commands: string[];
  tense: string[];
  aspect: string[];
  agreement: string[];
  plurality: string[];
  particles: string[];
  notes: string[];
}

export interface MorphologyKnowledge {
  inflection: string[];
  derivation: string[];
  wordFormation: string[];
  notes: string[];
}

export interface PhonologyKnowledge {
  ipa: string[];
  pronunciation: string[];
  soundRules: string[];
  notes: string[];
}

export interface DialectKnowledge {
  id: string;
  label: string;
  notes?: string[];
  provenance: CompilerProvenance[];
}

export interface SemanticKnowledge {
  term: string;
  meaning: string;
  notes?: string[];
  provenance: CompilerProvenance[];
}

export interface ExampleSentence {
  text: string;
  translation?: string;
  context?: string;
  provenance: CompilerProvenance[];
}

export interface StructuredKnowledgeBase {
  language: string;
  categories: Partial<Record<KnowledgeCategory, KnowledgeEntry[]>>;
  lexicon: {
    categories: Partial<Record<KnowledgeCategory, KnowledgeEntry[]>>;
    entries: KnowledgeEntry[];
  };
  grammar: GrammarKnowledge;
  morphology: MorphologyKnowledge;
  phonology: PhonologyKnowledge;
  dialects: DialectKnowledge[];
  semantics: SemanticKnowledge[];
  examples: ExampleSentence[];
  provenance: CompilerProvenance[];
  version: number;
}

export interface CompileResult {
  text: string;
  language: string;
  dialect?: string;
  tokens: LexicalCandidate[];
  unknownWords: string[];
  phonology: string[];
  confidence: number;
  confidenceLevel: CompilerConfidence;
  provenance: CompilerProvenance[];
  status: 'compiled' | 'partial' | 'unknown';
  unresolvedReasons?: string[];
  knowledge?: StructuredKnowledgeBase;
}

export interface SentenceBuildResult {
  status: 'compiled' | 'unresolved' | 'unsupported';
  text: string;
  reason?: string;
  language: string;
  provenance: CompilerProvenance[];
}
