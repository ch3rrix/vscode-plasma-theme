import * as vscode from 'vscode';
import { isDark } from './color';
import { loadKdeGlobals, readScheme } from './kdeglobals';
import { MANAGED_KEYS, buildColorCustomizations } from './mapping';

const SETTING = 'workbench.colorCustomizations';
type Customizations = Record<string, unknown>;

/** The user-level (global) value only; workspace values are left alone. */
function currentGlobal(): Customizations {
  const inspected = vscode.workspace.getConfiguration().inspect<Customizations>(SETTING);
  return { ...(inspected?.globalValue ?? {}) };
}

/** Copy of `value` without the keys this extension manages (user keys and "[Theme]" scopes survive). */
function withoutManaged(value: Customizations): Customizations {
  const managed = new Set(MANAGED_KEYS);
  return Object.fromEntries(Object.entries(value).filter(([k]) => !managed.has(k)));
}

async function applyPlasmaColors(): Promise<void> {
  const { ini, files } = loadKdeGlobals();
  if (files.length === 0) {
    void vscode.window.showErrorMessage('Plasma Theme: no kdeglobals file found (looked in ~/.config and /etc/xdg).');
    return;
  }

  let scheme;
  try {
    scheme = readScheme(ini);
  } catch (err) {
    void vscode.window.showErrorMessage(`Plasma Theme: ${(err as Error).message}`);
    return;
  }

  const generated = buildColorCustomizations(scheme);
  const next = { ...withoutManaged(currentGlobal()), ...generated };
  await vscode.workspace.getConfiguration().update(SETTING, next, vscode.ConfigurationTarget.Global);

  const label = scheme.name ? ` (scheme: ${scheme.name})` : '';
  void vscode.window.showInformationMessage(`Plasma Theme: applied ${Object.keys(generated).length} colors${label}.`);

  // Syntax colors still come from the active VS Code theme; warn on a light/dark mismatch.
  const plasmaDark = isDark(scheme.sets.view.BackgroundNormal);
  const kind = vscode.window.activeColorTheme.kind;
  const themeDark = kind === vscode.ColorThemeKind.Dark || kind === vscode.ColorThemeKind.HighContrast;
  if (plasmaDark !== themeDark) {
    const pick = await vscode.window.showWarningMessage(
      `Plasma Theme: your Plasma scheme is ${plasmaDark ? 'dark' : 'light'} but the active VS Code theme is ${
        themeDark ? 'dark' : 'light'
      }. Syntax highlighting comes from the VS Code theme and may be hard to read.`,
      'Select Color Theme',
    );
    if (pick) await vscode.commands.executeCommand('workbench.action.selectTheme');
  }
}

async function restoreThemeColors(): Promise<void> {
  const current = currentGlobal();
  const remaining = withoutManaged(current);
  const removed = Object.keys(current).length - Object.keys(remaining).length;
  if (removed === 0) {
    void vscode.window.showInformationMessage('Plasma Theme: no Plasma colors to remove.');
    return;
  }
  const value = Object.keys(remaining).length > 0 ? remaining : undefined;
  await vscode.workspace.getConfiguration().update(SETTING, value, vscode.ConfigurationTarget.Global);
  void vscode.window.showInformationMessage(`Plasma Theme: removed ${removed} custom colors; theme restored.`);
}

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('plasmaTheme.apply', applyPlasmaColors),
    vscode.commands.registerCommand('plasmaTheme.restore', restoreThemeColors),
  );
}

export function deactivate(): void {}
