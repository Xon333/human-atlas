import assert from 'node:assert/strict';
import {test} from 'vitest';
import {courseSourceRequestKey, courseSourceUrl, sourcePdfLabel} from '../app/course-sources.ts';

test('source labels distinguish book/lecture and retain physical page numbers', () => {
  assert.equal(
    sourcePdfLabel('private/Reference Book.pdf', 337),
    'Reference Book · fizična str. 337',
  );
  assert.equal(sourcePdfLabel('private/Lecture.PDF', 54), 'Lecture · fizična str. 54');
});

test('all source kinds preserve encoded binding identities and browser-only PDF fragments', () => {
  const ids = ['one', 'a/b', 'a%2Fb', 'Členitev (A)!', "ž's #2", '🦴'];
  for (const id of ids) {
    for (const {source, suffix} of [
      {source: {kind: 'pdf'}, suffix: 'pdf'},
      {source: {kind: 'figure', index: 0}, suffix: 'figure/0'},
      {source: {kind: 'figure', index: 7}, suffix: 'figure/7'},
      {source: {kind: 'capture'}, suffix: 'capture'},
    ]) {
      const canonical = courseSourceUrl(id, source);
      const emitted = new URL(canonical, 'https://atlas.invalid');
      const legacy = `/api/course/sources/${encodeURIComponent(id)}/${suffix}`;
      assert.equal(decodeURIComponent(emitted.pathname.split('/')[4]), id);
      assert.equal(courseSourceRequestKey(emitted.pathname), canonical);
      assert.equal(courseSourceRequestKey(legacy), canonical);
    }
    const pdf = new URL(courseSourceUrl(id, {kind: 'pdf', page: 7}), 'https://atlas.invalid');
    assert.equal(pdf.hash, '#page=7');
    assert.equal(courseSourceRequestKey(pdf.pathname), courseSourceUrl(id, {kind: 'pdf'}));
  }
});

test('unknown and ambiguous source paths cannot resolve to an allowlist key', () => {
  for (const end of [
    'sample/note',
    'sample/figure/00',
    'sample/figure/-1',
    'sample/figure/9007199254740992',
    'sample/pdf/extra',
    '%/pdf',
    '%2E%2E/pdf',
    'sample%2F..%2Fbook/pdf',
    'sample%00/pdf',
  ]) {
    assert.equal(courseSourceRequestKey(`/api/course/sources/${end}`), null, end);
  }
  assert.equal(courseSourceRequestKey('/api/course/sources-other/sample/pdf'), null);
});
