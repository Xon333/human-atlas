import {readFileSync} from 'node:fs';
import {expect, test} from 'vitest';
import {
  readStudySet,
  setStudyBookmark,
  studyContext,
  STUDY_STORAGE_PREFIX,
} from '../app/structure-study-data.ts';

const atlas = JSON.parse(
  readFileSync(new URL('../public/models/atlas.json', import.meta.url), 'utf8'),
);

test('sided anatomy notes use the same side for related structures', () => {
  const part = atlas.parts.find((item) => item.name === 'Right second rib');
  const concept = atlas.concepts.find((item) => item.id === part.conceptId);
  const study = studyContext(atlas, concept, part);
  expect(study.text).toContain('sternal angle');
  expect(study.source.href).toContain('7-4-the-thoracic-cage');
  const cartilage = study.related.find((item) => item.concept.id === 'FMA7703');
  expect(atlas.parts.find((item) => item.id === cartilage.meshId).name).toBe(
    'Right second costal cartilage',
  );
  const sternum = study.related.find((item) => item.concept.id === 'FMA7485');
  expect(sternum.meshId).toBeUndefined();
});

test('uncurated connections use complete catalogue membership', () => {
  const part = atlas.parts.find((item) => item.name === 'Left ulnar vein');
  const concept = atlas.concepts.find((item) => item.id === part.conceptId);
  const study = studyContext(atlas, concept, part);
  expect(study.isConnection).toBe(false);
  expect(study.related.length).toBeGreaterThan(0);
  expect(study.related.every((item) => item.concept.elements.includes(part.id))).toBe(true);
});

test('bookmarks retain public identifiers and deduplicate the same mesh across concepts', () => {
  const keys = new Map();
  const storage = {
    get length() {
      return keys.size;
    },
    key: (index) => Array.from(keys.keys())[index] ?? null,
    getItem: (key) => keys.get(key) ?? null,
    setItem: (key, value) => keys.set(key, value),
    removeItem: (key) => keys.delete(key),
  };
  setStudyBookmark(storage, {structureId: 'FMA13303', meshId: 'FJ3262'}, true);
  setStudyBookmark(storage, {structureId: 'FMA23131', meshId: 'FJ3262'}, true);
  setStudyBookmark(storage, {structureId: 'FMA7620'}, true);
  keys.set(STUDY_STORAGE_PREFIX + 'FJ3229', 'private-selection');
  keys.set('other-site-key', 'ignored');
  expect(readStudySet(storage)).toEqual([
    {structureId: 'FMA23131', meshId: 'FJ3262'},
    {structureId: 'FMA7620'},
  ]);
  expect(() => setStudyBookmark(storage, {structureId: 'private-selection'}, true)).toThrow();
  setStudyBookmark(storage, {structureId: 'FMA13303', meshId: 'FJ3262'}, false);
  expect(readStudySet(storage)).toEqual([{structureId: 'FMA7620'}]);
  expect(keys.get('other-site-key')).toBe('ignored');
});
