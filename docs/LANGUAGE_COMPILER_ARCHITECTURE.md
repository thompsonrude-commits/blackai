# Language Compiler Adapter

The language compiler is an additive adapter layer. The existing language
registry, language-intelligence engine, training store, language data, and
settings remain the source of truth. The compiler does not rewrite those
systems or introduce a second language selector.

## Flow

```text
existing language system
        |
        v
core/language-compiler/adapter.ts
        |
        v
LanguageCompilerProfile
        |
        v
LanguageCompilerEngine
        |                \
        v                 v
written output       phonological output
```

`adaptCompilerContext` maps existing settings (`inputLanguage`,
`responseLanguage`, translation source/target, dialect, speech language,
learning mode, and proficiency) into an internal context. It does not mutate
the settings object.

## Normalized model

`LanguageCompilerProfile` keeps orthography, phonology, meaning, grammatical
information, morphology, dialect, provenance, and confidence separate.
`LexicalEntry.writtenForms` is the native written representation;
`LexicalEntry.phonology` is optional speech information. For example, `i` and
`/i/` remain different values; the compiler never rewrites `i` as the
English-oriented spelling `ee`.

Unknown words are preserved as unknown candidates. They are not silently
added to the lexicon or presented as verified language facts. Candidate and
under-review resources retain their provenance and confidence.

## Detection and translation

Detection remains separate from compilation. Call the existing detector first,
then pass its selected language into `compile`, `interpret`, or `translate`.
Topic or geography never selects a language.

Translation uses the language-independent lexical meaning layer when both
profiles provide matching entries. Existing translation providers can continue
to be used when the compiler has no verified mapping; the compiler is not a
replacement provider.

## Adding a language

Register the language using the existing language registry and provide an
adapter resource list. Resources should include only known data:

```ts
adaptExistingLanguage('new-language', [{
  writtenForm: '...',
  meaning: '...',
  phonology: '/.../',
  partOfSpeech: 'noun',
  status: 'candidate',
  source: '...',
}]);
```

Do not fill missing grammar, pronunciation, or morphology with guesses.
Language-specific rules belong in the profile produced by the adapter; the
compiler engine remains language-independent.
