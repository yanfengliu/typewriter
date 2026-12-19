import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const simDir = path.join(repoRoot, 'src', 'sim');

function collectSourceFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|js|mjs|cjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files.sort();
}

// Strip JS/TS comments; optionally replace string literal interiors with spaces while keeping line breaks.
function stripSyntax(source, blankStrings) {
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }
    if (ch === '\'' || ch === '"') {
      const quote = ch;
      out += quote;
      i += 1;
      while (i < n && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < n) {
          out += blankStrings ? (source[i + 1] === '\n' ? '\n' : '  ') : source[i] + source[i + 1];
          i += 2;
          continue;
        }
        out += source[i] === '\n' ? '\n' : (blankStrings ? ' ' : source[i]);
        i += 1;
      }
      if (i < n) {
        out += quote;
        i += 1;
      }
      continue;
    }
    if (ch === '`') {
      out += '`';
      i += 1;
      while (i < n && source[i] !== '`') {
        if (source[i] === '\\' && i + 1 < n) {
          out += blankStrings ? (source[i + 1] === '\n' ? '\n' : '  ') : source[i] + source[i + 1];
          i += 2;
          continue;
        }
        if (source[i] === '$' && source[i + 1] === '{') {
          out += '${';
          i += 2;
          let depth = 1;
          while (i < n && depth > 0) {
            if (source[i] === '{') depth += 1;
            else if (source[i] === '}') depth -= 1;
            out += source[i];
            i += 1;
          }
          continue;
        }
        out += source[i] === '\n' ? '\n' : (blankStrings ? ' ' : source[i]);
        i += 1;
      }
      if (i < n) {
        out += '`';
        i += 1;
      }
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

test('src/sim never imports three or references window/document', () => {
  const files = collectSourceFiles(simDir);
  assert.ok(files.length > 0, 'expected TypeScript/JavaScript source files under src/sim');

  const threeImportPatterns = [
    /\b(?:import|export)\b[^;\n]*?\bfrom\s*['"]three(?:\/[^'"]*)?['"]/g,
    /\bimport\s*['"]three(?:\/[^'"]*)?['"]/g,
    /\b(?:import|require)\s*\(\s*['"]three(?:\/[^'"]*)?['"]\s*\)/g,
  ];
  const domGlobalPattern = /\b(window|document)\b/g;

  const violations = [];
  for (const file of files) {
    const rel = path.relative(repoRoot, file).replace(/\\/g, '/');
    const raw = fs.readFileSync(file, 'utf8');
    const noComments = stripSyntax(raw, false);
    const codeOnly = stripSyntax(raw, true);

    for (const pattern of threeImportPatterns) {
      for (const match of noComments.matchAll(pattern)) {
        const line = noComments.slice(0, match.index).split('\n').length;
        violations.push(`${rel}:${line} imports three (${match[0].trim()})`);
      }
    }

    for (const match of codeOnly.matchAll(domGlobalPattern)) {
      const line = codeOnly.slice(0, match.index).split('\n').length;
      violations.push(`${rel}:${line} references DOM global ${match[1]}`);
    }
  }

  assert.deepEqual(violations, []);
});
