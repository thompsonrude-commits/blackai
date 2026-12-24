import assert from 'node:assert/strict';
import test from 'node:test';
import { adaptExistingLanguage } from '../adapter';
import { LanguageCompilerEngine } from '../engine';

const engine = new LanguageCompilerEngine((languageId) => adaptExistingLanguage(languageId));

test('structured knowledge base keeps categories separate and supports sentence generation', () => {
  const knowledge = engine.knowledge('edo');
  assert.ok(knowledge.categories.pronouns);
  assert.ok(knowledge.categories.verbs);
  assert.ok(knowledge.categories.food);

  const sentence = engine.buildSentence('edo', {
    subject: 'i',
    verb: 'gho',
    object: 'home',
    category: 'verbs',
  });

  assert.equal(sentence.status, 'unresolved');
  assert.match(sentence.reason ?? '', /grammar/i);
});

test('sentence builder keeps native written form distinct from pronunciation', () => {
  const verifiedEngine = new LanguageCompilerEngine((languageId) => adaptExistingLanguage(languageId, [{
    writtenForm: 'i',
    meaning: 'I / me',
    pronunciationGuide: 'ee',
    phonology: '/i/',
    partOfSpeech: 'pronoun',
    status: 'verified',
    source: 'verified-test-fixture',
  }]));
  const result = verifiedEngine.compile('i', 'edo');
  assert.equal(result.text, 'i');
  assert.equal(result.status, 'compiled');
  assert.equal(result.phonology[0], '/i/');
  assert.equal(verifiedEngine.profile('edo').lexicon.find((entry) => entry.writtenForms[0] === 'i')?.pronunciationGuide, 'ee');
});
