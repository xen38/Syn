# Plan: Port 3 Showcase Themes into the Syn Theme System

## Themes to add (showcase = color reference only; no UI changes)

| # | Theme | Base | Accent colors | Signature look |
|---|-------|------|---------------|----------------|
| 1 | Gasoline Gateway | `#06080D` | cyan `#06B6D4`, magenta `#D946EF`, gold `#F59E0B`, emerald `#10B981` | iridescent liquid gradients |
| 2 | _cmd Port | `#020402` | phosphor `#00FF41` | 0px border-radius, CRT/TUI frames |
| 3 | Cyberdeck | `#09090E` | Samurai Yellow `#FCEE09`, Neon Crimson `#FF003C`, Ice Cyan `#00F0FF` | chamfered corners, hazard stripes |

## How Syn's theme system works (verified in code)

- Themes are `DesktopTheme` JSON files (schema: `https://opencode.ai/desktop-theme.json`).
- A `Theme` has: `name`, `id` (lowercase, digits, hyphens), `light` + `dark` variants; each variant uses `palette` (neutral/ink/primary/success/warning/error/info + optional accent/interactive/diffAdd/diffDelete) or `seeds`.
- Plugins register themes via `ctx.add(Theme, theme)`; the host lists them in **Settings › Appearance › Theme**, alphabetically by `name`, keyed `${plugin}:{id}`. (See `src/syn-code/plugin/src/gui/registries.ts` and `app/src/runtime/plugin/render.tsx` — `theme.registerTheme(...)`.)
- The Settings Theme Select is driven by `useTheme()` (`theme.ids()`, `theme.name()`, `theme.themeId()`, `theme.setTheme()`, `theme.loadThemes()`) in `app/src/settings/general/controllers.ts` → `appearance.tsx`.
- At runtime, `desktop-app.tsx` reads `--background-base` from `getComputedStyle` and calls `api.setBackgroundColor` + `setTitlebar` when a theme applies. `main/windows/defaults.ts` resolves the default theme's `background-base` from `oc-2.json` for early window paint.

## Blocker (must be resolved before themes appear in Settings)

The theme infrastructure is **external and not present in this checkout**:
- `@syn/ui/theme/*` (resolve, types, context) — not in `node_modules`
- `ui/src/theme/themes/oc-2.json` — referenced by `defaults.ts` via `../../../../ui/src/theme/themes/oc-2.json`; the `ui/` directory does not exist
- `@opencode/ui/styles/tokens` — imported in `index.css`; external

So `tsc --noEmit` / the app cannot currently resolve the theme module or the default theme. Themes can be authored as JSON and CSS, but they will not show in Settings › Appearance › Theme until the `@syn/ui/theme` package (and `oc-2.json`) is restored / linked and a theme registers them via `ctx.add(Theme, theme)`.

## Porting plan (steps)

1. **Author the 3 DesktopTheme JSON files** — done. Created:
   - `src/syn-code/src/main/windows/gasoline.theme.json`
   - `src/syn-code/src/main/windows/cmdport.theme.json`
   - `src/syn-code/src/main/windows/cyberdeck.theme.json`
   Each uses `palette` (not seeds), with `dark` derived from showcase base/accent colors and a matching `light` variant. `id`s: `gasoline`, `cmdport`, `cyberdeck`.

2. **Add CSS variable blocks per theme** — done. Created `src/syn-code/app/src/themes.css` with `[data-theme="gasoline"|"cmdport"|"cyberdeck"]` blocks defining `--background-base`, `--v2-background-bg-base`, and `--theme-accent`/`--theme-text` per theme. Wired via `@import "./themes.css";` in `src/syn-code/app/src/index.css`.

3. **Register themes** (unblocked by step 1's blocker): contribute each theme through a plugin's `ctx.add(Theme, theme)` (id keyed `${plugin}:gasoline`, etc.), or add them to the built-in themes list that `defaults.ts`/`oc-2.json` feeds. Once registered, they appear in Settings › Appearance › Theme automatically (the Select renders `theme.ids()`).

4. **Runtime color application**: the theme system must toggle `data-theme=<id>` on the document root so `themes.css` vars apply, and `desktop-app.tsx` already reads `--background-base` → `setBackgroundColor`/`setTitlebar`. No UI component changes needed.

5. **i18n**: theme `name` is a literal string per the `Theme` schema, so no `en.ts` keys are strictly required. Add `theme.*` keys only if you want translatable theme names.

6. **Validate**: run `tsc --noEmit` (root `package.json` `tsc` script) after the external `@syn/ui/theme` package is restored; confirm the 3 themes load and the Select lists them.

## Files changed / created
- Created: `src/syn-code/src/main/windows/gasoline.theme.json`
- Created: `src/syn-code/src/main/windows/cmdport.theme.json`
- Created: `src/syn-code/src/main/windows/cyberdeck.theme.json`
- Created: `src/syn-code/app/src/themes.css`
- Edited: `src/syn-code/app/src/index.css` (added `@import "./themes.css";`)

## Immediate next step to unblock
Restore/link the `@syn/ui/theme` package and `ui/src/theme/themes/oc-2.json`, then register the 3 themes via `ctx.add(Theme, theme)` so they appear in Settings › Appearance › Theme.
