'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Load config.example.json defaults, merge with config.json if present,
 * then overlay any matching env vars. Never requires editing .js files.
 */
function loadConfig(rootDir) {
  const examplePath = path.join(rootDir, 'config.example.json');
  const configPath = path.join(rootDir, 'config.json');

  let base = {};
  if (fs.existsSync(examplePath)) {
    base = JSON.parse(fs.readFileSync(examplePath, 'utf8'));
  }
  let overlay = {};
  if (fs.existsSync(configPath)) {
    overlay = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }
  return deepMerge(base, overlay);
}

function deepMerge(a, b) {
  if (Array.isArray(b)) return b.slice();
  if (b && typeof b === 'object') {
    const out = { ...(a && typeof a === 'object' ? a : {}) };
    for (const [k, v] of Object.entries(b)) {
      out[k] = deepMerge(out[k], v);
    }
    return out;
  }
  return b === undefined ? a : b;
}

function parseColor(value, fallback = 0x5865f2) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/^#/, '');
    const n = Number.parseInt(cleaned, 16);
    if (!Number.isNaN(n)) return n;
  }
  return fallback;
}

module.exports = { loadConfig, deepMerge, parseColor };
