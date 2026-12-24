import assert from 'node:assert/strict';
import test from 'node:test';
import { adaptCompilerContext, adaptExistingLanguage } from '../adapter';
import { LanguageCompilerEngine } from '../engine';

test('adapts existing settings without changing their shape', () => {
  assert.deepEqual(adaptCompilerContext({
    inputLanguage: 'edo',
    responseLanguage: 'en',
    speechLanguage: 'edo',
    languageProficiency: 'beginner',
  }), {
    inputLanguage: 'edo',
    outputLanguage: 'en',
    preferredLanguage: undefined,
    translationSource: undefined,
    translationTarget: undefined,
    dialect: undefined,
    register: undefined,
    speechLanguage: 'edo',
    learningMode: undefined,
    proficiency: 'beginner',
  });
});

test('keeps Edo orthography separate from phonology', () => {
  const profile = adaptExistingLanguage('edo', [{
    writtenForm: 'i',
    meaning: 'I',
    phonology: '/i/',
    partOfSpeech: 'pronoun',
    status: 'verified',
    source: 'verified-test-fixture',
    confidence: 0.98,
  }]);
  const entry = profile.lexicon.find((item) => item.writtenForms[0] === 'i');
  assert.equal(entry?.writtenForms[0], 'i');
  assert.equal(entry?.phonology?.representation, '/i/');
  assert.equal(entry?.partOfSpeech, 'pronoun');
});

test('does not fabricate unknown words and preserves written output', () => {
  const engine = new LanguageCompilerEngine((languageId) => adaptExistingLanguage(languageId, [{
    writtenForm: 'i',
    meaning: 'I',
    phonology: '/i/',
    partOfSpeech: 'pronoun',
    status: 'verified',
    source: 'verified-test-fixture',
  }]));
  const result = engine.compile('i unknown', 'edo');
  assert.equal(result.text, 'i unknown');
  assert.deepEqual(result.unknownWords, ['unknown']);
  assert.deepEqual(result.phonology, ['/i/']);
  assert.equal(result.status, 'partial');
});

test('does not fabricate phonology or promote unverified entries', () => {
  const engine = new LanguageCompilerEngine((languageId) => adaptExistingLanguage(languageId, [{
    writtenForm: 'someNewWord',
    meaning: 'known meaning',
    pronunciationGuide: 'unknown',
    status: 'candidate',
    source: 'admin-training',
  }]));
  const result = engine.compile('someNewWord unknownWord', 'edo');
  assert.deepEqual(result.phonology, []);
  assert.deepEqual(result.unknownWords, ['someNewWord', 'unknownWord']);
  assert.equal(result.status, 'unknown');
  assert.ok(result.unresolvedReasons?.some((reason) => reason.includes('someNewWord')));
});

test('translates through lexical meaning when both profiles support it', () => {
  const profiles = new Map([
    ['edo', adaptExistingLanguage('edo', [{ writtenForm: 'i', meaning: 'I', status: 'verified', source: 'fixture' }])],
    ['en', adaptExistingLanguage('en', [{ writtenForm: 'I', meaning: 'I', status: 'verified', source: 'fixture' }])],
  ]);
  const engine = new LanguageCompilerEngine((languageId) => profiles.get(languageId)!);
  assert.equal(engine.translate('i', 'edo', 'en').text, 'I');
});
