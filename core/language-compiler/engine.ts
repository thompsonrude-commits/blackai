import { adaptExistingLanguage } from './adapter';
import { buildStructuredKnowledgeBase, findKnowledgeEntry } from './knowledgeBase';
import type {
  CompileResult,
  CompilerConfidence,
  KnowledgeCategory,
  LanguageCompilerProfile,
  LexicalCandidate,
  SemanticFrame,
  SentenceBuildResult,
  StructuredKnowledgeBase,
  VerificationStatus,
} from './types';

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();

function isRuntimeEligible(status: VerificationStatus): boolean {
  return status === 'verified';
}

function confidenceLevel(value: number): CompilerConfidence {
  if (value >= 0.85) return 'high';
  if (value >= 0.6) return 'medium';
  if (value > 0) return 'low';
  return 'unknown';
}

export class LanguageCompilerEngine {
  private readonly profiles = new Map<string, LanguageCompilerProfile>();
  private readonly knowledgeBases = new Map<string, StructuredKnowledgeBase>();

  constructor(private readonly profileFactory = adaptExistingLanguage) {}

  profile(languageId: string): LanguageCompilerProfile {
    const cached = this.profiles.get(languageId);
    if (cached) return cached;
    const profile = this.profileFactory(languageId);
    this.profiles.set(languageId, profile);
    return profile;
  }

  knowledge(languageId: string): StructuredKnowledgeBase {
    const cached = this.knowledgeBases.get(languageId);
    if (cached) return cached;
    const knowledge = buildStructuredKnowledgeBase(languageId);
    this.knowledgeBases.set(languageId, knowledge);
    return knowledge;
  }

  clear(languageId?: string): void {
    if (languageId) {
      this.profiles.delete(languageId);
      this.knowledgeBases.delete(languageId);
    } else {
      this.profiles.clear();
      this.knowledgeBases.clear();
    }
  }

  analyze(text: string, languageId: string): LexicalCandidate[] {
    const profile = this.profile(languageId);
    return text.trim() ? text.trim().split(/\s+/).map((token) => {
      const exact = profile.lexicon.find((item) => isRuntimeEligible(item.verificationStatus) && item.writtenForms.some((form) => form === token));
      const normalized = exact ?? profile.lexicon.find((item) => isRuntimeEligible(item.verificationStatus) && item.writtenForms.some((form) => normalize(form) === normalize(token)));
      return {
        token,
        entry: normalized,
        match: exact ? 'exact' : normalized ? 'normalized' : 'unknown',
        confidence: exact ? normalized!.confidence : normalized ? Math.min(normalized.confidence, 0.85) : 0,
      };
    }) : [];
  }

  compile(text: string, languageId: string, dialect?: string): CompileResult {
    const profile = this.profile(languageId);
    const knowledge = this.knowledge(languageId);
    const tokens = this.analyze(text, languageId);
    const unknownWords = tokens.filter((item) => !item.entry).map((item) => item.token);
    const phonology = tokens.flatMap((item) => item.entry?.phonology?.representation ? [item.entry.phonology.representation] : []);
    const known = tokens.filter((item) => item.entry);
    const confidence = tokens.length === 0 ? 0 : known.length / tokens.length * (known.reduce((sum, item) => sum + item.confidence, 0) / Math.max(known.length, 1));
    const provenances = [...new Map(known.flatMap((item) => item.entry!.provenance.map((source) => [source.source, source]))).values()];

    const unresolvedReasons = [
      ...unknownWords.map((word) => `Unknown lexical item: ${word}`),
      ...(profile.grammar.complete ? [] : ['Grammar model is incomplete; no grammatical rewrite was applied.']),
    ];

    return {
      text,
      language: languageId,
      dialect,
      tokens,
      unknownWords,
      phonology,
      confidence,
      confidenceLevel: confidenceLevel(confidence),
      provenance: provenances,
      status: tokens.length === 0 || known.length === 0 ? 'unknown' : unknownWords.length ? 'partial' : 'compiled',
      unresolvedReasons: unresolvedReasons.length ? unresolvedReasons : undefined,
      knowledge,
    };
  }

  interpret(text: string, languageId: string, targetLanguage?: string): SemanticFrame {
    const result = this.compile(text, languageId);
    const meanings = result.tokens.flatMap((item) => item.entry?.meanings ?? []);
    return {
      sourceText: text,
      sourceLanguage: languageId,
      targetLanguage,
      meaning: meanings.length ? meanings.join(' ') : text,
      tokens: result.tokens,
      confidence: result.confidence,
      provenance: result.provenance,
    };
  }

  translate(text: string, sourceLanguage: string, targetLanguage: string): CompileResult {
    const source = this.profile(sourceLanguage);
    const target = this.profile(targetLanguage);
    const sourceResult = this.compile(text, sourceLanguage);
    const translated = sourceResult.tokens.map((candidate) => {
      const meaning = candidate.entry?.meanings[0];
      if (!meaning) return candidate.token;
      const targetEntry = target.lexicon.find((item) => item.meanings.some((itemMeaning) => normalize(itemMeaning) === normalize(meaning)));
      return targetEntry?.writtenForms[0] ?? meaning;
    }).join(' ');
    const targetResult = this.compile(translated, targetLanguage);
    return { ...targetResult, text: translated, provenance: [...sourceResult.provenance, ...targetResult.provenance] };
  }

  buildSentence(
    languageId: string,
    components: {
      subject?: string;
      verb?: string;
      object?: string;
      predicate?: string;
      category?: KnowledgeCategory;
    },
  ): SentenceBuildResult {
    const knowledge = this.knowledge(languageId);
    const ordered = [components.subject, components.verb, components.object, components.predicate].filter(Boolean) as string[];
    if (ordered.length === 0) {
      return {
        status: 'unresolved',
        text: '',
        reason: 'No sentence components were provided.',
        language: languageId,
        provenance: knowledge.provenance,
      };
    }

    if (!this.profile(languageId).grammar.complete || !this.profile(languageId).grammar.wordOrder) {
      return {
        status: 'unresolved',
        text: '',
        reason: 'Insufficient verified grammar data for this construction.',
        language: languageId,
        provenance: knowledge.provenance,
      };
    }

    const category = components.category ?? 'words';
    const unresolved = ordered.filter((token) => !findKnowledgeEntry(knowledge, category, token));
    if (unresolved.length > 0) {
      return {
        status: 'unresolved',
        text: '',
        reason: `Unresolved lexical components: ${unresolved.join(', ')}`,
        language: languageId,
        provenance: knowledge.provenance,
      };
    }

    return {
      status: 'unsupported',
      text: '',
      reason: 'Sentence construction rules are not available for this language.',
      language: languageId,
      provenance: knowledge.provenance,
    };
  }
}

export const defaultLanguageCompiler = new LanguageCompilerEngine();
