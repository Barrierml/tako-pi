import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseWindowMode,
  resolveEffectiveWindow,
  resolveWindowModeForPick,
} from "../lib/tako-window-prefs.ts";

test("windowMode=catalog automatically upgrades when server catalog expands", () => {
  const res = resolveEffectiveWindow({ contextWindow: 131072, windowMode: "catalog" }, 393216);
  assert.deepEqual(res, { contextWindow: 393216, windowMode: "catalog", migrated: true });
});

test("windowMode=custom preserves explicit user shrink below server catalog cap", () => {
  const res = resolveEffectiveWindow({ contextWindow: 128000, windowMode: "custom" }, 393216);
  assert.deepEqual(res, { contextWindow: 128000, windowMode: "custom", migrated: false });
});

test("windowMode=custom clamps safely when server catalog shrinks below saved window", () => {
  const res = resolveEffectiveWindow({ contextWindow: 500000, windowMode: "custom" }, 262144);
  assert.deepEqual(res, { contextWindow: 262144, windowMode: "catalog", migrated: true });
});

test("legacy pref without windowMode auto-upgrades non-preset stale catalog snapshot (131072 -> 393216)", () => {
  const res = resolveEffectiveWindow({ contextWindow: 131072 }, 393216);
  assert.deepEqual(res, { contextWindow: 393216, windowMode: "catalog", migrated: true });
});

test("legacy pref without windowMode preserves manual shrink preset (128000 < 393216)", () => {
  const res = resolveEffectiveWindow({ contextWindow: 128000 }, 393216);
  assert.deepEqual(res, { contextWindow: 128000, windowMode: "custom", migrated: false });
});

test("legacy pref without windowMode at or above cap migrates cleanly to catalog mode", () => {
  assert.deepEqual(resolveEffectiveWindow({ contextWindow: 262144 }, 262144), {
    contextWindow: 262144,
    windowMode: "catalog",
    migrated: true,
  });
  assert.deepEqual(resolveEffectiveWindow({ contextWindow: 500000 }, 262144), {
    contextWindow: 262144,
    windowMode: "catalog",
    migrated: true,
  });
});

test("resolveWindowModeForPick and parseWindowMode classify picks accurately", () => {
  assert.equal(resolveWindowModeForPick(393216, 393216), "catalog");
  assert.equal(resolveWindowModeForPick(256000, 393216), "custom");
  assert.equal(parseWindowMode("catalog"), "catalog");
  assert.equal(parseWindowMode("custom"), "custom");
  assert.equal(parseWindowMode("other"), undefined);
});
