'use strict';

const fs = require('fs');
const path = require('path');

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * @param {Array<{ authorTag: string, authorId: string, content: string, createdAt: number }>} messages
 * @param {{ ticketId: string, userId: string, guildName?: string }} meta
 */
function buildTxtTranscript(messages, meta) {
  const lines = [
    `Ticket transcript: ${meta.ticketId}`,
    `Opener: ${meta.userId}`,
    `Guild: ${meta.guildName || ''}`,
    `Messages: ${messages.length}`,
    '---',
  ];
  for (const m of messages) {
    const ts = new Date(m.createdAt).toISOString();
    lines.push(`[${ts}] ${m.authorTag} (${m.authorId}): ${m.content}`);
  }
  return lines.join('\n') + '\n';
}

function buildHtmlTranscript(messages, meta) {
  const rows = messages
    .map((m) => {
      const ts = new Date(m.createdAt).toISOString();
      return `<div class="msg"><span class="ts">${escapeHtml(ts)}</span> <strong>${escapeHtml(m.authorTag)}</strong>: ${escapeHtml(m.content)}</div>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Ticket ${escapeHtml(meta.ticketId)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:800px;margin:2rem auto;padding:0 1rem}
.msg{padding:.4rem 0;border-bottom:1px solid #eee}.ts{color:#888;font-size:.85em}</style>
</head><body>
<h1>Ticket ${escapeHtml(meta.ticketId)}</h1>
<p>Opener: ${escapeHtml(meta.userId)} · Guild: ${escapeHtml(meta.guildName || '')}</p>
${rows || '<p><em>No messages.</em></p>'}
</body></html>
`;
}

function writeTranscripts(dir, ticketId, messages, meta, { html = true, txt = true } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, ticketId);
  const out = {};
  if (txt) {
    out.txtPath = `${base}.txt`;
    fs.writeFileSync(out.txtPath, buildTxtTranscript(messages, meta));
  }
  if (html) {
    out.htmlPath = `${base}.html`;
    fs.writeFileSync(out.htmlPath, buildHtmlTranscript(messages, meta));
  }
  return out;
}

module.exports = {
  escapeHtml,
  buildTxtTranscript,
  buildHtmlTranscript,
  writeTranscripts,
};
