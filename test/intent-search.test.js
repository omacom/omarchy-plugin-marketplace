import assert from "node:assert/strict";
import test from "node:test";
import {
  buildIntentIndex,
  isNaturalLanguageQuery,
  parseIntentQuery,
  rankPluginsByIntent,
} from "../site/assets/js/intent-search.js";
import { pluginShareIntentUrl } from "../site/assets/js/shared.js";

const samplePlugins = [
  {
    id: "example.app-dock",
    name: "App Dock",
    description: "True minimize/restore for Hyprland windows: one icon per window in the bar, click to minimize or restore.",
    category: "Desktop",
    kind: "Bar widget",
    tags: ["bar", "hyprland", "dock"],
    stars: 4,
    previewImage: "assets/img/plugins/app-dock.webp",
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.github-repos",
    name: "GitHub Repos",
    description: "Browse GitHub repositories, open pull requests, running workflows, and jump straight into your coding agents.",
    category: "Developer Tools",
    kind: "Bar widget",
    tags: ["bar", "ai", "github"],
    stars: 8,
    previewImage: "assets/img/plugins/github-repos.webp",
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.oma-icon",
    name: "OmaIcon",
    description: "Switch icon packs from the bar so apps, dock, and launcher follow a cyberpunk or hacker theme.",
    category: "Appearance",
    kind: "Bar widget",
    tags: ["bar", "theme"],
    stars: 5,
    previewImage: "assets/img/plugins/oma-icon.webp",
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.batteries",
    name: "Batteries",
    description: "Every battery pack on the bar for laptops that carry more than one battery.",
    category: "Hardware",
    kind: "Bar widget",
    tags: ["bar", "power-management"],
    stars: 2,
    omarchyCompat: { status: "needs-fixes" },
  },
  {
    id: "example.glassy-bar",
    name: "Glassy Bar",
    description: "Translucent frosted glass Omarchy bar with blur and subtle rim light.",
    category: "Appearance",
    kind: "Bar",
    tags: ["bar", "quickshell"],
    stars: 6,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.let-it-snow",
    name: "Let It Snow",
    description: "Falling snow particles drifting over non-fullscreen Hyprland windows.",
    category: "Appearance",
    kind: "Overlay",
    tags: ["hyprland"],
    stars: 3,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.logitech-manager",
    name: "Logitech Device Manager",
    description: "Manage compatible Logitech mice, keyboards, and headsets directly from the Omarchy bar.",
    category: "Hardware",
    kind: "Bar widget",
    tags: ["bar", "system"],
    stars: 7,
    omarchyCompat: { status: "needs-fixes" },
  },
  {
    id: "example.floating-workspace",
    name: "Floating Window Mode",
    description: "Instantly toggle a clean floating workspace per monitor from the Omarchy bar.",
    category: "Desktop",
    kind: "Bar widget",
    tags: ["bar", "workspaces"],
    stars: 5,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.float-new-windows",
    name: "Float New Windows",
    description: "Bar toggle: float every newly opened window instead of tiling it.",
    category: "Widgets",
    kind: "Bar widget",
    tags: ["bar", "hyprland"],
    stars: 2,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.theme-forge",
    name: "Theme Forge",
    description: "Design an Omarchy theme in a real tiled window as you go, with one click to restore your old theme.",
    category: "Appearance",
    kind: "Panel",
    tags: ["bar", "theme"],
    stars: 12,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.sandbox-allow",
    name: "Sandbox Enclave",
    description: "MicroVM sandbox that allows agents to access chosen folders and answer network requests with one click.",
    category: "Developer Tools",
    kind: "Bar widget",
    tags: ["bar", "ai"],
    stars: 15,
    omarchyCompat: { status: "ready" },
  },
  {
    id: "example.lock-explorer",
    name: "Lock Screen Explorer",
    description: "Preview and switch custom lock screen and SDDM login greeter designs.",
    category: "Appearance",
    kind: "Panel",
    tags: ["security"],
    stars: 9,
    omarchyCompat: { status: "ready" },
  },
];

const index = buildIntentIndex(samplePlugins);

test("intent search matches natural-language window minimize questions", () => {
  const results = rankPluginsByIntent(
    "any plugins that properly minimize pages under my app bar?",
    index,
  );
  assert.equal(results[0]?.plugin.id, "example.app-dock");
  assert.ok(results[0].matched.includes("minimize"));
});

test("intent search matches GitHub repos, branches, actions, and agents despite typos", () => {
  const results = rankPluginsByIntent(
    "Anyone knows a good plugin for overview on github repos/brances/actions and what im working on with agents",
    index,
  );
  assert.equal(results[0]?.plugin.id, "example.github-repos");
});

test("intent search prioritizes icon packs and appearance over battery packs on laptop look questions", () => {
  const results = rankPluginsByIntent(
    "ooking for an icon pack or something to make my laptop look more futuristic or hacker like?",
    index,
  );
  assert.equal(results[0]?.plugin.id, "example.oma-icon");
});

test("intent search matches glassy bars, snow particles, floating workspaces, lockscreens, and Logitech mice", () => {
  assert.equal(
    rankPluginsByIntent("how to get the glassy menu bar?", index)[0]?.plugin.id,
    "example.glassy-bar",
  );
  assert.equal(
    rankPluginsByIntent("falling snow particles on top of non-fullscreen windows", index)[0]?.plugin.id,
    "example.let-it-snow",
  );
  assert.equal(
    rankPluginsByIntent("configure individual workspace floating windows", index)[0]?.plugin.id,
    "example.floating-workspace",
  );
  assert.equal(
    rankPluginsByIntent("change the lockscreen after turning the device on", index)[0]?.plugin.id,
    "example.lock-explorer",
  );
  assert.equal(
    rankPluginsByIntent("Logitech G mouse keyboard and headset controls", index)[0]?.plugin.id,
    "example.logitech-manager",
  );
});

test("intent search matches one-click floating questions over unrelated allows/go/tiled descriptions", () => {
  const results = rankPluginsByIntent(
    "Hey, there is a plugin that allows me to go floating with just one click?",
    index,
  );
  const topIds = results.slice(0, 2).map((item) => item.plugin.id);
  assert.ok(topIds.includes("example.floating-workspace"), `expected floating-workspace in top 2, got ${topIds}`);
  assert.ok(topIds.includes("example.float-new-windows"), `expected float-new-windows in top 2, got ${topIds}`);
  assert.equal(results[0]?.plugin.id === "example.theme-forge", false);
  assert.equal(results[0]?.plugin.id === "example.sandbox-allow", false);
  const groups = parseIntentQuery(
    "Hey, there is a plugin that allows me to go floating with just one click?",
    index,
  ).map((group) => group.root);
  assert.deepEqual(groups, ["float", "click"]);
});

test("intent search respects compatOnly and ignores stopword-only input", () => {
  const compatResults = rankPluginsByIntent(
    "Logitech G mouse keyboard and headset",
    index,
    { compatOnly: true },
  );
  assert.equal(compatResults.some((item) => item.plugin.id === "example.logitech-manager"), false);
  const categoryFiltered = rankPluginsByIntent(
    "glassy menu bar",
    index,
    { filter: (plugin) => plugin.category === "Desktop" },
  );
  assert.equal(categoryFiltered.some((item) => item.plugin.id === "example.glassy-bar"), false);
  assert.deepEqual(parseIntentQuery("hello anyone knows a good plugin?", index), []);
  assert.deepEqual(rankPluginsByIntent("hello anyone knows a good plugin?", index), []);
});

test("isNaturalLanguageQuery distinguishes conversational questions from short keywords", () => {
  assert.equal(isNaturalLanguageQuery("spotify"), false);
  assert.equal(isNaturalLanguageQuery("github repos"), false);
  assert.equal(isNaturalLanguageQuery("minimize windows?"), true);
  assert.equal(isNaturalLanguageQuery("minimize windows under app bar"), true);
});

test("intent search scores manifest aliases below exact plugin names and ahead of description-only mentions", () => {
  const aliasIndex = buildIntentIndex([
    {
      id: "example.desktop-polish",
      name: "Desktop Polish",
      description: "Tweaks the stock workspace indicators across timezones.",
      category: "Appearance",
      kind: "Bar widget",
      tags: ["bar", "theme"],
      stars: 5,
      previewImage: "assets/img/plugins/polish.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "omarchy.elsewhen",
      name: "Elsewhen",
      aliases: ["worldclock", "world clock", "timezones"],
      description: "A world clock for the Omarchy shell.",
      category: "Widgets",
      kind: "Bar widget",
      tags: ["bar", "time"],
      stars: 5,
      previewImage: "assets/img/plugins/elsewhen.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "example.timezones",
      name: "Timezones",
      description: "Shows city offsets.",
      category: "Widgets",
      kind: "Bar widget",
      tags: ["bar", "time"],
      stars: 5,
      previewImage: "assets/img/plugins/timezones.webp",
      omarchyCompat: { status: "ready" },
    },
  ]);
  const results = rankPluginsByIntent("widget for checking timezones", aliasIndex);
  assert.deepEqual(results.slice(0, 3).map((entry) => entry.plugin.id), [
    "example.timezones",
    "omarchy.elsewhen",
    "example.desktop-polish",
  ]);

  const phraseIndex = buildIntentIndex([
    {
      id: "example.desc-only",
      name: "Quota Bar",
      description: "Displays model usage across sessions.",
      category: "AI",
      kind: "Bar widget",
      tags: ["bar"],
      stars: 5,
      previewImage: "assets/img/plugins/quota.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "omarchy.agents",
      name: "Agents",
      aliases: ["model-usage"],
      description: "Balances and rate limits.",
      category: "AI",
      kind: "Bar widget",
      tags: ["bar"],
      stars: 5,
      previewImage: "assets/img/plugins/agents.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "example.exact-phrase",
      name: "Model and Usage",
      description: "Balances and rate limits.",
      category: "AI",
      kind: "Bar widget",
      tags: ["bar"],
      stars: 5,
      previewImage: "assets/img/plugins/model-usage.webp",
      omarchyCompat: { status: "ready" },
    },
  ]);
  const phraseResults = rankPluginsByIntent("plugin for model usage", phraseIndex);
  assert.deepEqual(phraseResults.slice(0, 3).map((entry) => entry.plugin.id), [
    "example.exact-phrase",
    "omarchy.agents",
    "example.desc-only",
  ]);

  const crossCategoryIndex = buildIntentIndex([
    {
      id: "example.omaicon",
      name: "OmaIcon",
      aliases: ["icon pack"],
      description: "Custom shell icon themes.",
      category: "Appearance",
      kind: "Bar widget",
      tags: ["appearance", "theme"],
      stars: 500,
      previewImage: "assets/img/plugins/omaicon.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "example.icon-pack",
      name: "Icon Pack",
      description: "Shows icons in a widget.",
      category: "Widgets",
      kind: "Bar widget",
      tags: ["widgets"],
      stars: 2,
    },
    {
      id: "example.chrono",
      name: "Chrono",
      aliases: ["visual clock"],
      description: "Animated desktop timepiece.",
      category: "Desktop",
      kind: "Overlay",
      tags: ["clock"],
      stars: 200,
      previewImage: "assets/img/plugins/chrono.webp",
      omarchyCompat: { status: "ready" },
    },
    {
      id: "example.visual-clock",
      name: "Visual Clock",
      description: "Minimal clock.",
      category: "Widgets",
      kind: "Bar widget",
      tags: ["clock"],
      stars: 1,
    },
  ]);
  assert.equal(rankPluginsByIntent("icon pack", crossCategoryIndex)[0].plugin.id, "example.icon-pack");
  assert.equal(rankPluginsByIntent("visual clock", crossCategoryIndex)[0].plugin.id, "example.visual-clock");
});

test("pluginShareIntentUrl builds a safe X post intent without GitHub @ mentions", () => {
  const intent = new URL(pluginShareIntentUrl({
    id: "example.glassy-bar",
    name: "Glassy Bar",
    author: "@alice",
    description: "Translucent frosted glass Omarchy bar with blur and subtle rim light.",
  }));
  assert.equal(intent.origin, "https://x.com");
  assert.equal(intent.pathname, "/intent/post");
  assert.equal(intent.searchParams.get("url"), "https://plugins.omarchy.org/plugin.html?id=example.glassy-bar");
  const text = intent.searchParams.get("text") || "";
  assert.match(text, /^Glassy Bar by alice — Translucent frosted glass/);
  assert.doesNotMatch(text, /@alice/);
  assert.match(text, /#Omarchy$/);
});
