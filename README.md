# Plasma Theme Sync for VS Code

Adapts VS Code's workbench colors to your active KDE Plasma color scheme.

## Commands

| Command | What it does |
| --- | --- |
| **Plasma Theme: Apply KDE Plasma Colors** (`plasmaTheme.apply`) | Reads `kdeglobals` and writes ~290 color overrides to `workbench.colorCustomizations` in your **user** settings. |
| **Plasma Theme: Restore Theme Colors** (`plasmaTheme.restore`) | Removes those overrides again, so the theme's own colors come back. Any `workbench.colorCustomizations` entries you added yourself, including `"[Theme Name]"` scopes, are kept. |

Re-run *Apply* after changing your Plasma color scheme or accent color.

## Where colors come from

KConfig layers are merged with later files winning, the same way KDE does it:

1. `/etc/xdg/kdeglobals`
2. `$XDG_CONFIG_HOME/kdedefaults/kdeglobals` (set by the Global Theme; holds `ColorScheme=`)
3. `$XDG_CONFIG_HOME/kdeglobals` (the effective colors, including the accent color from your wallpaper)

The `[Colors:Window|View|Button|Selection|Tooltip|Header|Header][Inactive]` sets map to VS Code UI roles:

- **Window:** side bar, activity bar, panel, status bar.
- **View:** editor, inputs, terminal.
- **Selection:** selections, buttons, badges. Highlight colors get transparency where VS Code requires it.
- **Header:** title bar, falling back to `[WM]` on older schemes.
- **Negative, Neutral and Positive foregrounds:** errors, warnings, git and diff colors, and the terminal ANSI palette.

Syntax highlighting is not changed; it still comes from your VS Code color theme. If your Plasma scheme is dark and the VS Code theme is light (or the reverse), *Apply* warns you and offers to switch themes. Turning on `window.autoDetectColorScheme` keeps the two in step.

## Development

```sh
npm install
npm test            # compile + unit tests (node:test)
npm run package     # builds vscode-plasma-theme-<version>.vsix
code --install-extension vscode-plasma-theme-0.0.1.vsix
```

To try it without installing, press F5 in this folder, or run `code --extensionDevelopmentPath=$PWD`.

Color IDs reference: https://code.visualstudio.com/api/references/theme-color
