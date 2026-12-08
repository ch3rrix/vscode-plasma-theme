import { Color, WHITE, mix, toHex, withAlpha } from './color';
import { PlasmaScheme, parseIni, readScheme } from './kdeglobals';

/**
 * Map a Plasma color scheme to VS Code `workbench.colorCustomizations`.
 * Every key is always emitted (no conditional keys), so MANAGED_KEYS is exact.
 * Color IDs: https://code.visualstudio.com/api/references/theme-color
 */
export function buildColorCustomizations(scheme: PlasmaScheme): Record<string, string> {
  const { window: win, view, button, selection: sel, tooltip, header, headerInactive } = scheme.sets;
  const { wm } = scheme;

  const focus = view.DecorationFocus;
  const hover = view.DecorationHover;
  const negative = view.ForegroundNegative;
  const neutral = view.ForegroundNeutral;
  const positive = view.ForegroundPositive;
  const link = view.ForegroundLink;

  const winBorder = mix(win.BackgroundNormal, win.ForegroundNormal, 0.15);
  const viewBorder = mix(view.BackgroundNormal, view.ForegroundNormal, 0.15);
  const faint = mix(view.BackgroundNormal, view.ForegroundNormal, 0.15);
  const dim = mix(view.BackgroundNormal, view.ForegroundNormal, 0.35);

  // Title bar: Plasma ≥5.25 Header colors; older schemes only have [WM].
  const usingHeader = scheme.present.header;
  const titleActiveBg = usingHeader ? header.BackgroundNormal : wm.activeBackground ?? win.BackgroundNormal;
  const titleActiveFg = usingHeader ? header.ForegroundNormal : wm.activeForeground ?? win.ForegroundNormal;
  const titleInactiveBg = usingHeader ? headerInactive.BackgroundNormal : wm.inactiveBackground ?? win.BackgroundNormal;
  const titleInactiveFg = usingHeader ? headerInactive.ForegroundNormal : wm.inactiveForeground ?? win.ForegroundInactive;

  const bright = (c: Color): Color => mix(c, WHITE, 0.25);
  const a = withAlpha;

  const colors: Record<string, Color> = {
    // Base
    foreground: win.ForegroundNormal,
    descriptionForeground: view.ForegroundInactive,
    disabledForeground: win.ForegroundInactive,
    errorForeground: negative,
    focusBorder: focus,
    'icon.foreground': win.ForegroundNormal,
    'selection.background': a(sel.BackgroundNormal, 0.6),
    'widget.border': winBorder,
    'widget.shadow': a({ r: 0, g: 0, b: 0, a: 255 }, 0.35),
    'sash.hoverBorder': focus,
    'textLink.foreground': link,
    'textLink.activeForeground': view.ForegroundActive,
    'textBlockQuote.background': view.BackgroundAlternate,
    'textBlockQuote.border': focus,
    'textCodeBlock.background': view.BackgroundAlternate,
    'textPreformat.foreground': view.ForegroundActive,
    'textSeparator.foreground': viewBorder,

    // Title bar / menus
    'titleBar.activeBackground': titleActiveBg,
    'titleBar.activeForeground': titleActiveFg,
    'titleBar.inactiveBackground': titleInactiveBg,
    'titleBar.inactiveForeground': titleInactiveFg,
    'titleBar.border': winBorder,
    'menubar.selectionBackground': a(hover, 0.25),
    'menubar.selectionForeground': titleActiveFg,
    'menu.background': view.BackgroundNormal,
    'menu.foreground': view.ForegroundNormal,
    'menu.selectionBackground': sel.BackgroundNormal,
    'menu.selectionForeground': sel.ForegroundNormal,
    'menu.separatorBackground': viewBorder,
    'menu.border': viewBorder,
    'commandCenter.background': mix(titleActiveBg, titleActiveFg, 0.06),
    'commandCenter.foreground': titleActiveFg,
    'commandCenter.activeBackground': mix(titleActiveBg, titleActiveFg, 0.12),
    'commandCenter.border': mix(titleActiveBg, titleActiveFg, 0.2),

    // Activity bar
    'activityBar.background': win.BackgroundNormal,
    'activityBar.foreground': win.ForegroundNormal,
    'activityBar.inactiveForeground': win.ForegroundInactive,
    'activityBar.border': winBorder,
    'activityBar.activeBorder': focus,
    'activityBar.activeBackground': a(hover, 0.15),
    'activityBarBadge.background': sel.BackgroundNormal,
    'activityBarBadge.foreground': sel.ForegroundNormal,
    'badge.background': sel.BackgroundNormal,
    'badge.foreground': sel.ForegroundNormal,

    // Side bar
    'sideBar.background': win.BackgroundNormal,
    'sideBar.foreground': win.ForegroundNormal,
    'sideBar.border': winBorder,
    'sideBar.dropBackground': a(hover, 0.25),
    'sideBarTitle.foreground': win.ForegroundNormal,
    'sideBarSectionHeader.background': win.BackgroundAlternate,
    'sideBarSectionHeader.foreground': win.ForegroundNormal,
    'sideBarSectionHeader.border': winBorder,

    // Modern UI (VS Code ≥1.149, not yet on the theme-color docs page). With modern UI on, the
    // side bar body paints `modernSideBar.background`, which falls back to `surface.background`,
    // a hardcoded gray, instead of `sideBar.background`. Other modern* IDs derive from colors set here.
    'surface.background': win.BackgroundNormal,
    'surface.foreground': win.ForegroundNormal,
    'surface.border': winBorder,
    'modernSideBar.background': win.BackgroundNormal,
    'modernSideBar.foreground': win.ForegroundNormal,
    'modernSideBar.border': winBorder,

    // Panel
    'panel.background': win.BackgroundNormal,
    'panel.border': winBorder,
    'panelTitle.activeBorder': focus,
    'panelTitle.activeForeground': win.ForegroundNormal,
    'panelTitle.inactiveForeground': win.ForegroundInactive,
    'panelSectionHeader.background': win.BackgroundAlternate,
    'panelSectionHeader.foreground': win.ForegroundNormal,
    'panelInput.border': winBorder,

    // Status bar
    'statusBar.background': win.BackgroundNormal,
    'statusBar.foreground': win.ForegroundNormal,
    'statusBar.border': winBorder,
    'statusBar.noFolderBackground': win.BackgroundNormal,
    'statusBar.noFolderForeground': win.ForegroundNormal,
    'statusBar.debuggingBackground': neutral,
    'statusBar.debuggingForeground': view.BackgroundNormal,
    'statusBarItem.hoverBackground': a(hover, 0.3),
    'statusBarItem.activeBackground': a(hover, 0.45),
    'statusBarItem.remoteBackground': sel.BackgroundNormal,
    'statusBarItem.remoteForeground': sel.ForegroundNormal,
    'statusBarItem.prominentBackground': a(sel.BackgroundNormal, 0.6),
    'statusBarItem.errorBackground': negative,
    'statusBarItem.errorForeground': view.BackgroundNormal,
    'statusBarItem.warningBackground': neutral,
    'statusBarItem.warningForeground': view.BackgroundNormal,

    // Editor groups & tabs
    'editorGroup.border': winBorder,
    'editorGroup.dropBackground': a(hover, 0.2),
    'editorGroupHeader.tabsBackground': win.BackgroundNormal,
    'editorGroupHeader.tabsBorder': winBorder,
    'editorGroupHeader.noTabsBackground': win.BackgroundNormal,
    'tab.activeBackground': view.BackgroundNormal,
    'tab.unfocusedActiveBackground': view.BackgroundNormal,
    'tab.activeForeground': view.ForegroundNormal,
    'tab.unfocusedActiveForeground': view.ForegroundInactive,
    'tab.inactiveBackground': win.BackgroundNormal,
    'tab.unfocusedInactiveBackground': win.BackgroundNormal,
    'tab.inactiveForeground': win.ForegroundInactive,
    'tab.unfocusedInactiveForeground': win.ForegroundInactive,
    'tab.border': winBorder,
    'tab.activeBorderTop': focus,
    'tab.unfocusedActiveBorderTop': a(focus, 0.5),
    'tab.hoverBackground': a(hover, 0.12),
    'tab.activeModifiedBorder': neutral,
    'tab.inactiveModifiedBorder': a(neutral, 0.6),
    'breadcrumb.background': view.BackgroundNormal,
    'breadcrumb.foreground': view.ForegroundInactive,
    'breadcrumb.focusForeground': view.ForegroundNormal,
    'breadcrumb.activeSelectionForeground': view.ForegroundActive,
    'breadcrumbPicker.background': view.BackgroundNormal,

    // Editor core
    'editor.background': view.BackgroundNormal,
    'editor.foreground': view.ForegroundNormal,
    'editorLineNumber.foreground': view.ForegroundInactive,
    'editorLineNumber.activeForeground': view.ForegroundNormal,
    'editorCursor.foreground': focus,
    'editor.lineHighlightBackground': view.BackgroundAlternate,
    'editor.lineHighlightBorder': a(view.BackgroundAlternate, 0),
    'editor.selectionBackground': a(sel.BackgroundNormal, 0.55),
    'editor.inactiveSelectionBackground': a(sel.BackgroundNormal, 0.3),
    'editor.selectionHighlightBackground': a(sel.BackgroundNormal, 0.25),
    'editor.wordHighlightBackground': a(sel.BackgroundNormal, 0.22),
    'editor.wordHighlightStrongBackground': a(sel.BackgroundNormal, 0.35),
    'editor.wordHighlightTextBackground': a(sel.BackgroundNormal, 0.22),
    'editor.findMatchBackground': a(neutral, 0.45),
    'editor.findMatchBorder': neutral,
    'editor.findMatchHighlightBackground': a(neutral, 0.22),
    'editor.findRangeHighlightBackground': a(sel.BackgroundNormal, 0.15),
    'editor.hoverHighlightBackground': a(hover, 0.2),
    'editor.rangeHighlightBackground': a(hover, 0.12),
    'editor.foldBackground': a(sel.BackgroundNormal, 0.12),
    'editorWhitespace.foreground': faint,
    'editorIndentGuide.background1': faint,
    'editorIndentGuide.activeBackground1': dim,
    'editorRuler.foreground': faint,
    'editorBracketMatch.background': a(focus, 0.15),
    'editorBracketMatch.border': focus,
    'editorLink.activeForeground': link,
    'editorCodeLens.foreground': view.ForegroundInactive,
    'editorGutter.background': view.BackgroundNormal,
    'editorGutter.addedBackground': positive,
    'editorGutter.modifiedBackground': view.ForegroundActive,
    'editorGutter.deletedBackground': negative,
    'editorGutter.foldingControlForeground': view.ForegroundInactive,
    'editorOverviewRuler.border': a(viewBorder, 0),
    'editorOverviewRuler.addedForeground': a(positive, 0.6),
    'editorOverviewRuler.modifiedForeground': a(view.ForegroundActive, 0.6),
    'editorOverviewRuler.deletedForeground': a(negative, 0.6),
    'editorOverviewRuler.errorForeground': negative,
    'editorOverviewRuler.warningForeground': neutral,
    'editorOverviewRuler.findMatchForeground': a(neutral, 0.7),
    'editorOverviewRuler.selectionHighlightForeground': a(sel.BackgroundNormal, 0.7),

    // Diagnostics
    'editorError.foreground': negative,
    'editorWarning.foreground': neutral,
    'editorInfo.foreground': link,
    'editorHint.foreground': positive,

    // Diff editor (backgrounds must be transparent)
    'diffEditor.insertedTextBackground': a(positive, 0.2),
    'diffEditor.removedTextBackground': a(negative, 0.2),
    'diffEditor.insertedLineBackground': a(positive, 0.12),
    'diffEditor.removedLineBackground': a(negative, 0.12),
    'diffEditor.border': viewBorder,
    'diffEditor.diagonalFill': a(viewBorder, 0.6),

    // Widgets
    'editorWidget.background': win.BackgroundNormal,
    'editorWidget.foreground': win.ForegroundNormal,
    'editorWidget.border': winBorder,
    'editorWidget.resizeBorder': focus,
    'editorSuggestWidget.background': view.BackgroundNormal,
    'editorSuggestWidget.foreground': view.ForegroundNormal,
    'editorSuggestWidget.border': viewBorder,
    'editorSuggestWidget.selectedBackground': sel.BackgroundNormal,
    'editorSuggestWidget.selectedForeground': sel.ForegroundNormal,
    'editorSuggestWidget.highlightForeground': link,
    'editorSuggestWidget.focusHighlightForeground': sel.ForegroundNormal,
    'editorHoverWidget.background': tooltip.BackgroundNormal,
    'editorHoverWidget.foreground': tooltip.ForegroundNormal,
    'editorHoverWidget.border': mix(tooltip.BackgroundNormal, tooltip.ForegroundNormal, 0.2),
    'editorHoverWidget.highlightForeground': tooltip.ForegroundLink,
    'editorHoverWidget.statusBarBackground': tooltip.BackgroundAlternate,
    'editorStickyScroll.background': view.BackgroundNormal,
    'editorStickyScrollHover.background': view.BackgroundAlternate,
    'peekView.border': focus,
    'peekViewEditor.background': view.BackgroundAlternate,
    'peekViewEditorGutter.background': view.BackgroundAlternate,
    'peekViewResult.background': win.BackgroundNormal,
    'peekViewResult.selectionBackground': sel.BackgroundNormal,
    'peekViewResult.selectionForeground': sel.ForegroundNormal,
    'peekViewTitle.background': win.BackgroundAlternate,
    'peekViewTitleLabel.foreground': win.ForegroundNormal,
    'peekViewTitleDescription.foreground': win.ForegroundInactive,

    // Lists & trees
    'list.activeSelectionBackground': sel.BackgroundNormal,
    'list.activeSelectionForeground': sel.ForegroundNormal,
    'list.activeSelectionIconForeground': sel.ForegroundNormal,
    'list.inactiveSelectionBackground': a(sel.BackgroundNormal, 0.35),
    'list.inactiveSelectionForeground': win.ForegroundNormal,
    'list.focusOutline': focus,
    'list.hoverBackground': a(hover, 0.2),
    'list.hoverForeground': win.ForegroundNormal,
    'list.dropBackground': a(hover, 0.3),
    'list.highlightForeground': link,
    'list.focusHighlightForeground': sel.ForegroundNormal,
    'list.errorForeground': negative,
    'list.warningForeground': neutral,
    'list.invalidItemForeground': negative,
    'list.deemphasizedForeground': win.ForegroundInactive,
    'tree.indentGuidesStroke': dim,
    'tree.inactiveIndentGuidesStroke': faint,
    'listFilterWidget.background': view.BackgroundNormal,
    'listFilterWidget.outline': focus,
    'listFilterWidget.noMatchesOutline': negative,

    // Quick input
    'quickInput.background': view.BackgroundNormal,
    'quickInput.foreground': view.ForegroundNormal,
    'quickInputTitle.background': win.BackgroundAlternate,
    'quickInputList.focusBackground': sel.BackgroundNormal,
    'quickInputList.focusForeground': sel.ForegroundNormal,
    'quickInputList.focusIconForeground': sel.ForegroundNormal,
    'pickerGroup.border': viewBorder,
    'pickerGroup.foreground': link,

    // Buttons, dropdowns, checkboxes, inputs
    'button.background': sel.BackgroundNormal,
    'button.foreground': sel.ForegroundNormal,
    'button.hoverBackground': mix(sel.BackgroundNormal, sel.DecorationHover, 0.35),
    'button.border': a(sel.BackgroundNormal, 0),
    'button.secondaryBackground': button.BackgroundNormal,
    'button.secondaryForeground': button.ForegroundNormal,
    'button.secondaryHoverBackground': mix(button.BackgroundNormal, button.DecorationHover, 0.3),
    'dropdown.background': button.BackgroundNormal,
    'dropdown.listBackground': view.BackgroundNormal,
    'dropdown.foreground': button.ForegroundNormal,
    'dropdown.border': mix(button.BackgroundNormal, button.ForegroundNormal, 0.2),
    'checkbox.background': button.BackgroundNormal,
    'checkbox.foreground': button.ForegroundNormal,
    'checkbox.border': mix(button.BackgroundNormal, button.ForegroundNormal, 0.2),
    'input.background': view.BackgroundNormal,
    'input.foreground': view.ForegroundNormal,
    'input.border': viewBorder,
    'input.placeholderForeground': view.ForegroundInactive,
    'inputOption.activeBackground': a(focus, 0.25),
    'inputOption.activeBorder': focus,
    'inputOption.activeForeground': view.ForegroundNormal,
    'inputValidation.errorBackground': mix(view.BackgroundNormal, negative, 0.2),
    'inputValidation.errorBorder': negative,
    'inputValidation.warningBackground': mix(view.BackgroundNormal, neutral, 0.2),
    'inputValidation.warningBorder': neutral,
    'inputValidation.infoBackground': mix(view.BackgroundNormal, link, 0.2),
    'inputValidation.infoBorder': link,
    'keybindingLabel.background': a(button.BackgroundNormal, 0.6),
    'keybindingLabel.foreground': button.ForegroundNormal,
    'keybindingLabel.border': mix(button.BackgroundNormal, button.ForegroundNormal, 0.2),
    'keybindingLabel.bottomBorder': mix(button.BackgroundNormal, button.ForegroundNormal, 0.3),

    // Scrollbars & progress
    'scrollbar.shadow': a({ r: 0, g: 0, b: 0, a: 255 }, 0.25),
    'scrollbarSlider.background': a(view.ForegroundNormal, 0.2),
    'scrollbarSlider.hoverBackground': a(view.ForegroundNormal, 0.3),
    'scrollbarSlider.activeBackground': a(view.ForegroundNormal, 0.4),
    'progressBar.background': focus,

    // Notifications
    'notifications.background': win.BackgroundNormal,
    'notifications.foreground': win.ForegroundNormal,
    'notifications.border': winBorder,
    'notificationCenterHeader.background': win.BackgroundAlternate,
    'notificationCenterHeader.foreground': win.ForegroundNormal,
    'notificationLink.foreground': link,
    'notificationsErrorIcon.foreground': negative,
    'notificationsWarningIcon.foreground': neutral,
    'notificationsInfoIcon.foreground': link,
    'banner.background': sel.BackgroundNormal,
    'banner.foreground': sel.ForegroundNormal,

    // Settings editor
    'settings.headerForeground': view.ForegroundNormal,
    'settings.modifiedItemIndicator': focus,
    'settings.focusedRowBackground': a(hover, 0.1),
    'settings.rowHoverBackground': a(hover, 0.08),
    'settings.focusedRowBorder': a(focus, 0.6),

    // Git decorations
    'gitDecoration.addedResourceForeground': positive,
    'gitDecoration.modifiedResourceForeground': view.ForegroundActive,
    'gitDecoration.deletedResourceForeground': negative,
    'gitDecoration.renamedResourceForeground': link,
    'gitDecoration.untrackedResourceForeground': positive,
    'gitDecoration.ignoredResourceForeground': view.ForegroundInactive,
    'gitDecoration.conflictingResourceForeground': neutral,
    'gitDecoration.stageModifiedResourceForeground': view.ForegroundActive,
    'gitDecoration.stageDeletedResourceForeground': negative,
    'gitDecoration.submoduleResourceForeground': view.ForegroundVisited,

    // Terminal
    'terminal.background': view.BackgroundNormal,
    'terminal.foreground': view.ForegroundNormal,
    'terminal.border': winBorder,
    'terminal.selectionBackground': a(sel.BackgroundNormal, 0.45),
    'terminal.findMatchBackground': a(neutral, 0.45),
    'terminal.findMatchHighlightBackground': a(neutral, 0.22),
    'terminalCursor.foreground': focus,
    'terminal.ansiBlack': mix(view.BackgroundNormal, view.ForegroundNormal, 0.1),
    'terminal.ansiRed': negative,
    'terminal.ansiGreen': positive,
    'terminal.ansiYellow': neutral,
    'terminal.ansiBlue': link,
    'terminal.ansiMagenta': view.ForegroundVisited,
    'terminal.ansiCyan': mix(link, positive, 0.5),
    'terminal.ansiWhite': mix(view.BackgroundNormal, view.ForegroundNormal, 0.85),
    'terminal.ansiBrightBlack': mix(view.BackgroundNormal, view.ForegroundNormal, 0.4),
    'terminal.ansiBrightRed': bright(negative),
    'terminal.ansiBrightGreen': bright(positive),
    'terminal.ansiBrightYellow': bright(neutral),
    'terminal.ansiBrightBlue': bright(link),
    'terminal.ansiBrightMagenta': bright(view.ForegroundVisited),
    'terminal.ansiBrightCyan': bright(mix(link, positive, 0.5)),
    'terminal.ansiBrightWhite': view.ForegroundNormal,
  };

  return Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, toHex(c)]));
}

/** Every key the extension writes; used by "restore" to remove exactly our keys. */
export const MANAGED_KEYS: readonly string[] = Object.freeze(
  Object.keys(buildColorCustomizations(readScheme(parseIni('[Colors:Window]\n')))),
);
