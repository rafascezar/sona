import test from 'node:test';
import assert from 'node:assert/strict';
import {findPublication, wordmark, pubIcon, hasLogo, siteOf} from '../src/publications.js';

const list = [
  {name: 'Compact', aliases: ['Compact Magazine'], domains: ['compactmag.com'], site: 'https://www.compactmag.com/',
    wordmark: '<svg width="120" height="20" viewBox="0 0 120 20" onload="alert(1)"><script>alert(1)</script><path d="M0 0h10v10z"/></svg>', icon: ''},
  {name: 'The Atlantic', domains: ['theatlantic.com'], wordmark: 'https://cdn.example.com/atlantic.png'},
  {name: 'Bad', wordmark: 'javascript:alert(1)'},
];

test('publications match by name, alias or web address', () => {
  assert.equal(findPublication(' compact ', '', list).name, 'Compact');
  assert.equal(findPublication('Compact Magazine', '', list).name, 'Compact');
  assert.equal(findPublication('', 'https://www.compactmag.com/article/x', list).name, 'Compact');
  assert.equal(findPublication('Elsewhere', 'https://news.theatlantic.com/a', list).name, 'The Atlantic');
  assert.equal(findPublication('Unknown', 'https://example.org/', list), null);
});

test('SVG wordmarks are inlined without scripts, handlers or a fixed size', () => {
  const html = wordmark('Compact', '', {list});
  assert.match(html, /role="img" aria-label="Compact"/);
  assert.doesNotMatch(html, /script|onload|width="120"|height="20"/);
  assert.match(html, /viewBox="0 0 120 20"/);
  assert.ok(hasLogo('Compact', '', list));
});

test('image wordmarks become images; unsafe or missing logos fall back to the name', () => {
  assert.match(wordmark('The Atlantic', '', {list}), /<img class="pub-logo pub-wordmark" src="https:\/\/cdn.example.com\/atlantic.png" alt="The Atlantic"/);
  assert.equal(wordmark('Bad', '', {list}), '<span class="pub-name ">Bad</span>');
  assert.equal(wordmark('No <Logo>', '', {list}), '<span class="pub-name ">No &lt;Logo&gt;</span>');
  assert.equal(hasLogo('Bad', '', list), false);
});

test('icons fall back to a monogram, and the site falls back to the article origin', () => {
  assert.equal(pubIcon('The Atlantic', '', {list}), '<span class="pub-monogram" aria-hidden="true">A</span>');
  assert.equal(siteOf('Compact', '', list), 'https://www.compactmag.com/');
  assert.equal(siteOf('Unknown', 'https://example.org/a/b', list), 'https://example.org/');
});
