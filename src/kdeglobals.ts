import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Color, parseKdeColor } from './color';

/** section name → key → raw value */
export type Ini = Map<string, Map<string, string>>;

/**
 * Minimal KConfig (INI) parser.
 * - Group headers may be nested: `[Colors:Header][Inactive]` → section "Colors:Header][Inactive".
 * - Key modifiers like `Key[$e]` / `Key[$i]` are stripped; localized keys (`Name[de]`) are kept as-is.
 * - `#` / `;` comment lines and blank lines are ignored.
 */
export function parseIni(text: string, into: Ini = new Map()): Ini {
  let current: Map<string, string> | undefined;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      const name = line.slice(1, -1);
      current = into.get(name);
      if (!current) {
        current = new Map();
        into.set(name, current);
      }
      continue;
    }
    const eq = line.indexOf('=');
    if (eq <= 0 || !current) continue;
    const key = line.slice(0, eq).trim().replace(/\[\$[a-z]+\]/g, '');
    current.set(key, line.slice(eq + 1).trim());
  }
  return into;
}

/** Config layers in increasing priority (later wins). */
export function kdeglobalsLayers(env: NodeJS.ProcessEnv = process.env): string[] {
  const configHome = env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return [
    '/etc/xdg/kdeglobals',
    path.join(configHome, 'kdedefaults', 'kdeglobals'),
    path.join(configHome, 'kdeglobals'),
  ];
}

/** Read and merge all existing kdeglobals layers. Returns the merged INI and the files that were read. */
export function loadKdeGlobals(files: string[] = kdeglobalsLayers()): { ini: Ini; files: string[] } {
  const ini: Ini = new Map();
  const read: string[] = [];
  for (const file of files) {
    let text: string;
    try {
      text = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    parseIni(text, ini);
    read.push(file);
  }
  return { ini, files: read };
}

export const COLOR_KEYS = [
  'BackgroundNormal',
  'BackgroundAlternate',
  'ForegroundNormal',
  'ForegroundInactive',
  'ForegroundActive',
  'ForegroundLink',
  'ForegroundVisited',
  'ForegroundNegative',
  'ForegroundNeutral',
  'ForegroundPositive',
  'DecorationFocus',
  'DecorationHover',
] as const;

export type ColorKey = (typeof COLOR_KEYS)[number];
export type ColorSet = Record<ColorKey, Color>;

export const SET_NAMES = {
  window: 'Colors:Window',
  view: 'Colors:View',
  button: 'Colors:Button',
  selection: 'Colors:Selection',
  tooltip: 'Colors:Tooltip',
  complementary: 'Colors:Complementary',
  header: 'Colors:Header',
  headerInactive: 'Colors:Header][Inactive',
} as const;

export type SetName = keyof typeof SET_NAMES;

export interface WmColors {
  activeBackground?: Color;
  activeForeground?: Color;
  inactiveBackground?: Color;
  inactiveForeground?: Color;
}

export interface PlasmaScheme {
  /** Color scheme name from [General] ColorScheme, if known. */
  name?: string;
  sets: Record<SetName, ColorSet>;
  wm: WmColors;
  /** Which sets were actually present (vs. derived by fallback). */
  present: Record<SetName, boolean>;
}

/** Breeze Light defaults, used only when a key is missing from every layer. */
const BREEZE_FALLBACK: Record<ColorKey, string> = {
  BackgroundNormal: '239,240,241',
  BackgroundAlternate: '227,229,231',
  ForegroundNormal: '35,38,41',
  ForegroundInactive: '112,125,138',
  ForegroundActive: '61,174,233',
  ForegroundLink: '41,128,185',
  ForegroundVisited: '155,89,182',
  ForegroundNegative: '218,68,83',
  ForegroundNeutral: '246,116,0',
  ForegroundPositive: '39,174,96',
  DecorationFocus: '61,174,233',
  DecorationHover: '147,206,233',
};

function readSet(section: Map<string, string> | undefined, fallback: ColorSet | undefined): ColorSet {
  const out = {} as ColorSet;
  for (const key of COLOR_KEYS) {
    const raw = section?.get(key);
    const parsed = raw !== undefined ? parseKdeColor(raw) : undefined;
    out[key] = parsed ?? fallback?.[key] ?? parseKdeColor(BREEZE_FALLBACK[key])!;
  }
  return out;
}

/** Build a PlasmaScheme from merged kdeglobals. Throws if there are no color sections at all. */
export function readScheme(ini: Ini): PlasmaScheme {
  const has = (n: SetName): boolean => ini.has(SET_NAMES[n]);
  if (!has('window') && !has('view')) {
    throw new Error('No KDE color scheme found: kdeglobals has neither [Colors:Window] nor [Colors:View].');
  }

  // Window is the base everything else falls back to; it itself falls back to View.
  const window = readSet(ini.get(SET_NAMES.window), has('window') ? undefined : readSet(ini.get(SET_NAMES.view), undefined));
  const fromWindow = (n: SetName): ColorSet => readSet(ini.get(SET_NAMES[n]), window);
  const header = fromWindow('header');

  const sets: Record<SetName, ColorSet> = {
    window,
    view: fromWindow('view'),
    button: fromWindow('button'),
    selection: fromWindow('selection'),
    tooltip: fromWindow('tooltip'),
    complementary: fromWindow('complementary'),
    header,
    headerInactive: readSet(ini.get(SET_NAMES.headerInactive), header),
  };

  const present = Object.fromEntries((Object.keys(SET_NAMES) as SetName[]).map((n) => [n, has(n)])) as Record<SetName, boolean>;

  const wmSection = ini.get('WM');
  const wmColor = (k: string): Color | undefined => {
    const raw = wmSection?.get(k);
    return raw !== undefined ? parseKdeColor(raw) : undefined;
  };
  const wm: WmColors = {
    activeBackground: wmColor('activeBackground'),
    activeForeground: wmColor('activeForeground'),
    inactiveBackground: wmColor('inactiveBackground'),
    inactiveForeground: wmColor('inactiveForeground'),
  };

  const name = ini.get('General')?.get('ColorScheme') || undefined;
  return { name, sets, wm, present };
}
