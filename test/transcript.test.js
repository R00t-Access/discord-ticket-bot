'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  escapeHtml,
  buildTxtTranscript,
  buildHtmlTranscript,
  writeTranscripts,
} = require('../utils/transcript');

describe('transcript', () => {
  const messages = [
    { authorTag: 'Alice#1', authorId: '1', content: 'Hello <world>', createdAt: 1700000000000 },
    { authorTag: 'Bob#2', authorId: '2', content: 'Hi & bye', createdAt: 1700000001000 },
  ];
  const meta = { ticketId: 'abc', userId: '1', guildName: 'Test Guild' };

  it('escapes html', () => {
    assert.equal(escapeHtml('a<b>"c"&'), 'a&lt;b&gt;&quot;c&quot;&amp;');
  });

  it('builds txt transcript', () => {
    const txt = buildTxtTranscript(messages, meta);
    assert.match(txt, /Ticket transcript: abc/);
    assert.match(txt, /Alice#1/);
    assert.match(txt, /Hello <world>/);
  });

  it('builds html transcript with escaping', () => {
    const html = buildHtmlTranscript(messages, meta);
    assert.match(html, /Hello &lt;world&gt;/);
    assert.match(html, /Hi &amp; bye/);
    assert.doesNotMatch(html, /Hello <world>/);
  });

  it('writes files', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ticket-tx-'));
    const out = writeTranscripts(dir, 'abc', messages, meta);
    assert.ok(fs.existsSync(out.txtPath));
    assert.ok(fs.existsSync(out.htmlPath));
  });
});
