import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { parseIni, readScheme } from '../kdeglobals';
import { MANAGED_KEYS, buildColorCustomizations } from '../mapping';
import { FIXTURE } from './fixture';

const colors = buildColorCustomizations(readScheme(parseIni(FIXTURE)));

/** IDs the VS Code docs say "must not be opaque". */
const MUST_BE_TRANSPARENT = [
  'editor.inactiveSelectionBackground',
  'editor.selectionHighlightBackground',
  'editor.wordHighlightBackground',
  'editor.wordHighlightStrongBackground',
  'editor.wordHighlightTextBackground',
  'editor.findMatchHighlightBackground',
  'editor.findRangeHighlightBackground',
  'editor.hoverHighlightBackground',
  'editor.rangeHighlightBackground',
  'editor.foldBackground',
  'editorOverviewRuler.findMatchForeground',
  'editorOverviewRuler.selectionHighlightForeground',
  'diffEditor.insertedTextBackground',
  'diffEditor.removedTextBackground',
  'diffEditor.insertedLineBackground',
  'diffEditor.removedLineBackground',
  'terminal.findMatchBackground',
  'terminal.findMatchHighlightBackground',
  'sideBar.dropBackground',
];

test('every value is a valid hex color', () => {
  for (const [k, v] of Object.entries(colors)) {
    assert.match(v, /^#[0-9a-f]{6}([0-9a-f]{2})?$/, k);
  }
});

test('emitted keys are exactly MANAGED_KEYS', () => {
  assert.deepEqual(Object.keys(colors).sort(), [...MANAGED_KEYS].sort());
  assert.ok(MANAGED_KEYS.length > 200);
});

test('non-opaque-required colors have alpha < ff', () => {
  for (const k of MUST_BE_TRANSPARENT) {
    const v = colors[k];
    assert.ok(v, `${k} missing`);
    assert.equal(v.length, 9, `${k}=${v} has no alpha`);
    assert.notEqual(v.slice(7), 'ff', k);
  }
});

test('key roles map as expected', () => {
  assert.equal(colors['editor.background'], '#0f171e');
  assert.equal(colors['editor.foreground'], '#f5fdff');
  assert.equal(colors['focusBorder'], '#6ea4dd');
  assert.equal(colors['list.activeSelectionBackground'], '#5379a1');
  assert.equal(colors['terminal.ansiRed'], '#ca5565');
  assert.equal(colors['titleBar.activeBackground'], '#1e2832'); // Header present → Header, not [WM]
});

test('modern UI side bar surfaces match the classic side bar', () => {
  for (const k of ['modernSideBar.background', 'surface.background']) {
    assert.equal(colors[k], colors['sideBar.background'], k);
  }
  assert.equal(colors['modernSideBar.foreground'], colors['sideBar.foreground']);
});

test('title bar falls back to [WM] when no Header colors exist', () => {
  const noHeader = FIXTURE.replace(/\[Colors:Header\][\s\S]*?\[General\]/, '[General]');
  const c = buildColorCustomizations(readScheme(parseIni(noHeader)));
  assert.equal(c['titleBar.activeBackground'], '#567da6');
  assert.equal(c['titleBar.inactiveForeground'], '#a3a7aa');
});
