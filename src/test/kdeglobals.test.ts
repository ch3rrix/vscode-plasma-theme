import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { parseKdeColor, toHex } from '../color';
import { kdeglobalsLayers, loadKdeGlobals, parseIni, readScheme } from '../kdeglobals';
import { FIXTURE } from './fixture';

test('parseKdeColor handles rgb, rgba and garbage', () => {
  assert.deepEqual(parseKdeColor('1,2,3'), { r: 1, g: 2, b: 3, a: 255 });
  assert.deepEqual(parseKdeColor(' 1, 2 ,3,4 '), { r: 1, g: 2, b: 3, a: 4 });
  assert.equal(parseKdeColor('1,2'), undefined);
  assert.equal(parseKdeColor('256,0,0'), undefined);
  assert.equal(parseKdeColor('#ffffff'), undefined);
});

test('parseIni keeps nested group names and strips $ modifiers', () => {
  const ini = parseIni(FIXTURE);
  assert.ok(ini.has('Colors:Header][Inactive'));
  assert.equal(ini.get('General')?.get('ColorScheme'), 'MyDark');
  assert.equal(ini.get('Colors:View')?.get('BackgroundNormal'), '15,23,30');
});

test('readScheme reads sets, falls back to Window, then Header', () => {
  const s = readScheme(parseIni(FIXTURE));
  assert.equal(s.name, 'MyDark');
  assert.equal(toHex(s.sets.view.BackgroundNormal), '#0f171e');
  // Selection has no DecorationFocus → from Window → Window lacks it → Breeze default
  assert.equal(toHex(s.sets.selection.DecorationFocus), '#3daee9');
  // Button missing entirely → copies Window
  assert.deepEqual(s.sets.button.BackgroundNormal, s.sets.window.BackgroundNormal);
  // Header][Inactive: own bg (with alpha), fg falls back to Header → Window
  assert.equal(toHex(s.sets.headerInactive.BackgroundNormal), '#0a0b0c80');
  assert.deepEqual(s.sets.headerInactive.ForegroundNormal, s.sets.window.ForegroundNormal);
  assert.equal(s.present.header, true);
  assert.equal(s.present.tooltip, false);
  assert.equal(toHex(s.wm.activeBackground!), '#567da6');
  assert.equal(s.wm.activeForeground, undefined);
});

test('readScheme throws without color sections', () => {
  assert.throws(() => readScheme(parseIni('[General]\nfoo=bar\n')), /No KDE color scheme/);
});

test('loadKdeGlobals merges layers with later files winning and skips missing ones', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kdeg-'));
  const low = path.join(dir, 'low');
  const high = path.join(dir, 'high');
  fs.writeFileSync(low, '[General]\nColorScheme=Low\n[Colors:View]\nBackgroundNormal=1,1,1\nForegroundNormal=9,9,9\n');
  fs.writeFileSync(high, '[Colors:View]\nBackgroundNormal=2,2,2\n');
  const { ini, files } = loadKdeGlobals([path.join(dir, 'missing'), low, high]);
  assert.deepEqual(files, [low, high]);
  assert.equal(ini.get('Colors:View')?.get('BackgroundNormal'), '2,2,2');
  assert.equal(ini.get('Colors:View')?.get('ForegroundNormal'), '9,9,9');
  assert.equal(ini.get('General')?.get('ColorScheme'), 'Low');
  fs.rmSync(dir, { recursive: true });
});

test('kdeglobalsLayers honours XDG_CONFIG_HOME', () => {
  assert.deepEqual(kdeglobalsLayers({ XDG_CONFIG_HOME: '/x' }), [
    '/etc/xdg/kdeglobals',
    '/x/kdedefaults/kdeglobals',
    '/x/kdeglobals',
  ]);
});
