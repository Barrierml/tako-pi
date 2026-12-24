/**
 * Context-window preference resolution for tako-model-picker.
 *
 * Distinguishes "follow server catalog cap" (`windowMode: "catalog"`) from an
 * explicit user shrink (`windowMode: "custom"`), and auto-migrates legacy prefs
 * whose saved `contextWindow` was a stale catalog snapshot (e.g. 131072) rather
 * than one of the manual shrink presets.
 */

export const WINDOW_PRESETS = [128_000, 256_000, 500_000, 1_000_000] as const;
const WINDOW_PRESET_SET = new Set<number>(WINDOW_PRESETS);

export type WindowMode = "catalog" | "custom";

export interface SavedWindowPref {
  contextWindow: number;
  windowMode?: WindowMode;
}

export interface ResolvedWindow {
  contextWindow: number;
  windowMode: WindowMode;
  migrated: boolean;
}

export function parseWindowMode(value: unknown): WindowMode | undefined {
  if (value === "catalog" || value === "custom") return value;
  return undefined;
}

export function normalizeCatalogCap(catalogCap: number | null | undefined): number {
  return typeof catalogCap === "number" && Number.isFinite(catalogCap) && catalogCap > 0
    ? Math.round(catalogCap)
    : 128_000;
}

export function resolveEffectiveWindow(saved: SavedWindowPref, catalogCap: number): ResolvedWindow {
  const cap = normalizeCatalogCap(catalogCap);
  const rawSaved = Number.isFinite(saved.contextWindow) && saved.contextWindow > 0
    ? Math.round(saved.contextWindow)
    : cap;

  if (saved.windowMode === "catalog") {
    return { contextWindow: cap, windowMode: "catalog", migrated: rawSaved !== cap };
  }

  if (saved.windowMode === "custom") {
    if (rawSaved >= cap) {
      return { contextWindow: cap, windowMode: "catalog", migrated: rawSaved !== cap };
    }
    return { contextWindow: rawSaved, windowMode: "custom", migrated: false };
  }

  // Legacy prefs without `windowMode`:
  // - If saved >= cap, clamp to current cap and follow catalog going forward.
  // - If saved < cap and NOT one of the manual shrink presets (e.g. 131072 from an
  //   older catalog snapshot), auto-upgrade to the new catalog cap so server-side
  //   context expansions immediately reach existing users.
  // - If saved < cap and IS a manual shrink preset (e.g. 128000), preserve the user's shrink.
  if (rawSaved >= cap) {
    return { contextWindow: cap, windowMode: "catalog", migrated: true };
  }
  if (!WINDOW_PRESET_SET.has(rawSaved)) {
    return { contextWindow: cap, windowMode: "catalog", migrated: true };
  }
  return { contextWindow: rawSaved, windowMode: "custom", migrated: false };
}

export function resolveWindowModeForPick(pickedWindow: number, catalogCap: number): WindowMode {
  const cap = normalizeCatalogCap(catalogCap);
  return pickedWindow >= cap ? "catalog" : "custom";
}
