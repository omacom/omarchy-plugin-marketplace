import {
  accentColor,
  ageLabel,
  appendCatalogViewState,
  catalogAuthorCount,
  catalogViewControls,
  comparePluginEngagement,
  compareRecentlyUpdated,
  comparePluginInstallRate,
  compatCheckerUrl,
  copyText,
  displayTaxonomyTag,
  engagementRanks,
  engagementSummary,
  escapeHtml,
  formatDate,
  formatEngagementCount,
  formatStars,
  hidePendingEngagement,
  isRecentlyAdded,
  isRecentlyUpdated,
  listingAgeLabel,
  listingTime,
  loadCatalog,
  matchesOmarchyCompat,
  matchesVerificationStatus,
  paginationState,
  pluginHeartButton,
  pluginOmarchyCompatState,
  pluginShareIntentUrl,
  pluginVersionLabel,
  pluginVerificationState,
  readCatalogView,
  readCatalogViewState,
  selectHiddenGems,
  medianInstallRate,
  recentListings,
  recentUpdates,
  setupControlTooltips,
  setupCopyButtons,
  setupThemeToggle,
  showToast,
  splitViewPageSize,
  updatedListings,
  versionUpdateTime,
  storeCatalogView,
  updateEngagementSummary,
  updatePluginHeart,
  xMarkIcon
} from "./shared.js?v=20261222-01";
import {
  engagementApiBaseUrl,
  hasPluginHeart,
  loadEngagementStats,
  recordPluginCopy,
  recordPluginHeart,
} from "./engagement.js?v=20261222-01";
import {
  appendSearchState,
  committedTermsFromDraft,
  completionMatchMetrics,
  completionTarget,
  createSearchTerm,
  currentSearchToken,
  foldSearchTerm,
  fuzzyScore,
  handleSearchEscape,
  hasFulltextSearchDraft,
  inlineSearchCompletionSuffix,
  localPluginId,
  matchesDirectSearch,
  matchesSearchSelection,
  maximumSearchTerms,
  pluginKindKey,
  normalizeSearchTerm,
  parseSearchDraft,
  pluginSearchContext,
  readSearchState,
  removeSearchTermTypeFromDraft,
  repositoryPublisher,
  searchKeyAction,
  searchPhraseKey,
  searchRelevanceTier,
  searchRelevanceTierCount,
  searchTermDisplayValue,
  searchTermInputValue,
  searchTermKey,
  selectSearchCompletions,
} from "./search.js?v=20261222-01";
import {
  catalogCategoryTotals,
  matchesBarTaxonomy,
  matchesKidsTaxonomy,
  matchesVpnTaxonomy,
} from "./taxonomy.js?v=20261222-01";
import {
  buildIntentIndex,
  isNaturalLanguageQuery,
  rankPluginsByIntent,
} from "./intent-search.js?v=20261222-01";

const pluginsPerPage = 100;
const loadingSkeletonCount = 9;
const showAllBatchSize = 100;
const splitViewRows = 3;
const hiddenCardTags = new Set([
  "bar",
  "bar-widget",
  "hyprland",
  "menu",
  "overlay",
  "panel",
  "quickshell",
  "service",
]);
const cardCategoryNames = new Map([
  ["Bar widgets", "Bars"],
  ["Bars", "Bars"],
  ["Developer Tools", "Dev"],
  ["Productivity", "Product"],
]);
const categoryTooltipDescriptions = new Map([
  ["Appearance", "Category: Appearance — themes, wallpapers, and visual styling"],
  ["Bar widgets", "Category: Bar widgets — status bar widgets and indicators"],
  ["Bars", "Category: Bars — status bar layouts and widgets"],
  ["Desktop", "Category: Desktop — windows, docks, and desktop environment"],
  ["Developer Tools", "Category: Developer Tools — Git, editors, and coding utilities"],
  ["Hardware", "Category: Hardware — peripherals, displays, audio, and sensors"],
  ["Kids", "Category: Kids — child-friendly plugins"],
  ["Menus", "Category: Menus — launcher and action menus"],
  ["Other", "Category: Other — utilities and miscellaneous plugins"],
  ["Overlays", "Category: Overlays — screen overlays and HUDs"],
  ["Panels", "Category: Panels — slide-out and popup panels"],
  ["Productivity", "Category: Productivity — tasks, notes, timers, and workflows"],
  ["Services", "Category: Services — background shell services"],
  ["System", "Category: System — monitoring, network, power, and OS controls"],
  ["Widgets", "Category: Widgets — bar widgets and quick status indicators"],
]);
const tagTooltipDescriptions = new Map([
  ["ai", "Tag: AI — coding agents, LLMs, and AI assistants"],
  ["bar", "Tag: Bar — status bar layouts and widgets"],
  ["bar-widget", "Tag: Bar widget — lives directly in the Omarchy bar"],
  ["education", "Tag: Education — learning and study tools"],
  ["finance", "Tag: Finance — markets, crypto, and spending trackers"],
  ["games", "Tag: Games — mini-games and gaming overlays"],
  ["hyprland", "Tag: Hyprland — Hyprland window manager integration"],
  ["kids", "Tag: Kids — child-friendly plugins"],
  ["launcher", "Tag: Launcher — app launchers, switchers, and quick menus"],
  ["media", "Tag: Media — music, video, audio, and playback controls"],
  ["menu", "Tag: Menu — quick launcher or action menu"],
  ["overlay", "Tag: Overlay — on-screen overlay or HUD"],
  ["panel", "Tag: Panel — popup or slide-out panel"],
  ["power-management", "Tag: Power management — battery, charging, and power profiles"],
  ["quickshell", "Tag: Quickshell — built on Quickshell QML"],
  ["security", "Tag: Security — vaults, locks, privacy, and auth tools"],
  ["service", "Tag: Service — background shell service"],
  ["system", "Tag: System — OS controls and system monitoring"],
  ["vpn", "Tag: VPN — VPN status, tunnels, and switching"],
  ["workspaces", "Tag: Workspaces — Hyprland workspace and window layouts"],
]);
function taxonomyKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/s$/, "");
}

function cardTaxonomyLabels(plugin) {
  const category = String(plugin.category || "").trim();
  const categoryKey = taxonomyKey(category);
  const specific = [];

  for (const tag of plugin.tags || []) {
    if (hiddenCardTags.has(tag)) continue;
    const label = displayTaxonomyTag(tag);
    const labelKey = taxonomyKey(label);
    if (labelKey === categoryKey || specific.some((value) => taxonomyKey(value) === labelKey)) continue;
    specific.push(label);
  }

  const displayCategory = category === "Widgets"
    ? ""
    : cardCategoryNames.get(category) || category;
  const labels = [displayCategory, ...specific].filter(Boolean).slice(0, 2);
  return labels.length ? labels : [category || "System"];
}

function taxonomyTagTooltip(tag) {
  const normalized = String(tag || "").trim().toLowerCase();
  return tagTooltipDescriptions.get(normalized) || `Tag: ${displayTaxonomyTag(tag)}`;
}

function cardTaxonomyTooltip(label, plugin) {
  const category = String(plugin?.category || "").trim();
  const displayCategory = category === "Widgets" ? "" : cardCategoryNames.get(category) || category;
  if (label === displayCategory || label === category) {
    return categoryTooltipDescriptions.get(category) || `Category: ${category || label}`;
  }
  const matchedTag = (plugin?.tags || []).find((tag) => (
    !hiddenCardTags.has(tag) && displayTaxonomyTag(tag) === label
  ));
  if (matchedTag) return taxonomyTagTooltip(matchedTag);
  return categoryTooltipDescriptions.get(label) || `Tag: ${label}`;
}

const engagementSorts = new Set(["views", "copies", "hearts", "rank", "installRate"]);
const verificationFilters = new Set(["verified", "unverified"]);
const taxonomyFilterTags = ["ai", "education", "finance", "games", "security"];
const taxonomyCatalogFilters = [
  ["VPN", matchesVpnTaxonomy],
  ["Bar", matchesBarTaxonomy],
];
const taxonomyCatalogFilterNames = new Set(taxonomyCatalogFilters.map(([value]) => value));
const sortOptions = {
  community: [
    ["added", "Recently added"],
    ["updated", "Recently updated"],
    ["stars", "Most starred"],
    ["views", "Most viewed"],
    ["copies", "Most copied"],
    ["hearts", "Most hearts"],
    ["rank", "Top ranked"],
    ["installRate", "Install rate"],
    ["name", "A–Z"],
    ["verified", "Verified"],
    ["unverified", "Unverified"]
  ],
  builtin: [
    ["name", "A–Z"],
    ["kind", "Plugin type"],
    ["views", "Most viewed"],
    ["copies", "Most copied"],
    ["hearts", "Most hearts"],
    ["installRate", "Install rate"]
  ]
};

const discoverTopics = [
  {
    id: "top",
    label: "Top Picks",
    mode: "top",
    tooltip: "All matching community plugins — previews first, ranked by stars, hearts, install copies & views (use Sort to reorder)",
    matches: () => true,
  },
  {
    id: "gems",
    label: "Hidden Gems",
    mode: "gems",
    tooltip: "Curated subset (up to 60): verified plugins with a screenshot, high install rate (Wilson score), and fewer views (below 75th percentile)",
    matches: () => true,
  },
  {
    id: "fresh",
    label: "Fresh",
    mode: "fresh",
    tooltip: "All matching community plugins ordered newest first (previews first on Default sort)",
    matches: () => true,
  },
  { id: "bar", label: "Bar Widgets", tooltip: "All bar widget plugins", matches: (p) => p.category === "Widgets" || p.kind === "Bar widget" },
  { id: "launchers", label: "Launchers", tooltip: "App launchers, window switchers, overlays, and popup panels", matches: (p) => (p.tags || []).includes("launcher") || p.kind === "Panel" || p.kind === "Overlay" },
  { id: "media", label: "Media", tooltip: "Music, audio, video, and media player plugins", matches: (p) => (p.tags || []).includes("media") },
  { id: "themes", label: "Themes", tooltip: "Themes, wallpapers, and visual appearance plugins", matches: (p) => p.category === "Appearance" },
  { id: "ai", label: "AI & Dev", tooltip: "AI coding agents, LLM tools, and developer utilities", matches: (p) => (p.tags || []).includes("ai") || p.category === "Developer Tools" },
  { id: "system", label: "System", tooltip: "System monitoring, hardware, and OS control plugins", matches: (p) => p.category === "System" || p.category === "Hardware" },
  { id: "games", label: "Games", tooltip: "Mini-games and gaming overlays", matches: (p) => (p.tags || []).includes("games") },
];

const discoverSortOptions = [
  ["default", "Sort: Default"],
  ["stars", "Most starred"],
  ["copies", "Most copied"],
  ["hearts", "Most hearts"],
  ["views", "Most viewed"],
  ["rank", "Top ranked"],
  ["newest", "Newest"],
];

const discoverTopicExamples = {
  top: [
    ["One-click floating", "toggle floating windows with one click"],
    ["Minimize windows", "properly minimize windows or add a dock under my app bar"],
    ["GitHub repos & agents", "overview of github repos, branches, actions and what I am working on with agents"],
    ["Glassy menu bar", "glassy transparent frosted menu bar"],
  ],
  gems: [
    ["Glassy menu bar", "glassy transparent frosted menu bar"],
    ["Floating workspaces", "configure individual workspace floating windows"],
    ["Icon pack & hacker look", "icon pack to make my desktop look futuristic or hacker like"],
    ["Logitech devices", "Logitech G mouse keyboard headset battery and controls"],
  ],
  fresh: [
    ["Falling snow", "falling snow particles on top of windows"],
    ["AI agents dashboard", "track Claude Code, Codex and AI agents"],
    ["Lock screen themes", "custom lock screen and boot login greeter"],
    ["Clipboard manager", "clipboard history manager and paste menu"],
  ],
  bar: [
    ["Weather & forecast", "weather forecast widget in bar"],
    ["Pomodoro timer", "pomodoro timer and focus tracker"],
    ["Glassy menu bar", "glassy transparent frosted menu bar"],
    ["Battery & power", "battery power indicator for laptop and wireless devices"],
  ],
  launchers: [
    ["One-click floating", "toggle floating windows with one click"],
    ["Minimize & dock", "properly minimize windows or add a dock under my app bar"],
    ["Window switcher", "visual window switcher and alt-tab"],
    ["App launcher", "fullscreen app launcher with fuzzy search"],
  ],
  media: [
    ["Spotify in bar", "spotify music player controls in bar"],
    ["Volume & mixer", "pipewire audio volume mixer and mic toggle"],
    ["Bluetooth audio", "bluetooth headphones battery and device switcher"],
    ["Audio visualizer", "audio spectrum equalizer visualizer"],
  ],
  themes: [
    ["Icon pack & hacker look", "icon pack to make my desktop look futuristic or hacker like"],
    ["Glassy menu bar", "glassy transparent frosted menu bar"],
    ["Matrix rain", "matrix digital rain live wallpaper"],
    ["Blur & rounding", "window blur transparency and corner rounding"],
  ],
  ai: [
    ["GitHub repos & agents", "overview of github repos, branches, actions and what I am working on with agents"],
    ["AI usage & quota", "track Claude Code and Codex AI usage limits"],
    ["Local Ollama chat", "local Ollama AI assistant and chat"],
    ["Docker & dev panel", "docker containers ports and dev dashboard"],
  ],
  system: [
    ["CPU & GPU monitor", "CPU GPU RAM temperature system monitor"],
    ["Logitech mouse & headset", "Logitech G mouse keyboard headset controls"],
    ["VPN toggle", "wireguard tailscale VPN toggle in bar"],
    ["Lock screen & login", "lock screen greeter and fingerprint unlock"],
  ],
  games: [
    ["Falling snow", "falling snow particles on top of windows"],
    ["Retro games", "retro arcade game in bar"],
    ["Chess & puzzles", "chess or puzzle mini game"],
    ["Gaming overlay", "steam gaming FPS overlay"],
  ],
};

const discoverRefinementIgnore = new Set([
  "bar", "quickshell", "hyprland", "omarchy", "plugin", "plugins", "widget", "widgets",
  "panel", "overlay", "desktop", "system", "other", "with", "your", "from", "into", "that",
  "this", "using", "shows", "clean", "simple", "quick", "built", "custom", "native", "live",
]);

function buildDiscoverRefinements(query, pool) {
  const existing = new Set(
    String(query || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\s+/).filter(Boolean),
  );
  const counts = new Map();
  for (const plugin of pool.slice(0, 18)) {
    for (const rawTag of plugin.tags || []) {
      const clean = String(rawTag).toLowerCase().trim();
      if (!clean || clean.length < 2 || existing.has(clean) || discoverRefinementIgnore.has(clean)) continue;
      counts.set(clean, (counts.get(clean) || 0) + 3);
    }
    const words = String(plugin.description || "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !existing.has(w) && !discoverRefinementIgnore.has(w) && !/^\d+$/.test(w));
    const seenInDoc = new Set();
    for (const w of words) {
      if (seenInDoc.has(w)) continue;
      seenInDoc.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .filter(([, score]) => score >= 3)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 4)
    .map(([term]) => term);
}

const savedPluginsStorageKey = "omarchy-saved-plugins";
function loadSavedPlugins() {
  try {
    const raw = JSON.parse(localStorage.getItem(savedPluginsStorageKey) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((v) => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}
function persistSavedPlugins(savedSet) {
  try {
    localStorage.setItem(savedPluginsStorageKey, JSON.stringify([...savedSet]));
  } catch {}
}

const state = {
  plugins: [],
  terms: [],
  query: "",
  source: "community",
  compat: "all",
  category: "all",
  sort: "added",
  page: 1,
  showAll: false,
  view: "cards",
  selected: "",
  discoverTopic: "top",
  discoverQuery: "",
  discoverSort: "default",
  discoverCompatOnly: false,
  discoverSavedOnly: false,
  discoverSeed: 0,
  discoverIndex: 0,
  savedPlugins: loadSavedPlugins(),
  engagement: {},
  engagementAuthoritative: {},
  engagementEnabled: false,
  engagementLoaded: false
};

const grid = document.querySelector("#plugin-grid");
const heroBrowseLabel = document.querySelector("#hero-browse-label");
const heroAuthorStat = document.querySelector("#hero-author-stat");
const catalogTitle = document.querySelector("#catalog-title");
const count = document.querySelector("#plugin-count");
const countLabel = document.querySelector("#plugin-count-label");
const pluginAuthors = document.querySelector("#plugin-authors");
const pluginAuthorCount = document.querySelector("#plugin-author-count");
const empty = document.querySelector("#empty-state");
const sourcesRoot = document.querySelector("#source-filters");
const compatFilterButton = document.querySelector("#compat-filter");
const categoriesRoot = document.querySelector("#category-filters");
const search = document.querySelector("#search-input");
const searchTerms = document.querySelector("#search-terms");
const searchClear = document.querySelector("#search-clear");
const searchShortcut = document.querySelector("#search-shortcut");
const searchFishPreview = document.querySelector("#search-fish-preview");
const searchSuggestions = document.querySelector("#search-suggestions");
const searchSuggestionStatus = document.querySelector("#search-suggestion-status");
const sort = document.querySelector("#sort-select");
const pagination = document.querySelector("#catalog-pagination");
const previousPage = document.querySelector("#page-previous");
const nextPage = document.querySelector("#page-next");
const previousPageLabel = document.querySelector("#page-previous-label");
const nextPageLabel = document.querySelector("#page-next-label");
const pageInput = document.querySelector("#page-input");
const pageTotal = document.querySelector("#page-total");
const viewToggle = document.querySelector("#catalog-view-toggle");
const viewButton = document.querySelector("#catalog-view-button");
const viewLabel = document.querySelector("#catalog-view-label");
const viewDock = document.querySelector("#catalog-view-dock");
const viewDockButton = document.querySelector("#catalog-view-dock-button");
const viewDockAction = document.querySelector("#catalog-view-dock-action");
const viewDockFill = document.querySelector("#catalog-view-dock-fill");
const viewDockPrev = document.querySelector("#catalog-view-dock-prev");
const viewDockNext = document.querySelector("#catalog-view-dock-next");
const viewDockSearch = document.querySelector("#catalog-view-dock-search");
const viewDockTop = document.querySelector("#catalog-view-dock-top");
const loadSentinel = document.querySelector("#catalog-load-sentinel");
const viewMode = document.querySelector("#catalog-view-mode");
const splitRoot = document.querySelector("#catalog-split");
const splitGrid = document.querySelector("#split-grid");
const splitPanelCount = document.querySelector("#split-panel-count");
const splitCard = document.querySelector("#split-card");
const splitStatsBody = document.querySelector("#split-stats-body");
const splitStatsTotal = document.querySelector("#split-stats-total");
const splitFilters = document.querySelector("#split-filters");
const splitTopRank = document.querySelector("#split-top-rank");
const splitClearFilters = document.querySelector("#split-clear-filters");
const splitPagePrevious = document.querySelector("#split-page-previous");
const splitPageNext = document.querySelector("#split-page-next");
const splitPageInput = document.querySelector("#split-page-input");
const splitPageTotal = document.querySelector("#split-page-total");
const discoverRoot = document.querySelector("#catalog-discover");
const discoverAskInput = document.querySelector("#discover-ask-input");
const discoverAskClear = document.querySelector("#discover-ask-clear");
const discoverAskExamples = document.querySelector("#discover-ask-examples");
const discoverTopicsRoot = document.querySelector("#discover-topics");
const discoverSortSelect = document.querySelector("#discover-sort");
const discoverCompatBtn = document.querySelector("#discover-compat");
const discoverSavedTab = document.querySelector("#discover-saved-tab");
const discoverSavedCount = document.querySelector("#discover-saved-count");
const discoverSavedClear = document.querySelector("#discover-saved-clear");
const discoverPoolNote = document.querySelector("#discover-pool-note");
const discoverCounter = document.querySelector("#discover-counter");
const discoverStage = document.querySelector("#discover-stage");
const discoverPrev = document.querySelector("#discover-prev");
const discoverNext = document.querySelector("#discover-next");
const discoverShuffle = document.querySelector("#discover-shuffle");
const discoverStrip = document.querySelector("#discover-strip");
const discoverLightbox = document.querySelector("#discover-lightbox");
const intentFallback = document.querySelector("#intent-fallback");
const intentFallbackSummary = document.querySelector("#intent-fallback-summary");
const intentFallbackGrid = document.querySelector("#intent-fallback-grid");
const intentOpenDiscover = document.querySelector("#intent-open-discover");
const categoryBar = document.querySelector(".category-bar");
const clearFilters = document.querySelector("#clear-filters");
const viewDockStatus = document.querySelector("#catalog-view-dock-status");
const catalogResultStatus = document.querySelector("#catalog-result-status");
const catalogSection = document.querySelector("#catalog");
const recentRows = document.querySelector("#recent-latest");
let viewScrollFrame = 0;
let searchCompletions = [];
let activeSuggestion = -1;
let searchBlurTimer = 0;
let catalogInView = false;
let showAllVisible = [];
let showAllRendered = 0;
let showAllQueryKey = "";
let pageRenderFrame = 0;
let hasRenderedCatalog = false;
let categoryCountsCache = { source: "", compat: "", plugins: null, filters: null };
let lastCatalogTotal = 0;
let lastCatalogPageState = null;

function sourcePlugins() {
  return state.plugins.filter((plugin) => (plugin.sourceType || "community") === state.source);
}

function publisherLogin(plugin) {
  return repositoryPublisher(plugin?.repo);
}

function pluginMatchesActiveSearch(plugin) {
  return matchesSearchSelection(pluginSearchContext(plugin), {
    terms: state.terms,
    draftTerms: parseSearchDraft(state.query),
  });
}

function searchRankingQuery(draftTerms) {
  return [...state.terms, ...draftTerms]
    .filter((term) => term.type === "text" || term.type === "fulltext")
    .map((term) => term.value)
    .join(" ");
}

function completionMatches(value) {
  if (hasFulltextSearchDraft(value)) return [];
  const rawQuery = currentSearchToken(value);
  const query = foldSearchTerm(rawQuery.replace(/^@/, ""));
  if (!query) return [];
  const inputTokens = normalizeSearchTerm(value).split(" ");
  const pluginQueries = inputTokens.map((_, index) =>
    foldSearchTerm(inputTokens.slice(index).join(" "))
  );
  const plugins = searchScopePlugins();
  const normalizedValue = normalizeSearchTerm(value);
  const parsedDraft = parseSearchDraft(normalizedValue);
  const fulltextTerm = parsedDraft.length
    && parsedDraft.every((term) => term.type === "text")
    && !/(?:^|\s)(?:tag|author|plugin|kind):/i.test(normalizedValue)
    ? createSearchTerm("fulltext", normalizedValue)
    : null;
  const hasDirectPluginMatch = plugins.some((plugin) =>
    matchesDirectSearch(rawQuery, pluginSearchContext(plugin))
  );
  const matches = new Map();
  const addMatch = ({
    type,
    value: completionValue,
    label,
    insertValue,
    matchValue = "",
    primaryMatchValues = [],
    matchValues = [],
    detail = "",
    count = 1,
  }) => {
    const extraPrimaryMatches = Array.isArray(primaryMatchValues) ? primaryMatchValues : [];
    const extraMatches = Array.isArray(matchValues) ? matchValues : [];
    const replacementMatches = [...extraPrimaryMatches, ...extraMatches];
    if (rawQuery.startsWith("@") && type !== "author") return;
    const candidates = type === "author"
      ? [completionValue.replace(/^@/, ""), matchValue, ...replacementMatches].filter(Boolean)
      : [label, matchValue, ...replacementMatches].filter(Boolean);
    const completionQueries = ["plugin", "kind"].includes(type) ? pluginQueries : [query];
    const score = Math.min(...completionQueries.flatMap((candidateQuery) =>
      candidates.map((candidate) => fuzzyScore(candidateQuery, candidate))
    ));
    if (!Number.isFinite(score) || (score >= 100 && hasDirectPluginMatch)) return;
    const key = `${type}:${foldSearchTerm(completionValue)}`;
    const suggestion = {
      type,
      value: completionValue,
      label,
      insertValue,
      matchValue,
      ...(replacementMatches.length ? { matchValues: replacementMatches } : {}),
      detail,
    };
    const target = completionTarget(suggestion);
    const primaryTargets = [target, matchValue, ...extraPrimaryMatches].filter(Boolean);
    const {
      prefix,
      fullPrefix,
      primaryPrefix,
      primaryFullPrefix,
      targetLength,
    } = completionMatchMetrics(
      primaryTargets,
      completionQueries,
      value,
      extraMatches,
    );
    const current = matches.get(key);
    if (current) {
      current.count += count;
      current.prefix ||= prefix;
      current.fullPrefix ||= fullPrefix;
      current.primaryPrefix ||= primaryPrefix;
      current.primaryFullPrefix ||= primaryFullPrefix;
      current.targetLength = Math.min(current.targetLength, targetLength);
    } else {
      matches.set(key, {
        ...suggestion,
        count,
        score,
        prefix,
        fullPrefix,
        primaryPrefix,
        primaryFullPrefix,
        targetLength,
      });
    }
  };

  const kinds = new Map();
  plugins.forEach((plugin) => {
    const key = pluginKindKey(plugin.kind);
    if (!key) return;
    const current = kinds.get(key);
    if (current) {
      current.count += 1;
      current.ambiguous ||= current.label !== plugin.kind;
    } else {
      kinds.set(key, { label: plugin.kind, count: 1, ambiguous: false });
    }
  });
  kinds.forEach(({ label, count: kindCount, ambiguous }, key) => {
    if (ambiguous) return;
    addMatch({
      type: "kind",
      value: key,
      label: `kind:${key}`,
      insertValue: `kind:${key}`,
      matchValue: label,
      detail: label,
      count: kindCount,
    });
  });
  if (fulltextTerm) {
    addMatch({
      type: "fulltext",
      value: fulltextTerm.value,
      label: fulltextTerm.value,
      insertValue: searchTermInputValue(fulltextTerm),
      detail: "broad search",
      count: plugins.filter((plugin) =>
        matchesDirectSearch(fulltextTerm.value, pluginSearchContext(plugin))
      ).length,
    });
  }
  const typedAuthor = /^author:/i.test(rawQuery);
  const typedTag = /^tag:/i.test(rawQuery);
  plugins.forEach((plugin) => {
    const login = publisherLogin(plugin);
    if (login && state.source === "community") {
      addMatch({
        type: "author",
        value: login,
        label: `@${login}`,
        ...(typedAuthor ? { matchValue: `author:${login}` } : {}),
      });
    }
    addMatch({
      type: "plugin",
      value: plugin.id,
      label: plugin.name,
      insertValue: plugin.name,
      primaryMatchValues: [
        localPluginId(plugin.id),
        ...(rawQuery.includes(".") ? [plugin.id] : []),
      ].filter(Boolean),
      matchValues: Array.isArray(plugin.aliases) ? plugin.aliases : [],
      detail: login ? `@${login}` : plugin.id,
    });
    (plugin.tags || []).forEach((tag) => {
      addMatch({
        type: "tag",
        value: tag,
        label: tag,
        ...(typedTag ? { matchValue: `tag:${tag}`, insertValue: `tag:${tag}` } : {}),
      });
    });
  });
  return selectSearchCompletions(matches.values());
}

function closeSearchSuggestions() {
  if (searchBlurTimer) window.clearTimeout(searchBlurTimer);
  searchBlurTimer = 0;
  searchCompletions = [];
  activeSuggestion = -1;
  searchSuggestions.hidden = true;
  search.setAttribute("aria-expanded", "false");
  search.removeAttribute("aria-activedescendant");
  searchSuggestionStatus.textContent = "";
  searchFishPreview.hidden = true;
}

function searchCaretAtEnd() {
  return search.selectionStart === search.value.length
    && search.selectionEnd === search.value.length;
}

function inlineSuggestionIndex() {
  if (activeSuggestion >= 0) {
    return inlineSearchCompletionSuffix(searchCompletions[activeSuggestion], search.value)
      ? activeSuggestion
      : -1;
  }
  return searchCompletions.findIndex((suggestion) =>
    inlineSearchCompletionSuffix(suggestion, search.value)
  );
}

function updateFishPreview() {
  const suggestionIndex = inlineSuggestionIndex();
  const completion = inlineSearchCompletionSuffix(
    searchCompletions[suggestionIndex],
    search.value,
  );
  if (!completion || !searchCaretAtEnd()) {
    searchFishPreview.hidden = true;
    return;
  }
  searchFishPreview.firstElementChild.textContent = search.value;
  searchFishPreview.lastElementChild.textContent = completion;
  searchFishPreview.hidden = false;
}

function setActiveSuggestion(index) {
  if (!searchCompletions.length) return;
  activeSuggestion = (index + searchCompletions.length) % searchCompletions.length;
  searchSuggestions.querySelectorAll("[data-search-completion]").forEach((option, optionIndex) => {
    const active = optionIndex === activeSuggestion;
    option.classList.toggle("active", active);
    option.setAttribute("aria-selected", String(active));
  });
  const activeOption = searchSuggestions.querySelectorAll("[data-search-completion]")[activeSuggestion];
  if (activeOption) search.setAttribute("aria-activedescendant", activeOption.id);
  updateFishPreview();
}

const searchTermTypeLabels = {
  text: "",
  fulltext: "TEXT",
  tag: "TAG",
  author: "AUTHOR",
  plugin: "PLUGIN",
  kind: "KIND",
};

function searchTermPresentation(term) {
  const normalized = createSearchTerm(term?.type, term?.value);
  if (!normalized) return null;
  const plugin = normalized.type === "plugin"
    ? state.plugins.find((item) => item.id === normalized.value)
    : null;
  const kind = normalized.type === "kind"
    ? state.plugins.find((item) => pluginKindKey(item.kind) === normalized.value)?.kind
    : null;
  const value = plugin?.name || kind || searchTermDisplayValue(normalized);
  return {
    term: normalized,
    value,
    typeLabel: searchTermTypeLabels[normalized.type],
  };
}

function updateSearchAffordances() {
  const active = state.terms.length > 0 || Boolean(state.query.trim());
  searchClear.hidden = !active;
  searchShortcut.hidden = active;
  search.placeholder = state.terms.length
    ? "Narrow by another term…"
    : "Search plugins, tag:media, kind:panel, or @author…";
}

function removeSearchTerm(index) {
  const [removed] = state.terms.splice(index, 1);
  const presentation = searchTermPresentation(removed);
  if (!presentation) return;
  state.page = 1;
  closeSearchSuggestions();
  renderSearchTerms();
  render();
  search.focus();
  searchSuggestionStatus.textContent = searchResultMessage(
    `Removed ${presentation.term.type} search term ${presentation.value}`,
  );
}

function renderSearchTerms() {
  searchTerms.innerHTML = state.terms.map((term, index) => {
    const presentation = searchTermPresentation(term);
    if (!presentation) return "";
    const typeName = presentation.typeLabel
      ? `${presentation.term.type} search term`
      : "search term";
    return `
      <button class="search-term" type="button" data-search-term="${index}"
        data-search-term-type="${presentation.term.type}"
        aria-label="Remove ${typeName} ${escapeHtml(presentation.value)}">
        ${presentation.typeLabel
          ? `<span class="search-term-type">${presentation.typeLabel}</span>`
          : ""}
        <span class="search-term-value">${escapeHtml(presentation.value)}</span>
        <span class="search-term-remove" aria-hidden="true">×</span>
      </button>`;
  }).join("");
  searchTerms.querySelectorAll("[data-search-term]").forEach((button) => {
    button.addEventListener("click", () => removeSearchTerm(Number(button.dataset.searchTerm)));
  });
  updateSearchAffordances();
}

function commitSearchDraft(completion) {
  const draftedTerms = committedTermsFromDraft(search.value, completion);
  if (!draftedTerms.length) return false;
  const existing = new Set(state.terms.map(searchTermKey));
  const pending = [];
  draftedTerms.forEach((draftedTerm) => {
    const term = createSearchTerm(draftedTerm?.type, draftedTerm?.value);
    const key = searchTermKey(term);
    if (!term || !key || existing.has(key)) return;
    existing.add(key);
    pending.push(term);
  });
  if (state.terms.length + pending.length > maximumSearchTerms) {
    closeSearchSuggestions();
    searchSuggestionStatus.textContent = `A maximum of ${maximumSearchTerms} search terms is allowed`;
    return false;
  }
  state.terms.push(...pending);
  const added = pending.map((term) => searchTermPresentation(term)?.value || term.value);
  state.query = "";
  search.value = "";
  state.page = 1;
  closeSearchSuggestions();
  renderSearchTerms();
  render();
  searchSuggestionStatus.textContent = searchResultMessage(added.length
    ? `Added search term${added.length === 1 ? "" : "s"} ${added.join(", ")}`
    : "Those search terms are already active");
  return true;
}

function clearSearchTerms({ focus = true } = {}) {
  state.terms = [];
  state.query = "";
  search.value = "";
  state.page = 1;
  closeSearchSuggestions();
  renderSearchTerms();
  render();
  if (focus) search.focus();
  searchSuggestionStatus.textContent = searchResultMessage("Cleared all search terms");
}

const searchSuggestionDelay = 80;
let searchSuggestionTimer = 0;

function scheduleSearchSuggestions() {
  window.clearTimeout(searchSuggestionTimer);
  searchSuggestionTimer = window.setTimeout(() => {
    searchSuggestionTimer = 0;
    updateSearchSuggestions();
  }, searchSuggestionDelay);
}

function flushSearchSuggestions() {
  if (!searchSuggestionTimer) return;
  window.clearTimeout(searchSuggestionTimer);
  searchSuggestionTimer = 0;
  updateSearchSuggestions();
}

function updateSearchSuggestions() {
  const rawQuery = search.value.trim();
  const token = currentSearchToken(search.value);
  if (!token.replace(/^@/, "")) {
    closeSearchSuggestions();
    return;
  }
  searchCompletions = completionMatches(search.value);
  activeSuggestion = -1;
  search.removeAttribute("aria-activedescendant");
  const resultCount = filteredPlugins().length;
  const smartCount = resultCount === 0
    ? smartIntentMatches({ limit: discoverView() ? 60 : 12, allowShort: discoverView() }).length
    : 0;
  const summaryAction = state.terms.length ? "Narrow by" : "Search for";
  const summaryCount = resultCount === 0 && smartCount > 0
    ? `${smartCount} smart match${smartCount === 1 ? "" : "es"}`
    : `${resultCount} result${resultCount === 1 ? "" : "s"} · Enter`;
  searchSuggestions.innerHTML = `
    <div class="search-query-summary" role="presentation" aria-hidden="true">
      <span>${summaryAction} “${escapeHtml(rawQuery)}”</span>
      <small>${summaryCount}</small>
    </div>
    ${searchCompletions.map((completion, index) => `
      <button id="search-completion-${index}" class="search-suggestion" type="button" role="option"
        tabindex="-1" aria-selected="false" data-search-completion="${index}">
        <span>${escapeHtml(completion.label)}</span>
        <small>${completion.type === "fulltext" ? "text" : completion.type}${completion.detail ? ` · ${escapeHtml(completion.detail)}` : ""}${completion.count > 1 ? ` · ${completion.count}` : ""}</small>
      </button>`).join("")}`;
  searchSuggestions.hidden = false;
  search.setAttribute("aria-expanded", "true");
  const resultMessage = `${resultCount} search result${resultCount === 1 ? "" : "s"} with ${rawQuery}`;
  const inlineIndex = inlineSuggestionIndex();
  const inlineMessage = inlineIndex >= 0
    ? `. Press Right Arrow to add ${completionTarget(searchCompletions[inlineIndex])}`
    : "";
  searchSuggestionStatus.textContent = searchCompletions.length
    ? `${resultMessage}. ${searchCompletions.length} optional suggestion${searchCompletions.length === 1 ? "" : "s"} available${inlineMessage}`
    : resultMessage;
  searchSuggestions.querySelectorAll("[data-search-completion]").forEach((button) => {
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      commitSearchDraft(searchCompletions[Number(button.dataset.searchCompletion)]);
    });
  });
  updateFishPreview();
}

function sourceDefaultSort(source = state.source) {
  return source === "builtin" ? "name" : "added";
}

function availableSortOptions(source = state.source) {
  return sortOptions[source].filter(([value]) => (
    state.engagementEnabled || !engagementSorts.has(value)
  ));
}

function allCategoryLabel() {
  return state.source === "builtin" ? "All built-ins" : "All plugins";
}

function matchesCatalogFilter(plugin, filter = state.category) {
  if (filter === "all") return true;
  if (filter === "Kids") return matchesKidsTaxonomy(plugin);
  for (const [value, matches] of taxonomyCatalogFilters) {
    if (filter === value) return matches(plugin);
  }
  if (filter.startsWith("tag:")) return (plugin.tags || []).includes(filter.slice(4));
  return plugin.category === filter;
}

function catalogFilterLabel(filter) {
  if (filter.startsWith("tag:")) return displayTaxonomyTag(filter.slice(4));
  return filter;
}

function searchScopePlugins() {
  return sourcePlugins().filter((plugin) => (
    matchesCatalogFilter(plugin)
    && (!verificationFilters.has(state.sort) || matchesVerificationStatus(plugin, state.sort))
    && (state.source !== "community" || matchesOmarchyCompat(plugin, state.compat))
  ));
}

let engagementVersion = 0;
let filteredCache = { key: "", value: [] };
let ranksCache = { key: "", value: new Map() };

function rankedPlugins() {
  return state.plugins.filter((plugin) => (plugin.sourceType || "community") === "community");
}

function catalogRanks() {
  const key = `${state.plugins.length}:${engagementVersion}`;
  if (ranksCache.key !== key) ranksCache = { key, value: engagementRanks(rankedPlugins(), state.engagement) };
  return ranksCache.value;
}

function filteredPlugins() {
  const key = JSON.stringify([
    state.plugins.length, state.source, state.category, state.sort, state.compat, state.terms, state.query, engagementVersion,
  ]);
  if (filteredCache.key === key) return filteredCache.value;
  const value = computeFilteredPlugins();
  filteredCache = { key, value };
  return value;
}

const textCollator = new Intl.Collator();

function computeFilteredPlugins() {
  const hasSearch = state.terms.length > 0 || Boolean(state.query.trim());
  const result = hasSearch
    ? searchScopePlugins().filter((plugin) => pluginMatchesActiveSearch(plugin))
    : [...searchScopePlugins()];

  const ranks = state.sort === "rank" ? catalogRanks() : new Map();
  const sorters = {
    added: (a, b) => listingTime(b) - listingTime(a) || textCollator.compare(a.name, b.name),
    updated: compareRecentlyUpdated,
    stars: (a, b) => (b.stars || 0) - (a.stars || 0) || textCollator.compare(a.name, b.name),
    views: (a, b) => comparePluginEngagement(a, b, state.engagement, "views"),
    copies: (a, b) => comparePluginEngagement(a, b, state.engagement, "copies"),
    hearts: (a, b) => comparePluginEngagement(a, b, state.engagement, "hearts"),
    installRate: (a, b) => comparePluginInstallRate(a, b, state.engagement),
    rank: (a, b) => (ranks.get(a.id)?.overall || Infinity) - (ranks.get(b.id)?.overall || Infinity)
      || textCollator.compare(String(a.name || ""), String(b.name || "")),
    name: (a, b) => textCollator.compare(a.name, b.name),
    kind: (a, b) => textCollator.compare(a.kind || "", b.kind || "") || textCollator.compare(a.name, b.name)
  };

  const sorter = sorters[state.sort] || sorters[sourceDefaultSort()];
  const rankingQuery = searchRankingQuery(parseSearchDraft(state.query));
  const useRelevanceTiers = Boolean(rankingQuery)
    && (state.sort === sourceDefaultSort() || verificationFilters.has(state.sort));
  if (!useRelevanceTiers) return result.sort(sorter);
  const tiers = Array.from({ length: searchRelevanceTierCount }, () => []);
  for (const plugin of result) {
    tiers[searchRelevanceTier(pluginSearchContext(plugin), rankingQuery)].push(plugin);
  }
  return tiers.flatMap((tier) => tier.sort(sorter));
}

function pluginEngagement(plugin) {
  if (!state.engagementEnabled) return "";
  return engagementSummary(plugin, state.engagement[plugin.id], {
    pending: !state.engagementLoaded,
  });
}

function pluginCardFocusToken(element = document.activeElement) {
  const card = element?.closest?.("[data-card-plugin]");
  if (!card || !(grid.contains(card) || splitCard.contains(card))) return null;
  let control = "details";
  if (element.matches?.("[data-plugin-heart]")) control = "heart";
  else if (element.matches?.("[data-verification-tooltip]")) control = "verification";
  else if (element.matches?.("[data-compat-tooltip], [data-compat-link]")) control = "compat";
  else if (element.matches?.("[data-copy-command]")) control = "copy";
  else if (element.matches?.(".plugin-author button")) control = "author";
  else if (element.matches?.(".builtin-source-action")) control = "source";
  return { pluginId: card.dataset.cardPlugin, control };
}

function restorePluginCardFocus(token) {
  if (!token) return false;
  const card = [...grid.querySelectorAll("[data-card-plugin]"), ...splitCard.querySelectorAll("[data-card-plugin]")]
    .find((candidate) => candidate.dataset.cardPlugin === token.pluginId);
  if (!card) return false;
  const selectors = {
    author: ".plugin-author button",
    compat: "[data-compat-tooltip], [data-compat-link]",
    copy: "[data-copy-command]",
    details: ".plugin-card-link",
    heart: "[data-plugin-heart]",
    source: ".builtin-source-action",
    verification: "[data-verification-tooltip]",
  };
  const target = card.querySelector(selectors[token.control]) || card.querySelector(".plugin-card-link");
  target?.focus({ preventScroll: true });
  return Boolean(target);
}

function applyAuthoritativeEngagement(pluginId, result, {
  focusToken = null,
  sortMetric = "",
} = {}) {
  if (!result?.recorded || !result.stats) return;
  const current = state.engagementAuthoritative[pluginId]
    || state.engagement[pluginId]
    || { views: 0, copies: 0, hearts: 0 };
  const next = {
    views: Math.max(current.views, result.stats.views),
    copies: Math.max(current.copies, result.stats.copies),
    hearts: Math.max(current.hearts, result.stats.hearts),
  };
  state.engagementAuthoritative[pluginId] = next;
  state.engagement[pluginId] = next;
  engagementVersion += 1;
  updateEngagementSummary(document, pluginId, next);
  updatePluginHeart(document, pluginId, next, {
    hearted: hasPluginHeart(pluginId),
  });
  if (!discoverView() && (state.sort === sortMetric || state.sort === "rank")) {
    render({ preserveShowAllRange: true, ensurePluginId: focusToken?.pluginId || pluginId });
    if (!restorePluginCardFocus(focusToken) && focusToken) focusCatalogResult();
  } else if (splitView()) {
    refreshSplitRanks();
  } else {
    refreshCardRanks();
  }
}

async function heartPlugin(button) {
  if (button.getAttribute("aria-disabled") === "true" || button.dataset.heartSubmitting === "true") return;
  const focusToken = pluginCardFocusToken(button);
  button.dataset.heartSubmitting = "true";
  button.setAttribute("aria-busy", "true");
  const pluginId = button.dataset.pluginHeart;
  const result = await recordPluginHeart(pluginId);
  delete button.dataset.heartSubmitting;
  button.removeAttribute("aria-busy");
  if (!result?.recorded) {
    if (result?.reason === "repeat") showToast("Heart already counted from your network today.");
    else showToast("Heart could not be sent. Try again.");
    return;
  }
  applyAuthoritativeEngagement(pluginId, result, {
    focusToken,
    sortMetric: "hearts",
  });
  updatePluginHeart(document, pluginId, result.stats, {
    animate: true,
    hearted: true,
  });
  showToast("Heart sent.");
}

async function copyPluginCommand(button) {
  const focusToken = pluginCardFocusToken(button);
  if (!await copyText(button.dataset.copyCommand, button)) return;
  const pluginId = button.dataset.pluginId;
  applyAuthoritativeEngagement(
    pluginId,
    await recordPluginCopy(pluginId),
    { focusToken, sortMetric: "copies" },
  );
}

function verificationBadge(plugin) {
  const verification = pluginVerificationState(plugin);
  if (!verification) return "";
  return `<span class="card-verification is-${verification.status}">
    <button class="card-verification-trigger" type="button" data-verification-tooltip aria-expanded="false" aria-label="${escapeHtml(`${verification.label}. ${verification.explanation}`)}">
      <span class="card-verification-marker">${escapeHtml(verification.label)}</span>
    </button>
    <span class="card-verification-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(verification.explanation)}</span>
  </span>`;
}

function compatBadge(plugin) {
  const compat = pluginOmarchyCompatState(plugin);
  if (!compat) return "";
  const fixHref = compat.status === "needs-fixes" ? compatCheckerUrl(plugin) : "";
  if (fixHref) {
    const tooltipText = `${compat.explanation} Click to inspect & get AI fix prompt.`;
    return `<span class="card-compat is-${compat.status}">
      <a class="card-compat-trigger card-compat-link" href="${escapeHtml(fixHref)}" data-compat-link aria-label="${escapeHtml(`Omarchy ${compat.label}. ${tooltipText}`)}">
        <span class="card-compat-marker">${escapeHtml(compat.label)}</span>
      </a>
      <span class="card-compat-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tooltipText)}</span>
    </span>`;
  }
  return `<span class="card-compat is-${compat.status}">
    <button class="card-compat-trigger" type="button" data-compat-tooltip aria-expanded="false" aria-label="${escapeHtml(`Omarchy ${compat.label}. ${compat.explanation}`)}">
      <span class="card-compat-marker">${escapeHtml(compat.label)}</span>
    </button>
    <span class="card-compat-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(compat.explanation)}</span>
  </span>`;
}

function closeVerificationTooltips(except = null) {
  document.querySelectorAll("[data-verification-tooltip]").forEach((button) => {
    if (button === except) return;
    button.setAttribute("aria-expanded", "false");
    const container = button.closest(".card-verification");
    container?.classList.remove("is-open");
    container?.classList.add("is-dismissed");
  });
  document.querySelectorAll("[data-compat-tooltip]").forEach((button) => {
    if (button === except) return;
    button.setAttribute("aria-expanded", "false");
    const container = button.closest(".card-compat");
    container?.classList.remove("is-open");
    container?.classList.add("is-dismissed");
  });
}

function activityBadge(plugin, { show = true } = {}) {
  if (!show) return "";
  if (isRecentlyUpdated(plugin)) {
    const age = ageLabel(versionUpdateTime(plugin));
    const tip = age ? `Updated ${age} · within the last 12 hours` : "Updated within the last 12 hours";
    return `<span class="card-activity-state is-updated has-control-tooltip" aria-label="${escapeHtml(`Updated. ${tip}`)}">Updated<span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tip)}</span></span>`;
  }
  if (isRecentlyAdded(plugin)) {
    const age = listingAgeLabel(plugin);
    const tip = age ? `Listed ${age} · within the last 12 hours` : "Listed within the last 12 hours";
    return `<span class="card-activity-state is-new has-control-tooltip" aria-label="${escapeHtml(`New. ${tip}`)}">New<span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tip)}</span></span>`;
  }
  return "";
}

// Card badges shared by plugin cards and the Just landed rows.
function cardBadges(plugin) {
  const unavailableLabel = plugin.upstreamCheckStatus === "failed" ? "Unavailable" : "Manual";
  const unavailableTooltip = plugin.upstreamCheckStatus === "failed"
    ? "Automatic install unavailable — latest upstream check failed"
    : "Manual setup required — open plugin for instructions";
  const installAction = plugin.builtIn
    ? `<a class="card-install builtin-source-action" href="${escapeHtml(plugin.sourceUrl || plugin.repo)}" target="_blank" rel="noreferrer" aria-label="View source for ${escapeHtml(plugin.name)}">View source ↗</a>`
    : plugin.placeholder
      ? '<span class="card-install unavailable has-control-tooltip" aria-label="Installation not yet available"><span class="command-glyph" aria-hidden="true"></span> Preview only<span class="control-tooltip" role="tooltip" aria-hidden="true">Preview listing — installation is not available yet</span></span>'
      : !plugin.installAvailable
        ? `<span class="card-install unavailable has-control-tooltip" aria-label="Automatic installation unavailable"><span class="command-glyph" aria-hidden="true"></span> ${unavailableLabel}<span class="control-tooltip" role="tooltip" aria-hidden="true">${unavailableTooltip}</span></span>`
        : `<button class="card-install has-control-tooltip" type="button" data-copy-command="${escapeHtml(plugin.installCommand)}" data-plugin-id="${escapeHtml(plugin.id)}" aria-label="Copy install command for ${escapeHtml(plugin.name)}">
          <span class="command-glyph" aria-hidden="true"></span><span data-copy-label>Copy install</span>
          <span class="copy-icon" aria-hidden="true"></span>
          <span class="control-tooltip" role="tooltip" aria-hidden="true">Copy install command</span>
        </button>`;
  const stars = plugin.builtIn ? "" : `<span class="card-stars has-control-tooltip" aria-label="${formatStars(plugin.stars)} repository stars"><svg class="social-glyph star-glyph" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 .5 8.9 4.6l4.6.6-3.35 3.15L11 13 7 10.75 3 13l.85-4.65L.5 5.2l4.6-.6Z"/></svg><span class="social-count" aria-hidden="true">${formatStars(plugin.stars)}</span><span class="control-tooltip" role="tooltip" aria-hidden="true">Repository stars</span></span>`;
  const hearted = hasPluginHeart(plugin.id);
  const heart = state.engagementEnabled
    ? pluginHeartButton(plugin, state.engagement[plugin.id], {
        hearted,
        pending: !state.engagementLoaded,
      })
    : "";
  const rank = cardRankLabel(plugin);
  const rankLine = state.engagementEnabled && !plugin.builtIn
    ? `<span class="card-rank" data-card-rank="${escapeHtml(plugin.id)}"${rank ? "" : " hidden"}><span class="card-rank-badge has-control-tooltip" aria-label="Overall rank from hearts, install copies, views, and repository stars"><span data-card-rank-value>${escapeHtml(rank)}</span><span class="control-tooltip" role="tooltip" aria-hidden="true">Overall rank from hearts, install copies, views, and repository stars</span></span></span>`
    : "";
  return { installAction, stars, heart, rankLine };
}

function pluginCard(plugin, { showNew = false, previewBack = "", gemTimes = null } = {}) {
  const tags = cardTaxonomyLabels(plugin)
    .map((label) => {
      const tip = cardTaxonomyTooltip(label, plugin);
      return `<span class="tag has-control-tooltip" aria-label="${escapeHtml(`${label}. ${tip}`)}"><span class="tag-label">${escapeHtml(label)}</span><span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tip)}</span></span>`;
    })
    .join("");
  const badge = plugin.builtIn
    ? '<span class="builtin-badge has-control-tooltip">Built-in<span class="control-tooltip" role="tooltip" aria-hidden="true">Included with Omarchy by default</span></span>'
    : plugin.placeholder
      ? '<span class="status-badge has-control-tooltip">Coming soon<span class="control-tooltip" role="tooltip" aria-hidden="true">Preview listing — coming soon</span></span>'
      : "";
  const activityState = activityBadge(plugin, { show: showNew });
  const compatState = compatBadge(plugin);
  const verificationState = verificationBadge(plugin);
  const cardStates = activityState || compatState || verificationState
    ? `<div class="card-status-line">${activityState}${compatState}${verificationState}</div>`
    : "";
  const previewSource = plugin.previewThumbnail || plugin.previewImage;
  const animatedPreview = Boolean(plugin.previewAnimated && plugin.previewImage && plugin.previewThumbnail);
  const preview = previewSource
    ? `<div class="plugin-preview image-preview${animatedPreview ? " has-animated-preview" : ""}"${animatedPreview ? ` data-animated-src="${escapeHtml(plugin.previewImage)}" data-static-src="${escapeHtml(plugin.previewThumbnail)}"` : ""}><img src="${escapeHtml(previewSource)}" alt="" width="${Number(plugin.previewThumbnailWidth || plugin.previewWidth) || 720}" height="${Number(plugin.previewThumbnailHeight || plugin.previewHeight) || 405}" loading="lazy">${animatedPreview ? '<span class="preview-gif-badge" aria-hidden="true">GIF</span>' : ""}</div>`
    : `<div class="plugin-preview" aria-hidden="true">
        <span class="plugin-preview-mark">${escapeHtml(plugin.initials)}</span>
      </div>`;
  // Hidden gems: listing date and how many times as many install-command copies per detail view it gets as the median plugin.
  const gemModule = gemTimes === null ? "" : `
        <p class="card-gem-facts">
          <span class="card-gem-since">Listed since ${escapeHtml(formatDate(plugin.listedAt || plugin.addedAt))}</span>
          ${gemTimes ? `<span class="card-gem-times"><strong>${gemTimes}×</strong><span><span>as many install copies per view</span> <span>as most plugins</span></span></span>` : ""}
        </p>`;
  const previewFace = previewBack ? `<div class="plugin-preview-flip">${preview}${previewBack}</div>` : preview;
  const { installAction, stars, heart, rankLine } = cardBadges(plugin);
  const social = stars || heart || rankLine ? `<div class="card-social">${stars}${heart}${rankLine}</div>` : "";
  const publisher = publisherLogin(plugin);
  const authorLine = publisher && !plugin.builtIn
    ? `<span class="plugin-author">by <button type="button" data-author="${escapeHtml(publisher)}" aria-label="Show all plugins by @${escapeHtml(publisher)}">@${escapeHtml(publisher)}</button> · ${escapeHtml(plugin.kind || plugin.category)}</span>`
    : `<span class="plugin-author">by ${escapeHtml(plugin.author)} · ${escapeHtml(plugin.kind || plugin.category)}</span>`;

  return `
    <article class="plugin-card${plugin.builtIn ? " built-in-card" : ""}" data-card-plugin="${escapeHtml(plugin.id)}" style="--card-accent:${accentColor(plugin.accent)}">
      <a class="plugin-card-link" href="plugin.html?id=${encodeURIComponent(plugin.id)}" aria-label="View ${escapeHtml(plugin.name)}"></a>
      ${previewFace}
      <div class="plugin-card-body">
        <div class="plugin-card-content">
          <div class="plugin-title-line">
            <h3>${escapeHtml(plugin.name)}</h3>
            ${badge}
            ${social}
          </div>
          ${authorLine}
          <p class="plugin-description">${escapeHtml(plugin.description)}</p>
        </div>
        ${gemModule}
        ${cardStates}
        <div class="plugin-card-bottom">
          <div class="plugin-tags">${tags}</div>
          <div class="plugin-card-actions">
            ${pluginEngagement(plugin)}
            ${installAction}
          </div>
        </div>
      </div>
    </article>`;
}

function setupAnimatedPreviews(root) {
  root.querySelectorAll(".plugin-preview.has-animated-preview").forEach((preview) => {
    const card = preview.closest(".plugin-card");
    const img = preview.querySelector("img");
    if (!card || !img || card.dataset.animatedPreviewReady === "true") return;
    card.dataset.animatedPreviewReady = "true";
    const animatedSrc = preview.dataset.animatedSrc;
    const staticSrc = preview.dataset.staticSrc;
    if (!animatedSrc || !staticSrc) return;
    const play = () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (img.getAttribute("src") !== animatedSrc) img.setAttribute("src", animatedSrc);
      preview.classList.add("is-playing");
    };
    const pause = () => {
      if (img.getAttribute("src") !== staticSrc) img.setAttribute("src", staticSrc);
      preview.classList.remove("is-playing");
    };
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") play();
    });
    card.addEventListener("pointerleave", pause);
    card.addEventListener("focusin", play);
    card.addEventListener("focusout", (event) => {
      if (!card.contains(event.relatedTarget)) pause();
    });
  });
}

function bindCardActions(root) {
  setupControlTooltips(root);
  setupAnimatedPreviews(root);
  root.querySelectorAll("[data-verification-tooltip]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const expanded = button.getAttribute("aria-expanded") !== "true";
      closeVerificationTooltips(button);
      button.setAttribute("aria-expanded", String(expanded));
      const container = button.closest(".card-verification");
      container?.classList.toggle("is-open", expanded);
      container?.classList.toggle("is-dismissed", !expanded);
    });
    button.addEventListener("focus", () => {
      button.closest(".card-verification")?.classList.remove("is-dismissed");
    });
    button.addEventListener("pointerenter", () => {
      button.closest(".card-verification")?.classList.remove("is-dismissed");
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      button.setAttribute("aria-expanded", "false");
      const container = button.closest(".card-verification");
      container?.classList.remove("is-open");
      container?.classList.add("is-dismissed");
      event.stopPropagation();
    });
  });
  root.querySelectorAll("[data-compat-tooltip]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const expanded = button.getAttribute("aria-expanded") !== "true";
      closeVerificationTooltips(button);
      button.setAttribute("aria-expanded", String(expanded));
      const container = button.closest(".card-compat");
      container?.classList.toggle("is-open", expanded);
      container?.classList.toggle("is-dismissed", !expanded);
    });
    button.addEventListener("focus", () => {
      button.closest(".card-compat")?.classList.remove("is-dismissed");
    });
    button.addEventListener("pointerenter", () => {
      button.closest(".card-compat")?.classList.remove("is-dismissed");
    });
    button.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      button.setAttribute("aria-expanded", "false");
      const container = button.closest(".card-compat");
      container?.classList.remove("is-open");
      container?.classList.add("is-dismissed");
      event.stopPropagation();
    });
  });
  root.querySelectorAll("[data-compat-link]").forEach((link) => {
    link.addEventListener("focus", () => {
      link.closest(".card-compat")?.classList.remove("is-dismissed");
    });
    link.addEventListener("pointerenter", () => {
      link.closest(".card-compat")?.classList.remove("is-dismissed");
    });
    link.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      link.closest(".card-compat")?.classList.add("is-dismissed");
      event.stopPropagation();
    });
  });
  root.querySelectorAll("[data-plugin-heart]").forEach((button) => {
    button.addEventListener("click", () => heartPlugin(button));
  });
  root.querySelectorAll("[data-copy-command]").forEach((button) => {
    button.addEventListener("click", () => copyPluginCommand(button));
  });
  root.querySelectorAll("[data-author]").forEach((button) => {
    button.addEventListener("click", () => {
      const publisher = button.dataset.author;
      if (discoverView()) setCatalogView("cards");
      state.source = "community";
      state.terms = [createSearchTerm("author", publisher)].filter(Boolean);
      state.query = "";
      state.category = "all";
      state.sort = sourceDefaultSort("community");
      state.page = 1;
      search.value = "";
      closeSearchSuggestions();
      renderSearchTerms();
      renderSourceFilters();
      renderSortOptions();
      renderCategories();
      render();
      searchSuggestionStatus.textContent = `Showing all plugins by @${publisher}`;
      document.querySelector("#catalog")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start"
      });
    });
  });
}

// Small Just landed and Just updated card: image, name, author, age, and the overall rank once engagement loads.
// Duplicates close the endless loop and are on screen when it starts, so they stay clickable; only screen readers and the tab order skip them.
function landedCard(plugin, now, duplicate = false, updated = false) {
  const publisher = publisherLogin(plugin);
  const byline = publisher ? `@${publisher}` : plugin.author || "Unknown";
  const image = plugin.previewThumbnail || plugin.previewImage;
  const media = image
    ? `<img src="${escapeHtml(image)}" alt="" width="${Number(plugin.previewThumbnailWidth || plugin.previewWidth) || 720}" height="${Number(plugin.previewThumbnailHeight || plugin.previewHeight) || 405}" decoding="async">`
    : `<span class="landed-mark" aria-hidden="true">${escapeHtml(plugin.initials)}</span>`;
  const rank = cardRankLabel(plugin);
  return `
    <li${duplicate ? ' aria-hidden="true"' : ""}><a class="landed-card" href="plugin.html?id=${encodeURIComponent(plugin.id)}"${duplicate ? ' tabindex="-1"' : ""} style="--card-accent:${accentColor(plugin.accent)}">
      <span class="landed-media">${media}</span>
      <span class="landed-body">
        <span class="landed-name">${escapeHtml(plugin.name)}</span>
        <span class="landed-author">${escapeHtml(byline)}</span>
        <span class="landed-foot">
          <time datetime="${escapeHtml(new Date(updated ? versionUpdateTime(plugin) : listingTime(plugin)).toISOString())}">${escapeHtml(updated ? ageLabel(versionUpdateTime(plugin), now) : listingAgeLabel(plugin, now))}</time>
          <span class="landed-rank" data-card-rank="${escapeHtml(plugin.id)}"${rank ? "" : " hidden"}>${escapeHtml(rank)}</span>
        </span>
      </span>
    </a></li>`;
}


// Back of a card preview (Recently added and the Cards view): the full description and the detail
// page's Version, License, and Owner.
function cardPreviewBack(plugin) {
  if (plugin.previewAnimated && plugin.previewImage && plugin.previewThumbnail) return "";
  const versionLabel = pluginVersionLabel(plugin);
  const meta = [versionLabel ? versionLabel.replace(/^manifest\s+/, "") : "—", plugin.license || "Unknown", plugin.author]
    .map((value) => escapeHtml(value))
    .join(" · ");
  return `<div class="plugin-preview-back" aria-hidden="true">
        <p class="plugin-preview-back-description">${escapeHtml(plugin.description)}</p>
        <p class="plugin-preview-back-meta">${meta}</p>
      </div>`;
}

// Mouse hover over a preview turns it to its back; the rest of the card keeps its controls.
function setupPreviewFlip(root) {
  if (root.dataset.previewFlipReady === "true") return;
  root.dataset.previewFlipReady = "true";
  let activeFlip = null;
  const sync = (event) => {
    let validFlip = null;
    if (event?.pointerType === "mouse") {
      const card = event.target?.closest?.(".plugin-card");
      const flip = card && root.contains(card) ? card.querySelector(".plugin-preview-flip") : null;
      if (flip) {
        const rect = flip.getBoundingClientRect();
        if (
          event.clientX >= rect.left && event.clientX <= rect.right
          && event.clientY >= rect.top && event.clientY <= rect.bottom
        ) {
          validFlip = flip;
        }
      }
    }
    if (activeFlip === validFlip) return;
    activeFlip?.classList.remove("is-flipped");
    activeFlip = validFlip;
    activeFlip?.classList.add("is-flipped");
  };
  root.addEventListener("pointermove", sync);
  root.addEventListener("pointerleave", () => sync());
}

function renderHiddenGems() {
  const section = document.querySelector("#gems-section");
  const grid = document.querySelector("#gems-grid");
  if (!section || !grid) return;
  const gems = state.engagementEnabled && state.engagementLoaded ? selectHiddenGems(state.plugins, state.engagement, { limit: 9 }) : [];
  const median = gems.length ? medianInstallRate(state.plugins, state.engagement) : null;
  section.hidden = gems.length === 0;
  const rateOf = (plugin) => {
    const stats = state.engagement[plugin.id] || {};
    const views = Math.max(0, Math.trunc(Number(stats.views) || 0));
    return views ? Math.min(views, Math.max(0, Math.trunc(Number(stats.copies) || 0))) / views : 0;
  };
  // The Wilson bound picks the gems; they are shown by the multiple on the card, so the visible numbers descend.
  grid.innerHTML = gems.map((plugin) => ({ plugin, rate: rateOf(plugin) })).sort((a, b) => b.rate - a.rate).map(({ plugin, rate }) => {
    // "Most plugins": at least half of all rated plugins have the median rate or less, so the multiple holds for them.
    const times = median ? rate / median : 0;
    return pluginCard(plugin, { previewBack: cardPreviewBack(plugin), gemTimes: times >= 1.1 ? times.toFixed(1) : "" });
  }).join("");
  bindCardActions(grid);
  setupPreviewFlip(grid);
  grid.scrollLeft = 0;
  setupGemsCarousel(grid);
}

// One row of gems scrolled by page: the arrows move one visible width, and hide when every card already fits.
function setupGemsCarousel(grid) {
  const nav = document.querySelector(".gems-nav");
  if (!nav) return;
  const buttons = [...nav.querySelectorAll("[data-gems-step]")];
  const update = () => {
    const maxScroll = grid.scrollWidth - grid.clientWidth;
    nav.hidden = maxScroll <= 1;
    buttons.forEach((button) => {
      button.disabled = Number(button.dataset.gemsStep) < 0 ? grid.scrollLeft <= 1 : grid.scrollLeft >= maxScroll - 1;
    });
  };
  if (!grid.dataset.carousel) {
    grid.dataset.carousel = "ready";
    buttons.forEach((button) => button.addEventListener("click", () => {
      const gap = Number.parseFloat(getComputedStyle(grid).columnGap) || 0;
      grid.scrollBy({ left: Number(button.dataset.gemsStep) * (grid.clientWidth + gap), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }));
    grid.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
  }
  update();
}

// Just landed: the last 24 hours as small cards drifting left to right in two rows (alternating newest first).
// Each track holds its cards twice for a seamless loop; the copies are hidden from assistive technology and
// focus. Hover, focus, and the Pause button stop the drift; reduced motion leaves scrollable static rows.
// Placeholders shown while catalog.json loads. Each later render replaces them through innerHTML.
const loadingPluginCard = `
    <article class="plugin-card is-loading" aria-hidden="true">
      <div class="plugin-preview"></div>
      <div class="plugin-card-body">
        <span class="skeleton-line is-title"></span>
        <span class="skeleton-line is-meta"></span>
        <span class="skeleton-line is-text"></span>
        <div class="plugin-card-bottom"><span class="skeleton-line is-tag"></span><span class="skeleton-line is-tag"></span></div>
      </div>
    </article>`;
const loadingLandedCard = `
    <li><span class="landed-card is-loading">
      <span class="landed-media"></span>
      <span class="landed-body"><span class="skeleton-line is-title"></span><span class="skeleton-line is-meta"></span><span class="skeleton-line is-foot"></span></span>
    </span></li>`;

function renderCatalogLoading() {
  catalogSection.setAttribute("aria-busy", "true");
  pagination.hidden = true;
  grid.innerHTML = loadingPluginCard.repeat(loadingSkeletonCount);
  sourcesRoot.innerHTML = '<span class="skeleton-line is-chip" aria-hidden="true"></span>'.repeat(2);
  categoriesRoot.innerHTML = '<span class="skeleton-line is-chip" aria-hidden="true"></span>'.repeat(10);
  if (!recentRows) return;
  recentRows.classList.add("is-loading");
  recentRows.setAttribute("aria-hidden", "true");
  recentRows.querySelectorAll("[data-landed-row]").forEach((track) => {
    track.innerHTML = loadingLandedCard.repeat(8);
  });
  recentRows.hidden = false;
}

function clearCatalogLoading({ failed = false } = {}) {
  catalogSection.removeAttribute("aria-busy");
  if (failed) {
    document.querySelector("#recent-section").hidden = true;
    grid.innerHTML = "";
    sourcesRoot.innerHTML = "";
    categoriesRoot.innerHTML = "";
  }
  if (!recentRows) return;
  recentRows.classList.remove("is-loading");
  recentRows.removeAttribute("aria-hidden");
  if (failed) {
    recentRows.hidden = true;
    recentRows.querySelectorAll("[data-landed-row]").forEach((track) => { track.innerHTML = ""; });
  }
}

function renderRecentlyAdded() {
  const section = document.querySelector("#recent-section");
  if (!section) return;
  const summary = document.querySelector("#recent-summary");
  const rows = document.querySelector("#recent-latest");
  const toggle = document.querySelector("#recent-feed-toggle");

  const now = Date.now();
  const lastDay = recentListings(state.plugins, now, 24);
  const lastWeek = recentListings(state.plugins, now, 7 * 24);
  const latestUpdates = recentUpdates(state.plugins, now);
  section.hidden = lastDay.length === 0 && latestUpdates.length === 0;
  if (!state.recentFeed) state.recentFeed = lastDay.length ? "landed" : "updated";
  const showUpdates = state.recentFeed === "updated";
  document.querySelector("#recent-title").setAttribute("aria-label", showUpdates ? "Just updated" : "Just landed");
  document.querySelectorAll("[data-recent-feed]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.recentFeed === state.recentFeed));
    if (button.dataset.ready) return;
    button.dataset.ready = "true";
    button.addEventListener("click", () => {
      state.recentFeed = button.dataset.recentFeed;
      renderRecentlyAdded();
    });
  });
  const viewAll = document.querySelector("#recent-view-all");
  if (viewAll) viewAll.href = showUpdates ? "?sort=updated#catalog" : "#catalog";
  if (summary) {
    summary.innerHTML = showUpdates
      ? `<b>${updatedListings(state.plugins, now, 24).length.toLocaleString("en-US")}</b> updated in 24h · <b>${updatedListings(state.plugins, now, 7 * 24).length.toLocaleString("en-US")}</b> in 7 days`
      : `<b>${lastDay.length.toLocaleString("en-US")}</b> new in 24h · <b>${lastWeek.length.toLocaleString("en-US")}</b> in 7 days`;
  }
  if (!rows || !toggle) return;

  const items = showUpdates ? latestUpdates : lastDay.slice(0, 48);
  const animated = items.length > 6 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  rows.hidden = items.length === 0;
  rows.classList.toggle("is-animated", animated);
  rows.querySelectorAll("[data-landed-row]").forEach((track, row) => {
    const rowItems = items.filter((_, index) => index % 2 === row);
    track.closest(".landed-row").hidden = rowItems.length === 0;
    track.setAttribute("aria-label", `${showUpdates ? "Recently updated" : "Newest"} plugins, ${row === 0 ? "first" : "second"} row`);
    track.style.setProperty("--landed-duration", `${Math.max(30, rowItems.length * 5)}s`);
    track.innerHTML = rowItems.map((plugin) => landedCard(plugin, now, false, showUpdates)).join("")
      + (animated ? rowItems.map((plugin) => landedCard(plugin, now, true, showUpdates)).join("") : "");
  });
  toggle.hidden = false;
  toggle.style.visibility = animated ? "" : "hidden";
  toggle.setAttribute("aria-label", `${rows.classList.contains("is-paused") ? "Play" : "Pause"} the ${showUpdates ? "Just updated" : "Just landed"} feed`);
  if (!toggle.dataset.ready) {
    toggle.dataset.ready = "true";
    toggle.addEventListener("click", () => {
      const paused = rows.classList.toggle("is-paused");
      toggle.textContent = paused ? "Play" : "Pause";
      toggle.setAttribute("aria-label", `${paused ? "Play" : "Pause"} the ${state.recentFeed === "updated" ? "Just updated" : "Just landed"} feed`);
    });
  }
}

function isCatalogSectionInView() {
  if (!catalogSection) return false;
  const rect = catalogSection.getBoundingClientRect();
  return rect.top < window.innerHeight - 40 && rect.bottom > 40;
}

function visibleCardCountInViewport() {
  const cards = grid.children;
  const totalCards = cards.length;
  if (!totalCards) return 0;
  const cutoff = window.innerHeight - 72;
  let low = 0;
  let high = totalCards - 1;
  let lastVisible = 0;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (cards[mid].getBoundingClientRect().top <= cutoff) {
      lastVisible = mid + 1;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return Math.max(1, Math.min(totalCards, lastVisible));
}

function dockContextPrefix() {
  if (state.category !== "all") return catalogFilterLabel(state.category);
  if (state.source === "builtin") return "Built-in";
  if (state.terms.length > 0 || Boolean(state.query.trim())) return "Results";
  if (verificationFilters.has(state.sort)) return state.sort === "verified" ? "Verified" : "Unverified";
  return "";
}

function syncViewDock(totalItems = lastCatalogTotal, pageState = lastCatalogPageState) {
  if (!viewDock || !pageState) return;
  const inCatalog = !splitView() && !discoverView() && (catalogInView || isCatalogSectionInView());
  const controls = catalogViewControls(totalItems, state.showAll, pluginsPerPage, { inCatalog });
  const visible = !splitView() && !discoverView() && !controls.dockHidden;
  viewDock.hidden = !visible;
  document.body.classList.toggle("catalog-show-all", visible);
  const sourceLabel = state.source === "builtin" ? "built-in" : "community";
  const prefix = dockContextPrefix();
  const withPrefix = (text) => (prefix ? `${prefix} · ${text}` : text);
  const paginated = !state.showAll && totalItems > pluginsPerPage;
  if (viewDockPrev) {
    viewDockPrev.hidden = !paginated;
    viewDockPrev.disabled = !pageState.hasPrevious;
    viewDockPrev.setAttribute("aria-label", pageState.hasPrevious
      ? `Go to plugin page ${pageState.page - 1}`
      : "No previous plugin page");
  }
  if (viewDockNext) {
    viewDockNext.hidden = !paginated;
    viewDockNext.disabled = !pageState.hasNext;
    viewDockNext.setAttribute("aria-label", pageState.hasNext
      ? `Go to plugin page ${pageState.page + 1}`
      : "No next plugin page");
  }
  if (viewDockButton) {
    viewDockButton.hidden = !state.showAll && totalItems <= pluginsPerPage;
  }
  if (totalItems === 0) {
    viewDockStatus.textContent = `No ${sourceLabel} plugins found`;
    if (viewDockAction) {
      viewDockAction.innerHTML = `${pluginsPerPage} / page <span aria-hidden="true">↑</span>`;
    }
    if (viewDockFill) viewDockFill.style.width = "0%";
    return;
  }
  const seenInDom = visibleCardCountInViewport();
  if (state.showAll) {
    const current = Math.min(totalItems, seenInDom);
    viewDockStatus.textContent = withPrefix(`${current} / ${totalItems}`);
    if (viewDockAction) {
      viewDockAction.innerHTML = `${pluginsPerPage} / page <span aria-hidden="true">↑</span>`;
    }
    const percent = Math.max(1, Math.min(100, (current / totalItems) * 100));
    if (viewDockFill) viewDockFill.style.width = `${percent.toFixed(1)}%`;
    return;
  }
  if (totalItems > pluginsPerPage) {
    const pageCount = Math.max(1, pageState.end - pageState.start);
    const localSeen = Math.min(pageCount, seenInDom);
    const current = pageState.start + localSeen;
    viewDockStatus.textContent = withPrefix(`${current} / ${pageState.end} · ${totalItems}`);
    if (viewDockAction) {
      viewDockAction.innerHTML = 'Show all <span aria-hidden="true">↓</span>';
    }
    const percent = Math.max(1, Math.min(100, (localSeen / pageCount) * 100));
    if (viewDockFill) viewDockFill.style.width = `${percent.toFixed(1)}%`;
    return;
  }
  const current = Math.min(totalItems, seenInDom);
  viewDockStatus.textContent = withPrefix(`${current} / ${totalItems}`);
  const percent = Math.max(1, Math.min(100, (current / totalItems) * 100));
  if (viewDockFill) viewDockFill.style.width = `${percent.toFixed(1)}%`;
}

function appendShowAllBatch(count = showAllBatchSize) {
  if (!state.showAll || showAllRendered >= showAllVisible.length) {
    if (loadSentinel) loadSentinel.hidden = true;
    return 0;
  }
  const end = Math.min(showAllVisible.length, showAllRendered + count);
  const batch = showAllVisible.slice(showAllRendered, end);
  if (!batch.length) {
    if (loadSentinel) loadSentinel.hidden = true;
    return 0;
  }
  const template = document.createElement("template");
  template.innerHTML = batch
    .map((plugin) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) }))
    .join("");
  bindCardActions(template.content);
  grid.append(template.content);
  showAllRendered = end;
  if (loadSentinel) loadSentinel.hidden = showAllRendered >= showAllVisible.length;
  syncViewDock(lastCatalogTotal, lastCatalogPageState);
  return batch.length;
}

function renderPagination(totalItems, pageState) {
  lastCatalogTotal = totalItems;
  lastCatalogPageState = pageState;
  const controls = catalogViewControls(totalItems, state.showAll, pluginsPerPage, {
    inCatalog: !splitView() && !discoverView() && (catalogInView || isCatalogSectionInView()),
  });
  pagination.hidden = controls.paginationHidden || splitView() || discoverView();
  splitPagePrevious.disabled = !pageState.hasPrevious;
  splitPageNext.disabled = !pageState.hasNext;
  splitPageInput.value = String(pageState.page);
  splitPageInput.max = String(pageState.totalPages);
  splitPageTotal.textContent = `of ${pageState.totalPages} · ${pageSize()} per page`;
  viewToggle.hidden = controls.browseAllHidden || splitView() || discoverView();
  const sourceLabel = state.source === "builtin" ? "built-in" : "community";
  viewLabel.textContent = `Browse all ${totalItems} ${sourceLabel} plugin${totalItems === 1 ? "" : "s"}`;
  viewButton.setAttribute("aria-expanded", String(state.showAll));
  syncViewDock(totalItems, pageState);
  previousPage.disabled = !pageState.hasPrevious;
  nextPage.disabled = !pageState.hasNext;
  previousPageLabel.textContent = pageState.hasPrevious ? `Page ${pageState.page - 1}` : "First page";
  nextPageLabel.textContent = pageState.hasNext ? `Page ${pageState.page + 1}` : "Last page";
  pageTotal.textContent = pageState.totalPages;
  if (document.activeElement !== pageInput) pageInput.value = pageState.page;
  previousPage.setAttribute("aria-label", pageState.hasPrevious
    ? `Go to plugin page ${pageState.page - 1}`
    : "No previous plugin page");
  nextPage.setAttribute("aria-label", pageState.hasNext
    ? `Go to plugin page ${pageState.page + 1}`
    : "No next plugin page");
}

function splitTile(plugin, rank) {
  const previewSource = plugin.previewThumbnail || plugin.previewImage;
  const preview = previewSource
    ? `<img class="split-tile-thumb" src="${escapeHtml(previewSource)}" alt="" loading="lazy" decoding="async">`
    : `<span class="split-tile-thumb split-tile-mark" aria-hidden="true">${escapeHtml(plugin.initials)}</span>`;
  const rankLabel = rank?.overall ? `#${rank.overall}` : "—";
  const selected = plugin.id === state.selected;
  return `
    <a class="split-tile${selected ? " is-selected" : ""}" role="option" aria-selected="${selected}" data-split-plugin="${escapeHtml(plugin.id)}" href="plugin.html?id=${encodeURIComponent(plugin.id)}" target="_blank" rel="noopener" draggable="false" aria-label="${escapeHtml(plugin.name)}, rank ${escapeHtml(rankLabel)}. Control Enter opens the plugin page in a background tab">
      ${preview}
      <span class="split-tile-name">${escapeHtml(plugin.name)}</span>
      <span class="split-tile-meta"><span>${escapeHtml(plugin.kind || plugin.category)}</span><b>${escapeHtml(rankLabel)}</b></span>
    </a>`;
}

const splitMetricTooltips = new Map([
  ["hearts", "Hearts — community upvotes on this marketplace"],
  ["copies", "Install copies — how often the install command was copied"],
  ["views", "Views — plugin detail page views on this marketplace"],
  ["stars", "GitHub stars — stars on the plugin repository"],
]);

function splitStatRow(metric, label, icon, rank, value) {
  const total = rank?.total || 0;
  const position = rank?.[metric] || 0;
  const tip = splitMetricTooltips.get(metric) || label;
  const keyMarkup = `<div class="split-stat-key has-control-tooltip"><span class="split-stat-icon">${icon}</span><b>${escapeHtml(formatEngagementCount(value))}</b><span class="sr-only">${label}</span><span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tip)}</span></div>`;
  if (!position) {
    return `
    <div class="split-stat is-unranked" data-split-metric="${metric}">
      ${keyMarkup}
      <div class="split-stat-bar"></div>
      <div class="split-stat-rank">Unranked<small>${total ? `of ${total}` : "no activity yet"}</small></div>
    </div>`;
  }
  const percent = total > 1 ? Math.max(2, Math.round((1 - (position - 1) / (total - 1)) * 100)) : 100;
  const top = Math.max(1, Math.round((position / total) * 100));
  return `
    <div class="split-stat" data-split-metric="${metric}">
      ${keyMarkup}
      <div class="split-stat-bar"><i style="width:${percent}%"></i><em style="left:${percent}%;transform:translateX(-${percent}%)">top ${top}%</em></div>
      <div class="split-stat-rank">#${position}<small>of ${total}</small></div>
    </div>`;
}

function syncSplitTopRank() {
  if (!splitTopRank) return;
  splitTopRank.hidden = !splitView() || !state.engagementEnabled || state.source !== "community";
  splitTopRank.setAttribute("aria-pressed", String(state.sort === "rank"));
}

function renderSplitView(pagePlugins, totalCount = pagePlugins.length, pageState = null) {
  const ranks = catalogRanks();
  if (!pagePlugins.some((plugin) => plugin.id === state.selected)) state.selected = pagePlugins[0]?.id || "";
  splitGrid.innerHTML = pagePlugins.map((plugin) => splitTile(plugin, state.engagementLoaded ? ranks.get(plugin.id) : null)).join("");
  splitGrid.classList.toggle("is-full", pagePlugins.length >= pageSize());
  const rangeStart = pagePlugins.length ? (pageState?.start ?? 0) + 1 : 0;
  const rangeEnd = pagePlugins.length ? rangeStart + pagePlugins.length - 1 : 0;
  splitPanelCount.textContent = !pagePlugins.length
    ? `0 of ${totalCount}`
    : rangeStart === rangeEnd
      ? `${rangeStart} of ${totalCount}`
      : `${rangeStart}–${rangeEnd} of ${totalCount}`;
  syncSplitTopRank();
  if (splitClearFilters) {
    const hasActiveFilter = state.category !== "all"
      || (state.source === "community" && state.compat === "ready")
      || state.terms.length > 0
      || Boolean(state.query.trim())
      || verificationFilters.has(state.sort);
    splitClearFilters.hidden = !hasActiveFilter;
  }
  const tiles = [...splitGrid.querySelectorAll("[data-split-plugin]")];
  const selectTile = (tile, { focus = false, force = false } = {}) => {
    tiles.forEach((other) => {
      const active = other === tile;
      other.classList.toggle("is-selected", active);
      other.setAttribute("aria-selected", String(active));
      other.tabIndex = active ? 0 : -1;
    });
    if (focus) tile.focus({ preventScroll: true });
    if (!force && state.selected === tile.dataset.splitPlugin) return;
    state.selected = tile.dataset.splitPlugin;
    renderSplitSelection();
  };
  tiles.forEach((tile) => {
    tile.tabIndex = tile.dataset.splitPlugin === state.selected ? 0 : -1;
    tile.addEventListener("click", (event) => {
      // Modifier clicks keep the browser's native background-tab behaviour; plain clicks only select.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) {
        selectTile(tile);
        return;
      }
      event.preventDefault();
      selectTile(tile, { focus: true });
    });
  });
  splitGrid.onkeydown = (event) => {
    let index = tiles.indexOf(document.activeElement);
    if (index < 0) {
      if (document.activeElement !== splitGrid) return;
      index = Math.max(0, tiles.findIndex((tile) => tile.dataset.splitPlugin === state.selected));
      if (!(event.key in { ArrowRight: 1, ArrowLeft: 1, ArrowDown: 1, ArrowUp: 1, Home: 1, End: 1, Enter: 1, " ": 1 })) return;
      event.preventDefault();
      selectTile(tiles[index], { focus: true });
      return;
    }
    const columns = splitGridColumns();
    const targets = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index + columns,
      ArrowUp: index - columns,
      Home: 0,
      End: tiles.length - 1,
    };
    if (event.key === "Enter") {
      // Control or Command Enter lets the link open natively in a background tab; plain Enter only selects.
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      selectTile(tiles[index], { focus: true });
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      selectTile(tiles[index], { focus: true });
      return;
    }
    if (event.key === "PageDown" || event.key === "PageUp") {
      const button = event.key === "PageDown" ? nextPage : previousPage;
      if (button.disabled) return;
      event.preventDefault();
      splitFocusPending = true;
      button.click();
      return;
    }
    if (!(event.key in targets)) return;
    event.preventDefault();
    const target = targets[event.key];
    if (target > tiles.length - 1 && !nextPage.disabled && event.key !== "End") {
      splitFocusIndex = event.key === "ArrowDown" ? index % columns : 0;
      nextPage.click();
      return;
    }
    if (target < 0 && !previousPage.disabled && event.key !== "Home") {
      splitFocusIndex = event.key === "ArrowUp" ? -columns + (index % columns) : -1;
      previousPage.click();
      return;
    }
    const next = tiles[Math.max(0, Math.min(tiles.length - 1, target))];
    if (next) selectTile(next, { focus: true });
  };
  splitGrid.tabIndex = tiles.length ? -1 : 0;
  if (splitFocusIndex !== null && tiles.length) {
    const index = splitFocusIndex < 0 ? tiles.length + splitFocusIndex : splitFocusIndex;
    splitFocusIndex = null;
    selectTile(tiles[Math.max(0, Math.min(tiles.length - 1, index))], { focus: true, force: true });
    return;
  }
  if (splitFocusPending) {
    splitFocusPending = false;
    tiles.find((tile) => tile.dataset.splitPlugin === state.selected)?.focus({ preventScroll: true });
  }
  renderSplitSelection();
}

let splitFocusPending = false;
let splitFocusIndex = null;

function splitGridColumns() {
  const columns = getComputedStyle(splitGrid).gridTemplateColumns.split(" ").filter(Boolean).length;
  return Math.max(1, columns);
}

function cardRankLabel(plugin) {
  if (!state.engagementEnabled || !state.engagementLoaded) return "";
  const rank = catalogRanks().get(plugin.id);
  return rank?.overall ? `#${rank.overall}` : "";
}

function refreshCardRanks(root = document) {
  root.querySelectorAll("[data-card-rank]").forEach((element) => {
    const plugin = state.plugins.find((candidate) => candidate.id === element.dataset.cardRank);
    const label = plugin ? cardRankLabel(plugin) : "";
    const valueNode = element.querySelector("[data-card-rank-value]") || element;
    valueNode.textContent = label;
    element.hidden = !label;
  });
}

function refreshSplitRanks() {
  const ranks = catalogRanks();
  splitGrid.querySelectorAll("[data-split-plugin]").forEach((tile) => {
    const rank = state.engagementLoaded ? ranks.get(tile.dataset.splitPlugin) : null;
    const label = tile.querySelector(".split-tile-meta b");
    if (label) label.textContent = rank?.overall ? `#${rank.overall}` : "—";
  });
  const plugin = sourcePlugins().find((candidate) => candidate.id === state.selected);
  if (plugin) renderSplitStats(plugin);
  refreshCardRanks();
}

function renderSplitSelection() {
  const plugin = sourcePlugins().find((candidate) => candidate.id === state.selected);
  if (!plugin) {
    splitCard.innerHTML = "";
    splitStatsBody.innerHTML = "";
    return;
  }
  splitCard.innerHTML = pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) });
  bindCardActions(splitCard);
  setupPreviewFlip(splitCard);
  renderSplitStats(plugin);
}

function renderSplitStats(plugin) {
  const stats = state.engagement[plugin.id] || { views: 0, copies: 0, hearts: 0 };
  const rank = state.engagementLoaded ? catalogRanks().get(plugin.id) : null;
  splitStatsTotal.textContent = `of ${rankedPlugins().length} community plugins`;
  splitStatsBody.innerHTML = !state.engagementEnabled
    ? '<p class="split-stats-empty">Engagement statistics are unavailable here.</p>'
    : plugin.sourceType === "builtin"
      ? '<p class="split-stats-empty">Built-in plugins are not ranked.</p>'
    : !state.engagementLoaded
      ? '<p class="split-stats-empty" aria-busy="true">Loading engagement statistics…</p>'
      : [
      ["hearts", "hearts", '<span class="social-glyph heart-glyph" aria-hidden="true">\uf004</span>'],
      ["copies", "install copies", '<span class="copy-icon engagement-copy-icon" aria-hidden="true"></span>'],
      ["views", "views", '<span class="engagement-glyph" aria-hidden="true">\uf441</span>'],
      ["stars", "repository stars", '<svg class="social-glyph star-glyph" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 .5 8.9 4.6l4.6.6-3.35 3.15L11 13 7 10.75 3 13l.85-4.65L.5 5.2l4.6-.6Z"/></svg>'],
      ].map(([metric, label, icon]) => splitStatRow(metric, label, icon, rank, metric === "stars" ? plugin.stars || 0 : stats[metric])).join("");
  setupControlTooltips(splitStatsBody);
}

function setCatalogView(view) {
  state.view = view === "split" ? "split" : view === "discover" ? "discover" : "cards";
  if (state.view !== "discover") storeCatalogView(state.view);
  viewMode.querySelectorAll("[data-view]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === state.view));
  });
  document.body.classList.toggle("catalog-split-view", splitView());
  document.body.classList.toggle("catalog-discover-view", discoverView());
  if (splitView()) splitFilters.append(categoriesRoot);
  else categoryBar.insertBefore(categoriesRoot, clearFilters);
  syncSplitTopRank();
}

function placeViewDock() {
  document.querySelector("#site-footer")?.before(viewDock);
}

function cancelViewScroll() {
  if (!viewScrollFrame) return;
  window.cancelAnimationFrame(viewScrollFrame);
  viewScrollFrame = 0;
}

function restoreViewScroll(scrollTop) {
  cancelViewScroll();
  window.scrollTo({ top: scrollTop, behavior: "auto" });
  viewScrollFrame = window.requestAnimationFrame(() => {
    viewScrollFrame = window.requestAnimationFrame(() => {
      viewScrollFrame = 0;
      if (state.showAll) window.scrollTo({ top: scrollTop, behavior: "auto" });
    });
  });
}

function searchResultMessage(action) {
  const totalItems = filteredPlugins().length;
  return `${action}. ${totalItems} search result${totalItems === 1 ? "" : "s"}`;
}

function catalogResultMessage(totalItems, pageState) {
  const sourceLabel = state.source === "builtin" ? "built-in" : "community";
  if (totalItems === 0) return `No ${sourceLabel} plugins found`;
  if (state.showAll) return `Showing all ${totalItems} ${sourceLabel} plugin${totalItems === 1 ? "" : "s"}`;
  const shown = Math.min(pageSize(), totalItems - pageState.start);
  return `Showing ${shown} of ${totalItems} ${sourceLabel} plugins, page ${pageState.page} of ${pageState.totalPages}`;
}

function focusCatalogResult() {
  const resultLinks = grid.querySelectorAll(".plugin-card-link");
  const target = state.showAll
    ? resultLinks[pluginsPerPage] || resultLinks[0] || viewDockButton
    : resultLinks[0] || document.querySelector("#empty-reset");
  target?.focus({ preventScroll: true });
}

function catalogControlFocusToken(active) {
  if (active === searchClear) return { type: "search-clear" };
  if (active === compatFilterButton) return { type: "compat" };
  const sourceButton = active?.closest?.("[data-source]");
  if (sourceButton && sourcesRoot.contains(sourceButton)) return { type: "source" };
  const categoryButton = active?.closest?.("[data-category]");
  if (categoryButton && categoriesRoot.contains(categoryButton)) return { type: "category" };
  const termButton = active?.closest?.("[data-search-term]");
  if (!termButton || !searchTerms.contains(termButton)) return null;
  return {
    type: "term",
    key: searchTermKey(state.terms[Number(termButton.dataset.searchTerm)]),
  };
}

function restoreCatalogControlFocus(token) {
  let target = null;
  if (token?.type === "search-clear") {
    target = searchClear.hidden ? search : searchClear;
  } else if (token?.type === "compat") {
    target = compatFilterButton && !compatFilterButton.hidden ? compatFilterButton : null;
  } else if (token?.type === "source") {
    target = [...sourcesRoot.querySelectorAll("[data-source]")]
      .find((button) => button.dataset.source === state.source);
  } else if (token?.type === "category") {
    target = [...categoriesRoot.querySelectorAll("[data-category]")]
      .find((button) => button.dataset.category === state.category);
  } else if (token?.type === "term") {
    target = [...searchTerms.querySelectorAll("[data-search-term]")]
      .find((button) => searchTermKey(state.terms[Number(button.dataset.searchTerm)]) === token.key)
      || search;
  }
  target?.focus({ preventScroll: true });
  return Boolean(target);
}

function splitView() {
  return state.view === "split";
}

function discoverView() {
  return state.view === "discover";
}

function discoverHash(id, seed) {
  let hash = (2166136261 ^ seed) >>> 0;
  const text = String(id || "");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d) >>> 0;
  hash ^= hash >>> 12;
  hash = Math.imul(hash, 0x297a2d39) >>> 0;
  return (hash ^ (hash >>> 15)) >>> 0;
}

let discoverPoolCache = { key: "", value: [] };
let discoverMatchMap = new Map();
let intentIndexCache = { plugins: null, index: null };
const preloadedDiscoverUrls = new Set();

function getIntentIndex() {
  if (intentIndexCache.plugins === state.plugins && intentIndexCache.index) {
    return intentIndexCache.index;
  }
  const community = state.plugins.filter((plugin) => (
    (plugin.sourceType || "community") === "community" && !plugin.placeholder
  ));
  const index = buildIntentIndex(community);
  intentIndexCache = { plugins: state.plugins, index };
  return index;
}

function preloadDiscoverImage(plugin) {
  const url = plugin?.previewImage || plugin?.previewThumbnail;
  if (!url || preloadedDiscoverUrls.has(url)) return;
  preloadedDiscoverUrls.add(url);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
}

function openDiscoverLightbox(src, alt) {
  if (!discoverLightbox || !src || discoverLightbox.open) return;
  const closeButton = document.createElement("button");
  closeButton.className = "lightbox-close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close preview");
  closeButton.textContent = "×";

  const fullImage = document.createElement("img");
  fullImage.className = "lightbox-img";
  fullImage.src = src;
  fullImage.alt = alt || "Plugin preview";
  fullImage.decoding = "async";

  closeButton.addEventListener("click", () => discoverLightbox.close());
  discoverLightbox.replaceChildren(closeButton, fullImage);
  discoverLightbox.showModal();
}

function activeNaturalLanguagePhrase() {
  const draftTerms = parseSearchDraft(state.query);
  const allTerms = [...state.terms, ...draftTerms];
  const rawPhrase = allTerms
    .filter((term) => term.type === "text" || term.type === "fulltext")
    .map((term) => term.value)
    .filter(Boolean)
    .join(" ");
  const constraintTerms = allTerms.filter((term) => term.type !== "text" && term.type !== "fulltext");
  return { rawPhrase, constraintTerms };
}

function smartIntentMatches({ limit = 12, allowShort = false } = {}) {
  if (state.source !== "community") return [];
  const { rawPhrase, constraintTerms } = activeNaturalLanguagePhrase();
  if (!rawPhrase.trim()) return [];
  if (!allowShort && !isNaturalLanguageQuery(rawPhrase)) return [];
  const allowedIds = new Set(
    searchScopePlugins()
      .filter((plugin) => (
        !constraintTerms.length
        || matchesSearchSelection(pluginSearchContext(plugin), { terms: constraintTerms, draftTerms: [] })
      ))
      .map((plugin) => plugin.id),
  );
  if (!allowedIds.size) return [];
  return rankPluginsByIntent(rawPhrase, getIntentIndex(), {
    compatOnly: state.compat === "ready",
    filter: (plugin) => allowedIds.has(plugin.id),
    limit,
  });
}

function availableDiscoverSortOptions() {
  return discoverSortOptions.filter(([value]) => (
    !engagementSorts.has(value) || state.engagementEnabled
  ));
}

function renderDiscoverSortOptions() {
  if (!discoverSortSelect) return;
  const options = availableDiscoverSortOptions();
  const key = options.map(([value]) => value).join(",");
  if (discoverSortSelect.dataset.optionsKey !== key) {
    discoverSortSelect.dataset.optionsKey = key;
    discoverSortSelect.innerHTML = options
      .map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`)
      .join("");
  }
  if (!options.some(([value]) => value === state.discoverSort)) {
    state.discoverSort = "default";
  }
  discoverSortSelect.value = state.discoverSort;
}

function sortDiscoverCandidates(candidates, sortKey) {
  if (sortKey === "stars") {
    return candidates.sort((a, b) => (b.stars || 0) - (a.stars || 0) || textCollator.compare(a.name || "", b.name || ""));
  }
  if (sortKey === "newest") {
    return candidates.sort((a, b) => listingTime(b) - listingTime(a) || (b.stars || 0) - (a.stars || 0));
  }
  if (sortKey === "views" || sortKey === "copies" || sortKey === "hearts") {
    return candidates.sort((a, b) => comparePluginEngagement(a, b, state.engagement, sortKey));
  }
  if (sortKey === "rank") {
    const ranks = state.engagementEnabled ? catalogRanks() : new Map();
    return candidates.sort((a, b) => (
      (ranks.get(a.id)?.overall || Infinity) - (ranks.get(b.id)?.overall || Infinity)
      || (b.stars || 0) - (a.stars || 0)
      || textCollator.compare(a.name || "", b.name || "")
    ));
  }
  return candidates;
}

function discoverPool() {
  const savedKey = state.discoverSavedOnly ? [...state.savedPlugins].sort().join(",") : "";
  const query = state.discoverQuery.trim();
  const key = JSON.stringify([
    state.plugins.length, state.discoverTopic, query, state.discoverSort,
    state.discoverCompatOnly, state.discoverSavedOnly, savedKey, state.discoverSeed, engagementVersion,
  ]);
  if (discoverPoolCache.key === key) return discoverPoolCache.value;
  discoverMatchMap = new Map();
  if (state.discoverSavedOnly) {
    const saved = state.plugins.filter((plugin) => state.savedPlugins.has(plugin.id));
    const value = {
      plugins: saved,
      totalInTopic: saved.length,
      note: `Saved locally · ${saved.length} plugin${saved.length === 1 ? "" : "s"}`,
      isCuratedGems: false,
    };
    discoverPoolCache = { key, value };
    return value;
  }
  if (query) {
    const ranked = rankPluginsByIntent(query, getIntentIndex(), {
      compatOnly: state.discoverCompatOnly,
      limit: 60,
    });
    for (const item of ranked) discoverMatchMap.set(item.plugin.id, item.matched);
    const list = ranked.map((item) => item.plugin);
    const value = {
      plugins: list,
      totalInTopic: list.length,
      note: list.length
        ? `Smart match · ${list.length} closest (up to 60${state.discoverCompatOnly ? ", compatible only" : ""})`
        : "Smart match · 0 results",
      isCuratedGems: false,
    };
    discoverPoolCache = { key, value };
    return value;
  }
  const topic = discoverTopics.find((item) => item.id === state.discoverTopic) || discoverTopics[0];
  let candidates = state.plugins.filter((plugin) => (
    (plugin.sourceType || "community") === "community"
    && !plugin.placeholder
    && topic.matches(plugin)
    && (!state.discoverCompatOnly || plugin.omarchyCompat?.status === "ready")
  ));
  const totalInTopic = candidates.length;
  const sortLabel = availableDiscoverSortOptions().find(([value]) => value === state.discoverSort)?.[1] || "Default";
  let note = "";
  let isCuratedGems = false;

  if (topic.mode === "gems") {
    if (state.engagementEnabled && state.engagementLoaded) {
      const gems = selectHiddenGems(candidates, state.engagement, { limit: 60 });
      isCuratedGems = gems.length > 0;
      candidates = isCuratedGems ? gems : [...candidates].sort((a, b) => comparePluginInstallRate(a, b, state.engagement));
      if (isCuratedGems) {
        if (state.discoverSeed) {
          candidates.sort((a, b) => discoverHash(a.id, state.discoverSeed) - discoverHash(b.id, state.discoverSeed));
          note = `Shuffled · ${candidates.length} curated Hidden Gems (of ${totalInTopic})`;
        } else if (state.discoverSort !== "default") {
          sortDiscoverCandidates(candidates, state.discoverSort);
          note = `${candidates.length} curated Hidden Gems (of ${totalInTopic}) · ${sortLabel}`;
        } else {
          note = `Curated ${candidates.length} of ${totalInTopic} · high install rate, fewer views (up to 60)`;
        }
      } else if (state.discoverSeed) {
        candidates.sort((a, b) => discoverHash(a.id, state.discoverSeed) - discoverHash(b.id, state.discoverSeed));
        note = `Shuffled · all ${candidates.length} plugins (no Hidden Gems matched criteria)`;
      } else if (state.discoverSort !== "default") {
        sortDiscoverCandidates(candidates, state.discoverSort);
        note = `All ${candidates.length} plugins · ${sortLabel} (no Hidden Gems matched criteria)`;
      } else {
        note = `All ${candidates.length} plugins · sorted by install rate (no Hidden Gems matched criteria)`;
      }
    } else {
      if (state.discoverSeed) {
        candidates.sort((a, b) => discoverHash(a.id, state.discoverSeed) - discoverHash(b.id, state.discoverSeed));
        note = `Shuffled · all ${candidates.length} plugins (engagement stats unavailable)`;
      } else if (state.discoverSort !== "default") {
        sortDiscoverCandidates(candidates, state.discoverSort);
        note = `All ${candidates.length} plugins · ${sortLabel} (engagement stats unavailable)`;
      } else {
        candidates.sort((a, b) => (b.stars || 0) - (a.stars || 0) || textCollator.compare(a.name || "", b.name || ""));
        note = `All ${candidates.length} plugins · sorted by stars (engagement stats unavailable)`;
      }
    }
  } else if (state.discoverSeed) {
    const seed = state.discoverSeed;
    candidates.sort((a, b) => discoverHash(a.id, seed) - discoverHash(b.id, seed));
    note = `Shuffled · all ${candidates.length} ${state.discoverCompatOnly ? "compatible " : ""}plugins in ${topic.label}`;
  } else if (state.discoverSort !== "default") {
    sortDiscoverCandidates(candidates, state.discoverSort);
    note = `All ${candidates.length} ${state.discoverCompatOnly ? "compatible " : ""}plugins · ${sortLabel}`;
  } else if (topic.mode === "fresh") {
    candidates.sort((a, b) => {
      const tierA = (a.previewImage || a.previewThumbnail) ? 0 : 1;
      const tierB = (b.previewImage || b.previewThumbnail) ? 0 : 1;
      if (tierA !== tierB) return tierA - tierB;
      return listingTime(b) - listingTime(a) || (b.stars || 0) - (a.stars || 0);
    });
    note = `All ${candidates.length} ${state.discoverCompatOnly ? "compatible " : ""}plugins · newest first (previews first)`;
  } else {
    const ranks = state.engagementEnabled ? catalogRanks() : new Map();
    candidates.sort((a, b) => {
      const tierA = (a.previewImage || a.previewThumbnail) ? 0 : 1;
      const tierB = (b.previewImage || b.previewThumbnail) ? 0 : 1;
      if (tierA !== tierB) return tierA - tierB;
      const rankA = ranks.get(a.id)?.overall || Infinity;
      const rankB = ranks.get(b.id)?.overall || Infinity;
      if (rankA !== rankB) return rankA - rankB;
      return (b.stars || 0) - (a.stars || 0) || textCollator.compare(a.name || "", b.name || "");
    });
    note = `All ${candidates.length} ${state.discoverCompatOnly ? "compatible " : ""}plugins · ranked (previews first)`;
  }
  const value = { plugins: candidates, totalInTopic, note, isCuratedGems };
  discoverPoolCache = { key, value };
  return value;
}

function toggleSavedPlugin(pluginId) {
  if (!pluginId) return false;
  let saved;
  if (state.savedPlugins.has(pluginId)) {
    state.savedPlugins.delete(pluginId);
    saved = false;
  } else {
    state.savedPlugins.add(pluginId);
    saved = true;
  }
  persistSavedPlugins(state.savedPlugins);
  if (state.discoverSavedOnly && state.savedPlugins.size === 0) {
    state.discoverSavedOnly = false;
    state.discoverIndex = 0;
  }
  return saved;
}

function renderDiscoverView({ focusTarget = "", resolvedPool = null } = {}) {
  if (!discoverRoot || !discoverStage || !discoverTopicsRoot) return;
  const activeBefore = document.activeElement;
  const hadSaveFocus = Boolean(activeBefore?.matches?.("[data-discover-save]"));
  const hadExampleFocus = Boolean(discoverAskExamples?.contains(activeBefore));
  const hasAskQuery = Boolean(state.discoverQuery.trim()) && !state.discoverSavedOnly;
  if (discoverAskInput && discoverAskInput.value !== state.discoverQuery) {
    discoverAskInput.value = state.discoverQuery;
  }
  if (discoverAskClear) discoverAskClear.hidden = !state.discoverQuery.trim();
  if (discoverTopicsRoot.children.length !== discoverTopics.length) {
    discoverTopicsRoot.innerHTML = discoverTopics.map((topic) => (
      `<button class="discover-topic has-control-tooltip" type="button" data-discover-topic="${escapeHtml(topic.id)}" aria-pressed="false"><span>${escapeHtml(topic.label)}</span><span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(topic.tooltip)}</span></button>`
    )).join("");
  }
  discoverTopicsRoot.querySelectorAll("[data-discover-topic]").forEach((button) => {
    const active = !state.discoverSavedOnly && !hasAskQuery && state.discoverTopic === button.dataset.discoverTopic;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  renderDiscoverSortOptions();
  const resolved = resolvedPool || discoverPool();
  const pool = resolved.plugins;
  if (discoverSortSelect) {
    const sortDisabled = state.discoverSavedOnly || hasAskQuery;
    discoverSortSelect.disabled = sortDisabled;
    const sortWrap = discoverSortSelect.closest(".discover-sort-control");
    sortWrap?.classList.toggle("is-disabled", sortDisabled);
    const sortTip = sortWrap?.querySelector("[data-discover-sort-tooltip]");
    if (sortTip) {
      const inCuratedGems = Boolean(resolved.isCuratedGems);
      sortTip.textContent = state.discoverSavedOnly
        ? "Sort is unavailable in Saved view"
        : hasAskQuery
          ? "Smart match ranks results by relevance"
          : inCuratedGems
            ? (state.discoverSort === "default"
              ? "Reorder the curated Hidden Gems (choose Stars, Copies, or Newest)"
              : "Curated Hidden Gems sorted by your selected metric")
            : state.discoverSort === "default"
              ? "Sort all matching plugins (choose Stars, Copies, or Newest to disable previews-first ordering)"
              : "Sorted strictly by your selected metric across all matching plugins";
    }
  }
  if (discoverCompatBtn) {
    const communityAll = state.plugins.filter((plugin) => (
      (plugin.sourceType || "community") === "community" && !plugin.placeholder
    ));
    const readyCount = communityAll.filter((plugin) => plugin.omarchyCompat?.status === "ready").length;
    discoverCompatBtn.classList.toggle("active", state.discoverCompatOnly && !state.discoverSavedOnly);
    discoverCompatBtn.setAttribute("aria-pressed", String(state.discoverCompatOnly && !state.discoverSavedOnly));
    discoverCompatBtn.hidden = false;
    if (state.discoverSavedOnly) discoverCompatBtn.setAttribute("aria-disabled", "true");
    else discoverCompatBtn.removeAttribute("aria-disabled");
    const compatTip = discoverCompatBtn.querySelector("[data-discover-compat-tooltip]");
    if (compatTip) {
      compatTip.textContent = state.discoverSavedOnly
        ? "Saved view shows all your saved plugins"
        : `Show only Omarchy 4.5 / 4.6+ compatible plugins (${readyCount} of ${communityAll.length})`;
    }
  }
  if (discoverSavedTab && discoverSavedCount) {
    const savedTotal = state.savedPlugins.size;
    discoverSavedTab.hidden = false;
    if (savedTotal === 0 && !state.discoverSavedOnly) discoverSavedTab.setAttribute("aria-disabled", "true");
    else discoverSavedTab.removeAttribute("aria-disabled");
    discoverSavedTab.classList.toggle("active", state.discoverSavedOnly);
    discoverSavedTab.setAttribute("aria-pressed", String(state.discoverSavedOnly));
    discoverSavedCount.textContent = String(savedTotal);
    if (discoverSavedClear) discoverSavedClear.hidden = savedTotal === 0;
  }
  setupControlTooltips(discoverRoot);

  const shuffleUnavailable = pool.length <= 1 || state.discoverSavedOnly || hasAskQuery;
  if (discoverShuffle) {
    discoverShuffle.classList.toggle("active", Boolean(state.discoverSeed) && !shuffleUnavailable);
    discoverShuffle.setAttribute("aria-pressed", String(Boolean(state.discoverSeed) && !shuffleUnavailable));
    discoverShuffle.hidden = false;
    if (shuffleUnavailable) discoverShuffle.setAttribute("aria-disabled", "true");
    else discoverShuffle.removeAttribute("aria-disabled");
    const shuffleTip = discoverShuffle.querySelector("[data-discover-shuffle-tooltip]");
    if (shuffleTip) {
      shuffleTip.textContent = state.discoverSavedOnly
        ? "Shuffle is unavailable in Saved view"
        : hasAskQuery
          ? "Shuffle is unavailable while Smart match ranks by relevance"
          : pool.length <= 1
            ? "Need at least 2 plugins to shuffle"
            : state.discoverSeed
              ? "Shuffled — click again for a new order, or pick a topic/sort to restore order"
              : "Randomize the order of this topic (press R)";
    }
  }
  if (discoverPoolNote) {
    discoverPoolNote.textContent = resolved.note;
  }
  if (discoverAskExamples) {
    if (hasAskQuery) {
      const refinements = buildDiscoverRefinements(state.discoverQuery, pool);
      if (refinements.length) {
        discoverAskExamples.innerHTML = `<span>Refine:</span>${refinements.map((term) => (
          `<button type="button" data-discover-refine="${escapeHtml(term)}">+ ${escapeHtml(displayTaxonomyTag(term))}</button>`
        )).join("")}`;
      } else {
        discoverAskExamples.innerHTML = `<span>Matches:</span><span class="discover-examples-note">${pool.length} plugin${pool.length === 1 ? "" : "s"} found</span>`;
      }
    } else {
      const examples = discoverTopicExamples[state.discoverTopic] || discoverTopicExamples.top;
      discoverAskExamples.innerHTML = `<span>Try:</span>${examples.map(([label, query]) => (
        `<button type="button" data-discover-example="${escapeHtml(query)}">${escapeHtml(label)}</button>`
      )).join("")}`;
    }
    discoverAskExamples.hidden = false;
  }
  if (!pool.length) {
    discoverCounter.textContent = "0 plugins";
    const emptyTitle = state.discoverSavedOnly
      ? "No saved plugins yet"
      : hasAskQuery
        ? "No close matches for that description"
        : "No plugins match this topic";
    const emptyHint = state.discoverSavedOnly
      ? "Use + Save while browsing to collect plugins you want to compare."
      : hasAskQuery && state.discoverCompatOnly
        ? "Try disabling “Compatible” — some matching plugins may just need a quick Qt 6.12 update."
        : "Try simpler keywords or pick one of the topics above.";
    discoverStage.innerHTML = `<div class="discover-empty"><h3>${escapeHtml(emptyTitle)}</h3><p>${escapeHtml(emptyHint)}</p></div>`;
    discoverStrip.innerHTML = "";
    discoverPrev.disabled = true;
    discoverNext.disabled = true;
    return;
  }
  const total = pool.length;
  state.discoverIndex = ((state.discoverIndex % total) + total) % total;
  const plugin = pool[state.discoverIndex];
  discoverCounter.textContent = `${state.discoverIndex + 1} / ${total}`;
  discoverPrev.disabled = total <= 1;
  discoverNext.disabled = total <= 1;

  // Preload next 2 images for instant flicker-free browsing
  if (total > 1) preloadDiscoverImage(pool[(state.discoverIndex + 1) % total]);
  if (total > 2) preloadDiscoverImage(pool[(state.discoverIndex + 2) % total]);

  const detailHref = `plugin.html?id=${encodeURIComponent(plugin.id)}`;
  const previewSrc = plugin.previewImage || plugin.previewThumbnail || "";
  const preview = previewSrc
    ? `<button class="discover-media discover-media-zoom" type="button" data-discover-zoom="${escapeHtml(previewSrc)}" aria-label="${escapeHtml(`Zoom ${plugin.name} screenshot`)}">
         <img src="${escapeHtml(previewSrc)}" alt="${escapeHtml(plugin.name)} preview" decoding="async">
         <span class="discover-zoom-hint" aria-hidden="true">Zoom</span>
       </button>`
    : `<a class="discover-media" href="${escapeHtml(detailHref)}" aria-label="${escapeHtml(`Open ${plugin.name} details`)}">
         <span class="discover-stage-mark" aria-hidden="true">${escapeHtml(plugin.initials || plugin.name?.slice(0, 2) || "OP")}</span>
       </a>`;
  const activityState = activityBadge(plugin, { show: true });
  const compatState = compatBadge(plugin);
  const verificationState = verificationBadge(plugin);
  const cardStates = activityState || compatState || verificationState
    ? `<div class="card-status-line discover-status-line">${activityState}${compatState}${verificationState}</div>`
    : "";
  const { stars, heart, rankLine } = cardBadges(plugin);
  const socialCluster = stars || heart || rankLine
    ? `<div class="discover-social">${stars}${heart}${rankLine}</div>`
    : "";
  const engagementHtml = pluginEngagement(plugin);
  const isSaved = state.savedPlugins.has(plugin.id);
  const tags = (plugin.tags || []).slice(0, 5).map((tag) => {
    const label = displayTaxonomyTag(tag);
    const tip = taxonomyTagTooltip(tag);
    return `<a class="discover-tag has-control-tooltip" href="index.html?${escapeHtml(new URLSearchParams({ tag }).toString())}#catalog" aria-label="${escapeHtml(`Browse ${label} plugins. ${tip}`)}">${escapeHtml(label)}<span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(tip)}</span></a>`;
  }).join("");
  const unavailableLabel = plugin.upstreamCheckStatus === "failed" ? "Unavailable" : "Manual";
  const unavailableTip = plugin.upstreamCheckStatus === "failed"
    ? "Automatic install unavailable — latest upstream check failed"
    : "Manual setup required — open plugin for instructions";
  const copyAction = plugin.installAvailable && plugin.installCommand
    ? `<button class="button market-secondary discover-copy-btn" type="button" data-discover-copy="${escapeHtml(plugin.id)}" data-copy-command="${escapeHtml(plugin.installCommand)}" data-plugin-id="${escapeHtml(plugin.id)}"><span data-copy-label>Copy install</span></button>`
    : `<span class="discover-manual-chip has-control-tooltip">${escapeHtml(unavailableLabel)}<span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(unavailableTip)}</span></span>`;
  const sourceUrl = plugin.sourceUrl || plugin.repo || "";
  const safeSourceUrl = /^https?:\/\//i.test(sourceUrl) ? sourceUrl : "";
  const xShareUrl = pluginShareIntentUrl(plugin);
  const xShareAction = `<a class="button market-secondary discover-icon-btn has-control-tooltip" href="${escapeHtml(xShareUrl)}" target="_blank" rel="noreferrer" aria-label="Share ${escapeHtml(plugin.name)} on X">${xMarkIcon("x-share-icon")}<span class="control-tooltip" role="tooltip" aria-hidden="true">Share on X</span></a>`;
  const sourceAction = safeSourceUrl
    ? `<a class="button market-secondary discover-icon-btn has-control-tooltip" href="${escapeHtml(safeSourceUrl)}" target="_blank" rel="noreferrer" aria-label="View ${escapeHtml(plugin.name)} source on GitHub"><svg class="discover-github-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .2a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.42 7.42 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8.01 8.01 0 0 0 8 .2Z"/></svg><span class="control-tooltip" role="tooltip" aria-hidden="true">View source on GitHub</span></a>`
    : "";
  const iconActions = `<div class="discover-icon-actions">${xShareAction}${sourceAction}</div>`;
  const matchedTerms = discoverMatchMap.get(plugin.id) || [];
  const matchReason = matchedTerms.length
    ? `<div class="discover-match-reason"><span>Matches</span>${matchedTerms.map((term) => `<code>${escapeHtml(term)}</code>`).join("")}</div>`
    : "";
  const ageMeta = listingAgeLabel(plugin);
  const publisher = publisherLogin(plugin);
  const discoverAuthor = publisher && !plugin.builtIn
    ? `<span class="plugin-author">by <button type="button" data-author="${escapeHtml(publisher)}" aria-label="Show all plugins by @${escapeHtml(publisher)}">@${escapeHtml(publisher)}</button></span>`
    : escapeHtml(plugin.author ? `by ${plugin.author}` : "");

  discoverStage.innerHTML = `
    <article class="discover-card" data-card-plugin="${escapeHtml(plugin.id)}" style="--card-accent:${accentColor(plugin.accent)}">
      ${preview}
      <div class="discover-info">
        <div class="discover-eyebrow-row">
          <span class="discover-category">${escapeHtml(plugin.category || "Plugin")}</span>
          ${socialCluster}
        </div>
        <h3 class="discover-title"><a href="${escapeHtml(detailHref)}">${escapeHtml(plugin.name)}</a></h3>
        <p class="discover-author">${discoverAuthor}${plugin.kind ? ` · ${escapeHtml(plugin.kind)}` : ""}${ageMeta ? ` · ${escapeHtml(ageMeta)}` : ""}</p>
        ${matchReason}
        <p class="discover-desc">${escapeHtml(plugin.description || "")}</p>
        ${cardStates}
        <div class="discover-meta-row">
          ${tags ? `<div class="discover-tags">${tags}</div>` : ""}
          ${engagementHtml ? `<div class="discover-engagement">${engagementHtml}</div>` : ""}
        </div>
        <div class="discover-actions">
          <a class="button market-primary" href="${escapeHtml(detailHref)}">Open plugin →</a>
          <button class="button market-secondary discover-save-btn${isSaved ? " is-saved" : ""}" type="button" data-discover-save="${escapeHtml(plugin.id)}" aria-pressed="${isSaved}">${isSaved ? "Saved" : "+ Save"}</button>
          ${copyAction}
          ${iconActions}
        </div>
      </div>
    </article>`;

  bindCardActions(discoverStage);
  discoverStage.querySelector("[data-discover-zoom]")?.addEventListener("click", (event) => {
    openDiscoverLightbox(event.currentTarget.dataset.discoverZoom, `${plugin.name} desktop preview`);
  });
  discoverStage.querySelector("[data-discover-save]")?.addEventListener("click", () => {
    const nowSaved = toggleSavedPlugin(plugin.id);
    showToast(nowSaved ? `Saved ${plugin.name}.` : `Removed ${plugin.name} from saved.`);
    renderDiscoverView({ focusTarget: "save" });
  });

  if (focusTarget === "save" || hadSaveFocus) {
    (discoverStage.querySelector("[data-discover-save]") || discoverSavedTab)?.focus({ preventScroll: true });
  } else if (focusTarget === "title") {
    discoverStage.querySelector(".discover-title a")?.focus({ preventScroll: true });
  } else if (hadExampleFocus) {
    discoverAskInput?.focus({ preventScroll: true });
  }

  const upcomingCount = Math.min(5, Math.max(0, total - 1));
  const upcoming = [];
  for (let offset = 1; offset <= upcomingCount; offset += 1) {
    const idx = (state.discoverIndex + offset) % total;
    upcoming.push({ idx, item: pool[idx] });
  }
  discoverStrip.innerHTML = upcoming.length
    ? upcoming.map(({ idx, item }) => {
        const thumb = item.previewThumbnail || item.previewImage || "";
        const media = thumb
          ? `<img src="${escapeHtml(thumb)}" alt="" loading="lazy" decoding="async">`
          : `<span class="discover-mini-mark" aria-hidden="true">${escapeHtml(item.initials || item.name?.slice(0, 2) || "OP")}</span>`;
        return `<button class="discover-mini" type="button" data-discover-jump="${idx}">
          <span class="discover-mini-media">${media}</span>
          <span class="discover-mini-name">${escapeHtml(item.name)}</span>
          <span class="discover-mini-author">${escapeHtml(item.author ? `@${item.author}` : item.category || "")}</span>
        </button>`;
      }).join("")
    : `<div class="discover-strip-empty">${state.discoverSavedOnly ? "Save more plugins while browsing to compare them here." : "No additional plugins in this view."}</div>`;
}

function pageSize() {
  return splitView() ? splitViewPageSize(splitGrid.clientWidth, { rows: splitViewRows }) : pluginsPerPage;
}

function cancelPageBatchRender() {
  if (!pageRenderFrame) return;
  window.cancelAnimationFrame(pageRenderFrame);
  pageRenderFrame = 0;
}

function renderCardGridChunked(plugins) {
  cancelPageBatchRender();
  const initialBatchSize = 12;
  if (plugins.length <= initialBatchSize || window.scrollY > 360) {
    grid.innerHTML = plugins.map((plugin) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) })).join("");
    bindCardActions(grid);
    setupPreviewFlip(grid);
    return;
  }
  grid.innerHTML = plugins.slice(0, initialBatchSize)
    .map((plugin) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) }))
    .join("");
  bindCardActions(grid);
  setupPreviewFlip(grid);
  let rendered = initialBatchSize;
  const appendNext = () => {
    pageRenderFrame = 0;
    const end = Math.min(plugins.length, rendered + initialBatchSize);
    const fragment = document.createElement("template");
    fragment.innerHTML = plugins.slice(rendered, end)
      .map((plugin) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) }))
      .join("");
    bindCardActions(fragment.content);
    grid.append(fragment.content);
    rendered = end;
    if (rendered < plugins.length) {
      pageRenderFrame = window.requestAnimationFrame(appendNext);
    }
  };
  pageRenderFrame = window.requestAnimationFrame(appendNext);
}

function showAllStateKey() {
  return JSON.stringify([state.source, state.category, state.sort, state.compat, state.query, state.terms]);
}

function render({
  historyMode = "replace",
  announce = false,
  preserveShowAllRange = false,
  ensurePluginId = "",
} = {}) {
  hasRenderedCatalog = true;
  cancelViewScroll();
  cancelPageBatchRender();
  if (splitView()) state.showAll = false;
  const visible = filteredPlugins();
  const pageState = paginationState(visible.length, state.page, pageSize());
  state.page = state.showAll ? 1 : pageState.page;
  const pagePlugins = state.showAll
    ? visible
    : visible.slice(pageState.start, pageState.end);
  const categoryPlugins = sourcePlugins().filter((plugin) => matchesCatalogFilter(plugin));
  const hasSearch = state.terms.length > 0 || Boolean(state.query.trim());
  const hasResultFilter = hasSearch || verificationFilters.has(state.sort) || (state.source === "community" && state.compat === "ready");
  const authorTerm = state.terms.find((term) => term.type === "author");
  catalogTitle.textContent = authorTerm ? `plugins by @${authorTerm.value}` : "browse all plugins";
  count.textContent = hasResultFilter
    ? `${visible.length} of ${categoryPlugins.length}`
    : String(categoryPlugins.length);
  const showAuthors = state.source === "community" && state.category === "all" && !hasResultFilter;
  pluginAuthors.hidden = !showAuthors;
  if (showAuthors) {
    pluginAuthorCount.textContent = String(catalogAuthorCount(categoryPlugins));
  }
  countLabel.textContent = state.category === "all"
    ? (state.source === "builtin" ? "built-in plugins" : "community plugins")
    : `${state.source === "builtin" ? "built-in plugins" : "plugins"} in ${catalogFilterLabel(state.category)}`;
  if (discoverView()) {
    grid.innerHTML = "";
    showAllVisible = [];
    showAllRendered = 0;
    showAllQueryKey = "";
    if (loadSentinel) loadSentinel.hidden = true;
    catalogTitle.textContent = "discover plugins";
    const resolvedPool = discoverPool();
    const pool = resolvedPool.plugins;
    const isCuratedSubset = Boolean(resolvedPool.isCuratedGems);
    count.textContent = isCuratedSubset && pool.length < resolvedPool.totalInTopic
      ? `${pool.length} of ${resolvedPool.totalInTopic}`
      : String(pool.length);
    countLabel.textContent = state.discoverSavedOnly
      ? `saved plugin${pool.length === 1 ? "" : "s"}`
      : state.discoverQuery.trim()
        ? `smart match${pool.length === 1 ? "" : "es"}`
        : isCuratedSubset
          ? "hidden gems"
          : state.discoverCompatOnly
            ? "compatible plugins to explore"
            : "community plugins to explore";
    pluginAuthors.hidden = true;
    grid.hidden = true;
    splitRoot.hidden = true;
    empty.hidden = true;
    if (intentFallback) intentFallback.hidden = true;
    if (discoverRoot) {
      discoverRoot.hidden = false;
      renderDiscoverView({ resolvedPool });
    }
    renderPagination(0, pageState);
    placeViewDock();
    updateUrl(historyMode);
    if (announce) catalogResultStatus.textContent = `Discover view: ${pool.length} plugin${pool.length === 1 ? "" : "s"} available.`;
    return;
  }
  if (discoverRoot) discoverRoot.hidden = true;
  if (splitView()) {
    grid.innerHTML = "";
    showAllVisible = [];
    showAllRendered = 0;
    showAllQueryKey = "";
    if (loadSentinel) loadSentinel.hidden = true;
    renderSplitView(pagePlugins, visible.length, pageState);
  } else if (state.showAll) {
    const nextKey = showAllStateKey();
    const keepRange = (preserveShowAllRange || showAllQueryKey === nextKey) && showAllRendered > 0;
    let initialCount = keepRange
      ? Math.min(visible.length, Math.max(showAllBatchSize, showAllRendered))
      : Math.min(showAllBatchSize, visible.length);
    if (ensurePluginId) {
      const ensuredIndex = visible.findIndex((plugin) => plugin.id === ensurePluginId);
      if (ensuredIndex >= initialCount) {
        initialCount = Math.min(visible.length, ensuredIndex + 1);
      }
    }
    showAllQueryKey = nextKey;
    showAllVisible = visible;
    const initialBatch = visible.slice(0, initialCount);
    grid.innerHTML = initialBatch
      .map((plugin) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) }))
      .join("");
    showAllRendered = initialCount;
    bindCardActions(grid);
    setupPreviewFlip(grid);
    if (loadSentinel) loadSentinel.hidden = showAllRendered >= showAllVisible.length;
  } else {
    showAllVisible = [];
    showAllRendered = 0;
    showAllQueryKey = "";
    if (loadSentinel) loadSentinel.hidden = true;
    renderCardGridChunked(pagePlugins);
  }
  grid.hidden = visible.length === 0 || splitView();
  splitRoot.hidden = visible.length === 0 || !splitView();
  let showingIntentFallback = false;
  if (visible.length === 0 && state.source === "community" && intentFallback && intentFallbackGrid) {
    const smartMatches = smartIntentMatches({ limit: 12 });
    if (smartMatches.length) {
      showingIntentFallback = true;
      intentFallback.hidden = false;
      intentFallbackSummary.textContent = `No exact phrase match — showing ${smartMatches.length} closest plugins for your description.`;
      intentFallbackGrid.innerHTML = smartMatches
        .map(({ plugin }) => pluginCard(plugin, { showNew: true, previewBack: cardPreviewBack(plugin) }))
        .join("");
      bindCardActions(intentFallbackGrid);
      setupPreviewFlip(intentFallbackGrid);
    }
  }
  if (intentFallback && !showingIntentFallback) {
    intentFallback.hidden = true;
    intentFallbackGrid.innerHTML = "";
  }
  empty.hidden = visible.length !== 0 || showingIntentFallback;
  renderPagination(visible.length, pageState);
  placeViewDock();
  updateUrl(historyMode);
  if (announce) catalogResultStatus.textContent = catalogResultMessage(visible.length, pageState);
}

function renderCompatFilter() {
  if (!compatFilterButton) return;
  const readyCount = state.plugins.filter((plugin) => (
    (plugin.sourceType || "community") === "community" && plugin.omarchyCompat?.status === "ready"
  )).length;
  const visible = state.source === "community" && readyCount > 0;
  compatFilterButton.hidden = !visible;
  if (!visible) return;
  const active = state.compat === "ready";
  compatFilterButton.classList.toggle("active", active);
  compatFilterButton.setAttribute("aria-pressed", String(active));
  compatFilterButton.setAttribute("aria-label", `Show only plugins compatible with current Omarchy (${readyCount} community plugins)`);
  compatFilterButton.innerHTML = `<span class="compat-check" aria-hidden="true"></span><span>Compatible only</span><span>${readyCount}</span>`;
}

function renderSourceFilters() {
  const totals = {
    community: state.plugins.filter((plugin) => (plugin.sourceType || "community") === "community").length,
    builtin: state.plugins.filter((plugin) => plugin.sourceType === "builtin").length
  };

  sourcesRoot.innerHTML = [
    ["community", "Community"],
    ["builtin", "Built-in"]
  ].map(([source, label]) => `
    <button class="source-button${state.source === source ? " active" : ""}" type="button" data-source="${source}" aria-pressed="${state.source === source}">
      <span>${label}</span><span>${totals[source]}</span>
    </button>`).join("");

  sourcesRoot.querySelectorAll("[data-source]").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.source === state.source) return;
      state.source = button.dataset.source;
      const removedAuthorTerms = state.source === "builtin"
        ? state.terms.filter((term) => term.type === "author")
        : [];
      const authorFreeDraft = state.source === "builtin"
        ? removeSearchTermTypeFromDraft(state.query, "author")
        : state.query;
      const removedAuthorDraft = authorFreeDraft !== normalizeSearchTerm(state.query);
      if (state.source === "builtin") {
        state.terms = state.terms.filter((term) => term.type !== "author");
        state.query = authorFreeDraft;
        search.value = state.query;
        state.compat = "all";
      }
      state.category = "all";
      state.sort = sourceDefaultSort();
      state.page = 1;
      closeSearchSuggestions();
      renderSearchTerms();
      renderSourceFilters();
      renderSortOptions();
      renderCategories();
      const removedAuthorSearch = removedAuthorTerms.length || removedAuthorDraft;
      render({ announce: !removedAuthorSearch });
      if (removedAuthorSearch) {
        searchSuggestionStatus.textContent = searchResultMessage(
          "Removed author search terms because they are unavailable for built-in plugins",
        );
      }
    });
  });

  renderCompatFilter();
}

function renderSortOptions() {
  const options = availableSortOptions();
  sort.innerHTML = options
    .map(([value, label]) => `<option value="${value}">${label}</option>`)
    .join("");
  if (!options.some(([value]) => value === state.sort)) state.sort = sourceDefaultSort();
  sort.value = state.sort;
}

function categoryScopePlugins() {
  const plugins = sourcePlugins();
  if (state.source !== "community" || state.compat !== "ready") return plugins;
  return plugins.filter((plugin) => matchesOmarchyCompat(plugin, state.compat));
}

async function computeCategoryFiltersAsync(plugins, yieldFrame) {
  const expectedSource = state.source;
  const expectedCompat = state.compat;
  const expectedPlugins = state.plugins;
  if (
    categoryCountsCache.source === expectedSource
    && categoryCountsCache.compat === expectedCompat
    && categoryCountsCache.plugins === expectedPlugins
  ) {
    return categoryCountsCache.filters;
  }
  const categoryTotals = catalogCategoryTotals(plugins);
  const tagCounts = new Map(taxonomyFilterTags.map((tag) => [tag, 0]));
  const taxonomyCounts = taxonomyCatalogFilters.map(() => 0);
  const chunkSize = 1500;
  for (let i = 0; i < plugins.length; i += 1) {
    const plugin = plugins[i];
    const tags = plugin.tags;
    if (Array.isArray(tags)) {
      for (let t = 0; t < tags.length; t += 1) {
        const tag = tags[t];
        if (tagCounts.has(tag)) tagCounts.set(tag, tagCounts.get(tag) + 1);
      }
    }
    for (let f = 0; f < taxonomyCatalogFilters.length; f += 1) {
      if (taxonomyCatalogFilters[f][1](plugin)) taxonomyCounts[f] += 1;
    }
    if (yieldFrame && i > 0 && i % chunkSize === 0) {
      await yieldFrame();
      if (
        state.source !== expectedSource
        || state.compat !== expectedCompat
        || state.plugins !== expectedPlugins
      ) return null;
    }
  }
  if (
    state.source !== expectedSource
    || state.compat !== expectedCompat
    || state.plugins !== expectedPlugins
  ) return null;
  const categoryFilters = [...categoryTotals.entries()]
    .filter(([value]) => !taxonomyCatalogFilterNames.has(value))
    .sort(([a], [b]) => textCollator.compare(a, b))
    .map(([value, total]) => ({ value, label: value, total }));
  const tagFilters = taxonomyFilterTags
    .map((tag) => ({
      value: `tag:${tag}`,
      label: displayTaxonomyTag(tag),
      total: tagCounts.get(tag) || 0,
    }))
    .filter(({ total }) => total > 0);
  const taxonomyFilters = taxonomyCatalogFilters
    .map(([value], index) => ({
      value,
      label: value,
      total: taxonomyCounts[index],
    }))
    .filter(({ total }) => total > 0);
  const filters = [
    { value: "all", label: allCategoryLabel(), total: plugins.length },
    ...categoryFilters,
    ...tagFilters,
    ...taxonomyFilters,
  ];
  categoryCountsCache = { source: expectedSource, compat: expectedCompat, plugins: expectedPlugins, filters };
  return filters;
}

function computeCategoryFilters(plugins) {
  if (
    categoryCountsCache.source === state.source
    && categoryCountsCache.compat === state.compat
    && categoryCountsCache.plugins === state.plugins
  ) {
    return categoryCountsCache.filters;
  }
  const categoryTotals = catalogCategoryTotals(plugins);
  const tagCounts = new Map(taxonomyFilterTags.map((tag) => [tag, 0]));
  const taxonomyCounts = taxonomyCatalogFilters.map(() => 0);
  for (let i = 0; i < plugins.length; i += 1) {
    const plugin = plugins[i];
    const tags = plugin.tags;
    if (Array.isArray(tags)) {
      for (let t = 0; t < tags.length; t += 1) {
        const tag = tags[t];
        if (tagCounts.has(tag)) tagCounts.set(tag, tagCounts.get(tag) + 1);
      }
    }
    for (let f = 0; f < taxonomyCatalogFilters.length; f += 1) {
      if (taxonomyCatalogFilters[f][1](plugin)) taxonomyCounts[f] += 1;
    }
  }
  const categoryFilters = [...categoryTotals.entries()]
    .filter(([value]) => !taxonomyCatalogFilterNames.has(value))
    .sort(([a], [b]) => textCollator.compare(a, b))
    .map(([value, total]) => ({ value, label: value, total }));
  const tagFilters = taxonomyFilterTags
    .map((tag) => ({
      value: `tag:${tag}`,
      label: displayTaxonomyTag(tag),
      total: tagCounts.get(tag) || 0,
    }))
    .filter(({ total }) => total > 0);
  const taxonomyFilters = taxonomyCatalogFilters
    .map(([value], index) => ({
      value,
      label: value,
      total: taxonomyCounts[index],
    }))
    .filter(({ total }) => total > 0);
  const filters = [
    { value: "all", label: allCategoryLabel(), total: plugins.length },
    ...categoryFilters,
    ...tagFilters,
    ...taxonomyFilters,
  ];
  categoryCountsCache = { source: state.source, compat: state.compat, plugins: state.plugins, filters };
  return filters;
}

function renderCategories() {
  const plugins = categoryScopePlugins();
  const filters = computeCategoryFilters(plugins);

  categoriesRoot.innerHTML = filters.map(({ value, label, total }) => `
    <button class="category-button${state.category === value ? " active" : ""}" type="button" data-category="${escapeHtml(value)}" aria-pressed="${state.category === value}">
      <span>${escapeHtml(label)}</span><span>${total}</span>
    </button>`).join("");

  categoriesRoot.querySelectorAll("[data-category]").forEach((button) => {
    button.addEventListener("click", () => {
      state.category = button.dataset.category;
      state.page = 1;
      renderCategories();
      render({ announce: true });
    });
  });
}

function resetFilters() {
  state.terms = [];
  state.query = "";
  state.compat = "all";
  state.category = "all";
  state.page = 1;
  search.value = "";
  closeSearchSuggestions();
  renderSearchTerms();
  renderCompatFilter();
  if (verificationFilters.has(state.sort)) {
    state.sort = sourceDefaultSort();
    renderSortOptions();
  }
  renderCategories();
  render({ announce: true });
}

function updateUrl(historyMode = "replace", hash = location.hash) {
  const params = new URLSearchParams();
  if (discoverView()) {
    params.set("view", "discover");
  } else {
    if (state.source === "builtin") params.set("source", "builtin");
    if (state.source === "community" && state.compat === "ready") params.set("compat", "ready");
    appendSearchState(params, { terms: state.terms, draft: state.query });
    if (state.category !== "all") params.set("category", state.category);
    if (state.sort !== sourceDefaultSort()) params.set("sort", state.sort);
    appendCatalogViewState(params, { showAll: state.showAll, page: state.page });
  }
  const next = `${location.pathname}${params.size ? `?${params}` : ""}${hash}`;
  if (historyMode === "none" || next === `${location.pathname}${location.search}${location.hash}`) return;
  history[historyMode === "push" ? "pushState" : "replaceState"](null, "", next);
}

function restoreUrl() {
  const params = new URLSearchParams(location.search);
  state.source = params.get("source") === "builtin" ? "builtin" : "community";
  const hasCompatReady = state.plugins.some((plugin) => (
    (plugin.sourceType || "community") === "community" && plugin.omarchyCompat?.status === "ready"
  ));
  state.compat = state.source === "community" && hasCompatReady && params.get("compat") === "ready" ? "ready" : "all";
  const restoredSearch = readSearchState(params);
  state.terms = state.source === "builtin"
    ? restoredSearch.terms.filter((term) => term.type !== "author")
    : restoredSearch.terms;
  state.query = state.source === "builtin"
    ? removeSearchTermTypeFromDraft(restoredSearch.draft, "author")
    : restoredSearch.draft;
  const requestedCategory = params.get("category") || "all";
  state.category = requestedCategory === "all" || sourcePlugins().some(
    (plugin) => matchesCatalogFilter(plugin, requestedCategory),
  ) ? requestedCategory : "all";
  const viewState = readCatalogViewState(params);
  state.showAll = viewState.showAll;
  state.page = viewState.page;
  const requestedSort = params.get("sort") || sourceDefaultSort();
  state.sort = availableSortOptions().some(([value]) => value === requestedSort)
    ? requestedSort
    : sourceDefaultSort();
  search.value = state.query;
}

function runVisibleAnimation(element, draw, framesPerSecond = 60) {
  let frame = 0;
  let visible = false;
  let nextDrawAt = 0;
  const frameInterval = 1000 / framesPerSecond;
  const active = () => visible && document.visibilityState === "visible";
  const tick = (now) => {
    frame = 0;
    if (!active()) return;
    if (!nextDrawAt || now >= nextDrawAt) {
      nextDrawAt = now + frameInterval - 1;
      draw(now);
    }
    frame = window.requestAnimationFrame(tick);
  };
  const sync = () => {
    if (active() && !frame) frame = window.requestAnimationFrame(tick);
    if (!active() && frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(element);
  document.addEventListener("visibilitychange", sync);
}

function renderHeroStats() {
  const community = state.plugins.filter((plugin) => (plugin.sourceType || "community") === "community");
  if (!community.length) return;
  const countText = community.length.toLocaleString("en-US");
  if (heroBrowseLabel) {
    heroBrowseLabel.textContent = `Browse ${countText} ${community.length === 1 ? "plugin" : "plugins"}`;
  }
  const authorCount = catalogAuthorCount(community);
  if (heroAuthorStat && authorCount > 0) {
    heroAuthorStat.innerHTML = `<strong>${escapeHtml(authorCount.toLocaleString("en-US"))}</strong> ${authorCount === 1 ? "author" : "authors"}`;
  }
}

function setupHeroHeader() {
  const hero = document.querySelector(".market-hero");
  const sync = () => {
    document.body.classList.toggle("is-scrolled", window.scrollY > 12);
    document.body.classList.toggle("is-past-hero", Boolean(hero && hero.getBoundingClientRect().bottom <= 48));
  };
  sync();
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync, { passive: true });
}

function setupHeroGrid() {
  const hero = document.querySelector(".market-hero");
  const canvas = hero?.querySelector(".market-hero-bg-canvas");
  if (!hero || !canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pitch = 18;
  const square = 10;
  let width = 0;
  let height = 0;
  let cells = [];
  let accentColorValue = "#82fb9c";
  let sparkColorValue = "#ddf7ff";
  let isLight = false;
  let pointerX = -9999;
  let pointerY = -9999;
  let pointerActive = false;
  let lastSparkAt = 0;
  const startedAt = performance.now();

  const hash2 = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  };

  const updateColors = () => {
    const styles = getComputedStyle(document.documentElement);
    isLight = styles.colorScheme === "light";
    accentColorValue = styles.getPropertyValue("--accent").trim() || accentColorValue;
    sparkColorValue = styles.getPropertyValue(isLight ? "--text" : "--heading").trim() || sparkColorValue;
  };

  const rebuild = () => {
    const bounds = hero.getBoundingClientRect();
    if (bounds.width < 10 || bounds.height < 10) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.ceil(bounds.width);
    height = Math.ceil(bounds.height);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.setTransform(density, 0, 0, density, 0, 0);

    const cols = Math.ceil(width / pitch);
    const rows = Math.ceil(height / pitch);
    const nextCells = [];
    for (let row = 0; row < rows; row += 1) {
      const ny = (row + 0.5) / Math.max(1, rows);
      for (let col = 0; col < cols; col += 1) {
        const nx = (col + 0.5) / Math.max(1, cols);
        // Keep a wide clean open stage in the center for wordmark, copy, and buttons
        const cx = (nx - 0.5) / 0.36;
        const cy = (ny - 0.48) / 0.44;
        const centerDist = Math.hypot(cx, cy);
        if (centerDist < 0.96) continue;

        const edgeX = Math.abs(nx - 0.5) * 2;
        const bottomWeight = Math.pow(ny, 1.8) * 0.78;
        const topWeight = Math.pow(1 - ny, 2.0) * 0.46;
        const cornerScore = edgeX * 0.42 + bottomWeight * edgeX + topWeight * edgeX;

        const noise = hash2(col, row);
        const cluster = (hash2(Math.floor(col / 3), Math.floor(row / 3)) * 0.45 + noise * 0.55);
        const threshold = 1.12 - cornerScore * 0.68;
        if (cluster < threshold) continue;

        const baseAlpha = Math.min(0.36, 0.06 + (cluster - threshold) * 0.56 + bottomWeight * edgeX * 0.16);
        nextCells.push({
          x: col * pitch + 2,
          y: row * pitch + 2,
          baseAlpha,
          glow: 0,
          spark: 0,
          twinkle: noise > 0.45,
          phase: noise * Math.PI * 2,
          speed: 0.65 + hash2(col + 19, row + 7) * 0.85,
        });
      }
    }
    cells = nextCells;
  };

  const draw = (now) => {
    context.clearRect(0, 0, width, height);
    const t = (now - startedAt) * 0.001;
    const themeScale = isLight ? 0.62 : 1;

    // Trigger calm, steady telemetry flashes across the side pixel fields
    if (!reducedMotion && cells.length && now - lastSparkAt >= 220) {
      const burst = 1 + Math.floor(Math.random() * 2);
      for (let b = 0; b < burst; b += 1) {
        const pick = cells[Math.floor(Math.random() * cells.length)];
        if (pick) pick.spark = 0.78 + Math.random() * 0.22;
      }
      lastSparkAt = now;
    }

    for (let index = 0; index < cells.length; index += 1) {
      const cell = cells[index];
      let alpha = cell.baseAlpha;
      if (cell.twinkle && !reducedMotion) {
        const wave = 0.5 + 0.5 * Math.sin(t * cell.speed + cell.phase);
        alpha *= 0.45 + wave * 1.25;
      }
      if (!reducedMotion) {
        if (pointerActive) {
          const d = Math.hypot(cell.x + square * 0.5 - pointerX, cell.y + square * 0.5 - pointerY);
          if (d < 135) {
            const hit = Math.pow(1 - d / 135, 1.35) * 0.65;
            if (hit > cell.glow) cell.glow = hit;
          }
        }
        cell.glow *= 0.92;
        if (cell.glow < 0.004) cell.glow = 0;
        cell.spark *= 0.92;
        if (cell.spark < 0.008) cell.spark = 0;
        alpha += cell.glow + cell.spark * 0.85;
      }
      const hot = !reducedMotion && (cell.spark > 0.58 || cell.glow > 0.48);
      context.fillStyle = hot ? sparkColorValue : accentColorValue;
      context.globalAlpha = Math.min(0.95, alpha * themeScale);
      context.fillRect(cell.x, cell.y, square, square);
    }
    context.globalAlpha = 1;
  };

  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || reducedMotion) return;
    const bounds = hero.getBoundingClientRect();
    pointerX = event.clientX - bounds.left;
    pointerY = event.clientY - bounds.top;
    pointerActive = true;
  });

  hero.addEventListener("pointerleave", () => {
    pointerActive = false;
  });

  new MutationObserver(() => {
    updateColors();
    if (reducedMotion) window.requestAnimationFrame((now) => draw(now));
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  let resizeTimer = 0;
  new ResizeObserver(() => {
    const bounds = hero.getBoundingClientRect();
    if (Math.ceil(bounds.width) === width && Math.ceil(bounds.height) === height) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      rebuild();
      draw(performance.now());
    }, 80);
  }).observe(hero);

  updateColors();
  rebuild();
  draw(startedAt);
  if (!reducedMotion) {
    runVisibleAnimation(hero, draw, 30);
  }
}

function setupHeroWordmark() {
  const frame = document.querySelector(".market-hero-wordmark");
  const canvas = frame?.querySelector(".market-hero-wordmark-canvas");
  if (!frame || !canvas) return;
  const context = canvas.getContext("2d");
  if (!context) return;

  // Official OMARCHY brand wordmark pixel matrix (81 cols x 19 rows, from omarchy-wordmark.svg)
  const wordmark = [
    "                 ###                                                             ",
    "  #####      ###########      #######    #######    #######    #   #      #   #  ",
    " #######    #############    ########   ########   ########   ##   ##    ##   ## ",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   ###  ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   ###  ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   ##   ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   #    ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###        ###   ###  ###   ###",
    "###   ###  ###   ###   ### ########## #########   ###       ########### #########",
    "###   ###  ###   ###   ### ########## ########    ###      ###########  #########",
    "###   ###  ###   ###   ###  ###   ###  ###        ###        ###   ###        ###",
    "###   ###  ###   ###   ###  ###   ### ##########  ###   #    ###   ###   ##   ###",
    "###   ###  ###   ###   ###  ###   ### ##########  ###   ##   ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   ###  ###   ###  ###   ###",
    "###   ###  ###   ###   ###  ###   ###  ###   ###  ###   ###  ###   ###  ###   ###",
    " #######    ##   ###   ##   ###   ##   ###   ###  ########   ###   ##    ####### ",
    "  #####      #   ###   #    ###   #    ###   ###  #######    ###   #      #####  ",
    "                                       ###   ##                                  ",
    "                                       ###   #                                   ",
  ];

  // Signature omarchy.org wordmark etch effects (random on load & click, or ?etch=<name>)
  const effects = ["laseretch", "beams", "rain", "decrypt", "scattered", "middleout", "waves", "wipe"];
  const rows = wordmark.length;
  const cols = wordmark[0].length;
  const cells = [];
  for (let y = 0; y < rows; y += 1) {
    const line = wordmark[y];
    for (let x = 0; x < cols; x += 1) {
      if (line[x] === " ") continue;
      const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const hash2 = Math.abs(Math.sin(x * 39.3468 + y * 11.135) * 24634.6345) % 1;
      cells.push({
        x,
        y,
        order: cells.length,
        hash,
        scatterX: (hash - 0.5) * cols * 1.15,
        scatterY: (hash2 - 0.5) * rows * 2.2,
      });
    }
  }
  const totalCells = cells.length;
  const cellSize = 12;
  const logicalWidth = cols * cellSize;
  const logicalHeight = rows * cellSize;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let accentColorValue = "#9ece6a";
  let sparkColorValue = "#daecc6";
  let bandPalette = ["#daecc6", "#bbdd97", "#9ece6a", "#678549", "#39482e"];
  let isLight = false;
  let pointerCol = -999;
  let pointerRow = -999;
  let pointerActive = false;
  const startedAt = performance.now();

  let lastEffect = "";
  const pickEffect = (preferred = "") => {
    if (preferred && effects.includes(preferred)) {
      lastEffect = preferred;
      return preferred;
    }
    const pool = effects.filter((name) => name !== lastEffect);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastEffect = chosen;
    return chosen;
  };
  const requestedEffect = (() => {
    try {
      const value = new URLSearchParams(window.location.search).get("etch") || "";
      return effects.includes(value) ? value : "";
    } catch {
      return "";
    }
  })();

  let activeEffect = pickEffect(requestedEffect);
  let effectStartedAt = reducedMotion ? -99999 : 0;
  const effectDuration = (name) => {
    if (name === "laseretch") return 2.1;
    if (name === "rain" || name === "scattered") return 1.85;
    if (name === "decrypt" || name === "beams") return 1.75;
    return 1.55;
  };

  const parseHexColor = (value) => {
    const clean = value.trim();
    const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(clean);
    if (!match) return null;
    const hex = match[1].length === 3
      ? match[1].split("").map((ch) => ch + ch).join("")
      : match[1];
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  };

  const mixRgb = (a, b, ratio) => {
    const ch = (i) => Math.round(a[i] * (1 - ratio) + b[i] * ratio).toString(16).padStart(2, "0");
    return `#${ch(0)}${ch(1)}${ch(2)}`;
  };

  let needsRedraw = true;

  const updateColors = () => {
    const styles = getComputedStyle(document.documentElement);
    isLight = styles.colorScheme === "light";
    accentColorValue = styles.getPropertyValue("--accent").trim() || accentColorValue;
    const fieldBg = styles.getPropertyValue("--hero-bg").trim() || styles.getPropertyValue("--bg").trim() || "#0e0e14";
    const accentRgb = parseHexColor(accentColorValue) || [158, 206, 106];
    const bgRgb = parseHexColor(fieldBg) || (isLight ? [232, 232, 232] : [14, 14, 20]);
    const peakRgb = isLight ? [0, 0, 0] : [255, 255, 255];
    // Exact omarchy.org 5-band stepped palette: crest, hover, lit, mid, dim
    bandPalette = [
      mixRgb(accentRgb, peakRgb, 0.62),
      mixRgb(accentRgb, peakRgb, 0.30),
      accentColorValue,
      mixRgb(accentRgb, bgRgb, 0.38),
      mixRgb(accentRgb, bgRgb, 0.70),
    ];
    sparkColorValue = bandPalette[0];
    needsRedraw = true;
  };

  const resize = () => {
    // Keep the backing store at an integer multiple so adjacent cells never develop subpixel seams on fractional DPR/zoom.
    const density = Math.min(Math.max(1, Math.ceil(window.devicePixelRatio || 1)), 2);
    canvas.width = logicalWidth * density;
    canvas.height = logicalHeight * density;
    context.setTransform(density, 0, 0, density, 0, 0);
    needsRedraw = true;
  };

  const bandColor = (row) => {
    if (row <= 4) return bandPalette[0];
    if (row <= 6) return bandPalette[1];
    if (row <= 10) return bandPalette[2];
    if (row <= 13) return bandPalette[3];
    return bandPalette[4];
  };

  let lastFill = "";
  let lastAlpha = 1;
  const setFill = (color, alpha = 1) => {
    if (lastFill !== color) {
      context.fillStyle = color;
      lastFill = color;
    }
    if (lastAlpha !== alpha) {
      context.globalAlpha = alpha;
      lastAlpha = alpha;
    }
  };

  const drawRestCell = (cell, px, py, boost = 0) => {
    const color = boost > 0.55 ? bandPalette[0] : boost > 0.2 ? bandPalette[1] : bandColor(cell.y);
    setFill(color, 1);
    context.fillRect(px, py, cellSize, cellSize);
  };

  const drawSubpixelLace = (cell, px, py, intensity, t) => {
    const flicker = Math.floor(t * 9 + cell.hash * 29);
    for (let sy = 0; sy < 3; sy += 1) {
      for (let sx = 0; sx < 3; sx += 1) {
        const bit = ((cell.x * 11 + cell.y * 17 + sx * 5 + sy * 7 + flicker) % 13) / 13;
        if (intensity > 0.68 && bit < 0.42) continue;
        if (intensity > 0.36 && bit < 0.18) continue;
        const isSpark = bit > 0.38;
        setFill(isSpark ? sparkColorValue : accentColorValue, isSpark ? 0.86 : 0.7);
        context.fillRect(px + sx * 4 + 1, py + sy * 4 + 1, 2, 2);
      }
    }
  };

  const draw = (now) => {
    if (!effectStartedAt) effectStartedAt = now;
    const t = (now - startedAt) * 0.001;
    const elapsed = (now - effectStartedAt) * 0.001;
    const duration = effectDuration(activeEffect);
    const p = reducedMotion ? 1 : Math.max(0, Math.min(1, elapsed / duration));
    const etching = !reducedMotion && p < 1;
    const sweepCycle = (t + 2.1) % 11.5;
    const sweepActive = !reducedMotion && sweepCycle < 4.6;

    if (!etching && !sweepActive && !pointerActive && !needsRedraw) return;
    context.clearRect(0, 0, logicalWidth, logicalHeight);
    lastFill = "";
    lastAlpha = -1;

    if (etching) {
      needsRedraw = true;
      if (activeEffect === "laseretch") {
        const head = p * totalCells;
        const headCell = cells[Math.min(totalCells - 1, Math.floor(head))];
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          if (index > head) continue;
          const dist = head - index;
          const px = cell.x * cellSize;
          const py = cell.y * cellSize;
          if (dist < 18) {
            drawRestCell(cell, px, py, 1 - dist / 18);
          } else {
            drawRestCell(cell, px, py, 0);
          }
        }
        // Twin laser diagonal beam + sparks at active carve point
        if (headCell) {
          const hx = headCell.x * cellSize + cellSize * 0.5;
          const hy = headCell.y * cellSize + cellSize * 0.5;
          context.strokeStyle = sparkColorValue;
          context.lineWidth = 2;
          context.globalAlpha = 0.82;
          lastAlpha = 0.82;
          context.beginPath();
          context.moveTo(hx - 44, 0);
          context.lineTo(hx, hy);
          context.moveTo(hx + 28, 0);
          context.lineTo(hx, hy);
          context.stroke();
          for (let s = 0; s < 10; s += 1) {
            const ang = (s * 2.1 + t * 22) % (Math.PI * 2);
            const rad = 6 + ((s * 17 + Math.floor(t * 60)) % 28);
            setFill(s % 2 === 0 ? sparkColorValue : accentColorValue, 0.85 * (1 - rad / 36));
            context.fillRect(hx + Math.cos(ang) * rad, hy + Math.sin(ang) * rad, 3, 3);
          }
        }
        context.globalAlpha = 1;
        lastAlpha = 1;
        return;
      }

      if (activeEffect === "beams") {
        const beamCol = p * (cols + 10) - 5;
        const beamRow = p * (rows + 6) - 3;
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const px = cell.x * cellSize;
          const py = cell.y * cellSize;
          const dx = cell.x - beamCol;
          const dy = cell.y - beamRow;
          const revealed = dx <= 0 || dy <= 0;
          if (!revealed) continue;
          const near = Math.max(
            Math.abs(dx) < 3.5 ? 1 - Math.abs(dx) / 3.5 : 0,
            Math.abs(dy) < 2.2 ? 1 - Math.abs(dy) / 2.2 : 0,
          );
          drawRestCell(cell, px, py, near);
        }
        setFill(sparkColorValue, 0.22);
        if (beamCol >= 0 && beamCol < cols) context.fillRect(beamCol * cellSize, 0, cellSize * 0.5, logicalHeight);
        if (beamRow >= 0 && beamRow < rows) context.fillRect(0, beamRow * cellSize, logicalWidth, cellSize * 0.4);
        context.globalAlpha = 1;
        lastAlpha = 1;
        return;
      }

      if (activeEffect === "rain") {
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const delay = ((cell.x * 13) % 29) / 29 * 0.36 + (1 - cell.y / rows) * 0.16;
          const local = Math.max(0, Math.min(1, (p - delay) / 0.48));
          if (local <= 0) continue;
          const ease = 1 - Math.pow(1 - local, 2.2);
          const startY = -rows * 0.7 - cell.hash * 8;
          const cy = startY + (cell.y - startY) * ease;
          const px = cell.x * cellSize;
          const py = cy * cellSize;
          if (local < 0.92) {
            setFill(local < 0.35 ? sparkColorValue : accentColorValue, Math.min(0.95, 0.4 + local * 0.6));
            context.fillRect(px, py, cellSize, cellSize);
          } else {
            drawRestCell(cell, cell.x * cellSize, cell.y * cellSize, (1 - local) * 10);
          }
        }
        context.globalAlpha = 1;
        lastAlpha = 1;
        return;
      }

      if (activeEffect === "decrypt") {
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const lockAt = 0.24 + cell.hash * 0.56 + (cell.x / cols) * 0.18;
          const px = cell.x * cellSize;
          const py = cell.y * cellSize;
          if (p < lockAt) {
            drawSubpixelLace(cell, px, py, 0.55, t * 2.4);
          } else {
            const settle = Math.max(0, 1 - (p - lockAt) / 0.16);
            drawRestCell(cell, px, py, settle);
          }
        }
        context.globalAlpha = 1;
        return;
      }

      if (activeEffect === "scattered") {
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const delay = cell.hash * 0.25;
          const local = Math.max(0, Math.min(1, (p - delay) / 0.75));
          const ease = 1 - Math.pow(1 - local, 3);
          const cx = cell.x + cell.scatterX * (1 - ease);
          const cy = cell.y + cell.scatterY * (1 - ease);
          drawRestCell(cell, cx * cellSize, cy * cellSize, (1 - ease) * 0.75);
        }
        context.globalAlpha = 1;
        return;
      }

      if (activeEffect === "middleout") {
        const mid = cols * 0.5;
        const reach = p * (mid + 8);
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const d = Math.abs(cell.x - mid);
          if (d > reach) continue;
          const edge = Math.max(0, 1 - (reach - d) / 6.5);
          drawRestCell(cell, cell.x * cellSize, cell.y * cellSize, edge);
        }
        context.globalAlpha = 1;
        return;
      }

      if (activeEffect === "waves") {
        const waveFront = p * (cols + 18) - 9;
        for (let index = 0; index < totalCells; index += 1) {
          const cell = cells[index];
          const offset = Math.sin(cell.y * 0.55 + p * 8) * 3.5;
          const d = waveFront - (cell.x + offset);
          if (d < 0) continue;
          const crest = d < 8 ? Math.sin((d / 8) * Math.PI) : 0;
          drawRestCell(cell, cell.x * cellSize, cell.y * cellSize, crest);
        }
        context.globalAlpha = 1;
        return;
      }

      // Default: crisp diagonal wipe
      const diagFront = p * (cols + rows + 10) - 5;
      for (let index = 0; index < totalCells; index += 1) {
        const cell = cells[index];
        const pos = cell.x + cell.y * 0.9;
        if (pos > diagFront) continue;
        const edge = Math.max(0, 1 - (diagFront - pos) / 5.5);
        drawRestCell(cell, cell.x * cellSize, cell.y * cellSize, edge);
      }
      context.globalAlpha = 1;
      return;
    }

    // Settled state: crisp 5-band OMARCHY wordmark + calm traveling dissolve & interactive mouse shimmer
    const sweepCol = -9 + (cols + 18) * (sweepCycle / 4.6);
    const sweepRow = 8.5 + Math.sin(sweepCycle * 1.4) * 3.6;

    for (let index = 0; index < totalCells; index += 1) {
      const cell = cells[index];
      const px = cell.x * cellSize;
      const py = cell.y * cellSize;
      const organicJitter = Math.sin(cell.x * 0.52 + t * 0.9) * 0.16
        + Math.cos(cell.y * 0.64 - t * 0.7) * 0.16
        + (cell.hash - 0.5) * 0.24;

      let dissolve = 0;
      if (sweepActive) {
        const d = Math.hypot((cell.x - sweepCol) / 7.2, (cell.y - sweepRow) / 7.4) + organicJitter;
        if (d < 1.08) dissolve = Math.max(dissolve, 1 - d / 1.08);
      }
      if (pointerActive && !reducedMotion) {
        const d = Math.hypot((cell.x - pointerCol) / 5.8, (cell.y - pointerRow) / 5.8) + organicJitter * 0.6;
        if (d < 1.15) dissolve = Math.max(dissolve, (1 - d / 1.15) * 1.15);
      }

      if (dissolve <= 0.18) {
        drawRestCell(cell, px, py, 0);
      } else {
        drawSubpixelLace(cell, px, py, dissolve, t);
      }
    }
    context.globalAlpha = 1;
    needsRedraw = sweepActive || pointerActive;
  };

  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || reducedMotion) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointerCol = ((event.clientX - bounds.left) / bounds.width) * cols;
    pointerRow = ((event.clientY - bounds.top) / bounds.height) * rows;
    pointerActive = true;
    needsRedraw = true;
  });

  frame.addEventListener("pointerleave", () => {
    pointerActive = false;
    needsRedraw = true;
  });

  frame.addEventListener("click", () => {
    if (reducedMotion) return;
    activeEffect = pickEffect();
    effectStartedAt = performance.now();
    needsRedraw = true;
  });

  new MutationObserver(() => {
    updateColors();
    if (reducedMotion) window.requestAnimationFrame((now) => draw(now));
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  updateColors();
  resize();
  if (reducedMotion) {
    draw(startedAt);
  } else {
    runVisibleAnimation(frame, draw, 60);
  }
}

function setupHeroDecrypt() {
  const heading = document.querySelector(".hero-decrypt-heading");
  if (!heading) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const nodes = [
    heading.querySelector(".hero-decrypt-word"),
    heading.querySelector(".hero-omarchy-text"),
    heading.querySelector(".hero-plugins-slot"),
  ].filter(Boolean);
  if (!nodes.length) return;

  const segments = nodes.map((el) => ({ el, text: el.textContent || "" }));
  const totalChars = segments.reduce((sum, seg) => sum + seg.text.length, 0);
  if (!totalChars) return;

  const upperGlyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#+";
  const lowerGlyphs = "abcdefghjkmnpqrstuvwxyz0123456789/_-:.";
  const omarchyLink = heading.querySelector(".hero-omarchy-link");
  const hero = document.querySelector(".market-hero") || heading;

  let heroVisible = true;
  let linkActive = false;
  let rafId = 0;

  if (omarchyLink) {
    omarchyLink.addEventListener("mouseenter", () => { linkActive = true; restore(); });
    omarchyLink.addEventListener("mouseleave", () => { linkActive = false; });
    omarchyLink.addEventListener("focusin", () => { linkActive = true; restore(); });
    omarchyLink.addEventListener("focusout", () => { linkActive = false; });
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      heroVisible = entries.some((entry) => entry.isIntersecting);
      if (!heroVisible) restore();
    }, { threshold: 0.1 }).observe(hero);
  }

  function randomGlyph(ch) {
    if (ch === " ") return " ";
    const pool = ch >= "A" && ch <= "Z" ? upperGlyphs : lowerGlyphs;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function restore() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    for (const seg of segments) {
      if (seg.el.textContent !== seg.text) seg.el.textContent = seg.text;
    }
  }

  function play(mode) {
    if (document.hidden || !heroVisible || linkActive) return;
    restore();
    const duration = mode === "full" ? 1750 : 1500;
    const waveWidth = 4;
    const stepMs = 58;
    const startedAt = performance.now();
    let lastStep = -stepMs;

    function frame(now) {
      if (document.hidden || !heroVisible || linkActive) {
        restore();
        return;
      }
      const elapsed = now - startedAt;
      if (elapsed >= duration) {
        restore();
        return;
      }
      if (now - lastStep >= stepMs) {
        lastStep = now;
        const progress = elapsed / duration;
        let offset = 0;
        for (const seg of segments) {
          let out = "";
          for (let i = 0; i < seg.text.length; i += 1) {
            const globalIdx = offset + i;
            const ch = seg.text[i];
            if (mode === "full") {
              const resolved = progress * (totalChars + 2);
              out += globalIdx < resolved ? ch : randomGlyph(ch);
            } else {
              const head = progress * (totalChars + waveWidth);
              const inWave = globalIdx <= head && globalIdx > head - waveWidth;
              out += inWave ? randomGlyph(ch) : ch;
            }
          }
          seg.el.textContent = out;
          offset += seg.text.length;
        }
      }
      rafId = window.requestAnimationFrame(frame);
    }

    rafId = window.requestAnimationFrame(frame);
  }

  play("full");
  window.setInterval(() => play("sweep"), 15000);
}

async function init() {
  renderCatalogLoading();
  setupThemeToggle();
  setupCopyButtons();
  setupHeroHeader();
  setupHeroGrid();
  setupHeroWordmark();
  setupHeroDecrypt();
  document.addEventListener("click", () => closeVerificationTooltips());
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeVerificationTooltips();
  });
  document.addEventListener("keydown", (event) => {
    if (!splitView() || splitRoot.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
    const active = document.activeElement;
    if (active && active !== document.body && !active.matches("main, section, [tabindex='-1']")) return;
    const tile = splitGrid.querySelector(`[data-split-plugin="${CSS.escape(state.selected)}"]`) || splitGrid.querySelector("[data-split-plugin]");
    if (!tile) return;
    event.preventDefault();
    tile.focus({ preventScroll: true });
    tile.scrollIntoView({ block: "nearest" });
  });

  let catalogLoaded = false;
  let earlySearchEdited = false;
  let wakeHeroQuiet = null;
  const triggerEarlyCatalogReady = () => {
    wakeHeroQuiet?.();
  };

  search.addEventListener("input", () => {
    state.query = search.value;
    state.page = 1;
    updateSearchAffordances();
    triggerEarlyCatalogReady();
    if (!catalogLoaded) {
      earlySearchEdited = true;
      return;
    }
    render();
    scheduleSearchSuggestions();
  });

  try {
    const catalog = await loadCatalog();
    if (!catalog || !Array.isArray(catalog.plugins)) {
      throw new Error("Catalog response is invalid");
    }
    const earlySearchDraft = search.value;
    state.plugins = catalog.plugins;
    catalogLoaded = true;
    renderHeroStats();
    clearCatalogLoading();
    state.engagementEnabled = Boolean(engagementApiBaseUrl());
    restoreUrl();
    if (earlySearchEdited) {
      state.query = earlySearchDraft;
      search.value = earlySearchDraft;
    }
    setCatalogView(readCatalogView());
    if (new URLSearchParams(location.search).get("view") === "discover") {
      setCatalogView("discover");
    }
    document.querySelector("#hero-discover-link")?.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      wakeHeroQuiet?.();
      setCatalogView("discover");
      updateUrl("push", "#catalog");
      render({ historyMode: "none", announce: true });
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      catalogSection?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
    discoverLightbox?.addEventListener("click", (event) => {
      if (event.target === discoverLightbox) discoverLightbox.close();
    });
    discoverLightbox?.addEventListener("close", () => {
      discoverLightbox.replaceChildren();
    });
    viewMode.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.view === state.view) return;
        wakeHeroQuiet?.();
        setCatalogView(button.dataset.view);
        state.page = 1;
        splitFocusPending = splitView();
        render({ announce: true });
      });
    });
    discoverTopicsRoot?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-discover-topic]");
      if (!btn) return;
      state.discoverSavedOnly = false;
      state.discoverQuery = "";
      state.discoverTopic = btn.dataset.discoverTopic;
      if (state.discoverTopic === "fresh") state.discoverSort = "default";
      state.discoverSeed = 0;
      state.discoverIndex = 0;
      render();
    });
    discoverSortSelect?.addEventListener("change", () => {
      state.discoverSavedOnly = false;
      state.discoverSort = discoverSortSelect.value || "default";
      state.discoverSeed = 0;
      state.discoverIndex = 0;
      render();
    });
    discoverAskInput?.addEventListener("input", () => {
      state.discoverSavedOnly = false;
      state.discoverQuery = discoverAskInput.value;
      state.discoverSeed = 0;
      state.discoverIndex = 0;
      render();
    });
    discoverAskClear?.addEventListener("click", () => {
      state.discoverQuery = "";
      state.discoverIndex = 0;
      if (discoverAskInput) {
        discoverAskInput.value = "";
        discoverAskInput.focus();
      }
      render();
    });
    discoverAskExamples?.addEventListener("click", (event) => {
      const exampleBtn = event.target.closest("[data-discover-example]");
      if (exampleBtn) {
        state.discoverSavedOnly = false;
        state.discoverQuery = exampleBtn.dataset.discoverExample || "";
        state.discoverSeed = 0;
        state.discoverIndex = 0;
        render();
        return;
      }
      const refineBtn = event.target.closest("[data-discover-refine]");
      if (refineBtn) {
        const term = refineBtn.dataset.discoverRefine || "";
        if (!term) return;
        state.discoverSavedOnly = false;
        state.discoverQuery = `${state.discoverQuery.trim()} ${term}`.trim();
        state.discoverSeed = 0;
        state.discoverIndex = 0;
        render();
      }
    });
    discoverSavedClear?.addEventListener("click", () => {
      state.savedPlugins.clear();
      persistSavedPlugins(state.savedPlugins);
      state.discoverSavedOnly = false;
      state.discoverIndex = 0;
      showToast("Cleared saved plugins.");
      render();
    });
    intentOpenDiscover?.addEventListener("click", () => {
      const rawPhrase = [
        ...state.terms.filter((term) => term.type === "text" || term.type === "fulltext").map((term) => term.value),
        state.query.trim(),
      ].filter(Boolean).join(" ");
      state.discoverSavedOnly = false;
      state.discoverQuery = rawPhrase;
      state.discoverCompatOnly = state.compat === "ready";
      state.discoverSeed = 0;
      state.discoverIndex = 0;
      setCatalogView("discover");
      render({ announce: true });
    });
    discoverCompatBtn?.addEventListener("click", () => {
      if (discoverCompatBtn.getAttribute("aria-disabled") === "true") return;
      state.discoverCompatOnly = !state.discoverCompatOnly;
      state.discoverIndex = 0;
      render();
    });
    discoverSavedTab?.addEventListener("click", () => {
      if (discoverSavedTab.getAttribute("aria-disabled") === "true") return;
      state.discoverSavedOnly = !state.discoverSavedOnly;
      state.discoverIndex = 0;
      render();
    });
    discoverPrev?.addEventListener("click", () => {
      state.discoverIndex -= 1;
      renderDiscoverView();
    });
    discoverNext?.addEventListener("click", () => {
      state.discoverIndex += 1;
      renderDiscoverView();
    });
    discoverShuffle?.addEventListener("click", () => {
      if (discoverShuffle.getAttribute("aria-disabled") === "true") return;
      state.discoverSavedOnly = false;
      const nextSeed = ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;
      state.discoverSeed = nextSeed === state.discoverSeed ? nextSeed + 1 : nextSeed;
      state.discoverIndex = 0;
      renderDiscoverView();
    });
    discoverStrip?.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-discover-jump]");
      if (!btn) return;
      state.discoverIndex = Number(btn.dataset.discoverJump) || 0;
      renderDiscoverView({ focusTarget: "title" });
    });
    document.addEventListener("keydown", (event) => {
      if (!discoverView() || event.defaultPrevented || discoverLightbox?.open) return;
      if (document.querySelector(".theme-picker:not([hidden]), dialog[open]")) return;
      const active = document.activeElement;
      if (active && (
        active.tagName === "INPUT"
        || active.tagName === "TEXTAREA"
        || active.tagName === "SELECT"
        || active.isContentEditable
        || active.closest(".theme-picker, .market-header, .search-suggestions")
      )) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        state.discoverIndex += 1;
        renderDiscoverView();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        state.discoverIndex -= 1;
        renderDiscoverView();
      } else if (event.key.toLowerCase() === "r" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        discoverShuffle?.click();
      } else if (event.key.toLowerCase() === "s" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        discoverStage?.querySelector("[data-discover-save]")?.click();
      }
    });
    splitTopRank.addEventListener("click", () => {
      state.sort = state.sort === "rank" ? sourceDefaultSort() : "rank";
      state.page = 1;
      renderSortOptions();
      render({ announce: true });
    });
    setupControlTooltips(splitTopRank.parentElement);
    const jumpToPage = () => {
      const requested = Number.parseInt(splitPageInput.value, 10);
      const totalPages = Number(splitPageInput.max) || 1;
      const page = Number.isFinite(requested) ? Math.min(totalPages, Math.max(1, requested)) : state.page;
      if (page === state.page) {
        splitPageInput.value = String(state.page);
        return;
      }
      state.page = page;
      splitFocusPending = true;
      render({ historyMode: "push", announce: true });
    };
    splitPageInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        jumpToPage();
      } else if (event.key === "Escape") {
        splitPageInput.value = String(state.page);
        splitPageInput.blur();
      }
    });
    splitPageInput.addEventListener("change", jumpToPage);
    splitPagePrevious.addEventListener("click", () => previousPage.click());
    splitPageNext.addEventListener("click", () => nextPage.click());
    let splitResizeFrame = 0;
    window.addEventListener("resize", () => {
      if (!splitView() || splitResizeFrame) return;
      splitResizeFrame = window.requestAnimationFrame(() => {
        splitResizeFrame = 0;
        render({ historyMode: "none" });
      });
    });
    const yieldFrame = () => new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
    const waitForHeroQuiet = () => {
      if (
        hasRenderedCatalog
        || state.query.trim()
        || search.value.trim()
        || document.activeElement === search
        || window.scrollY >= 80
        || location.hash
        || location.search
        || window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        return yieldFrame();
      }
      return new Promise((resolve) => {
        let done = false;
        const heroPrimary = document.querySelector(".market-hero-actions .market-primary");
        const finish = () => {
          if (done) return;
          done = true;
          wakeHeroQuiet = null;
          window.clearTimeout(timer);
          window.removeEventListener("scroll", finish);
          search?.removeEventListener("focus", finish);
          heroPrimary?.removeEventListener("click", finish);
          resolve();
        };
        wakeHeroQuiet = finish;
        const timer = window.setTimeout(finish, 2150);
        window.addEventListener("scroll", finish, { passive: true, once: true });
        search?.addEventListener("focus", finish, { once: true });
        heroPrimary?.addEventListener("click", finish, { once: true });
      });
    };
    renderSearchTerms();
    renderRecentlyAdded();
    document.querySelector("#gems-sort-link")?.addEventListener("click", (event) => {
      event.preventDefault();
      if (discoverView()) setCatalogView("cards");
      state.sort = "installRate";
      state.page = 1;
      renderSortOptions();
      render({ historyMode: "push", announce: true });
      document.querySelector("#catalog").scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
    compatFilterButton?.addEventListener("click", () => {
      if (state.source !== "community") return;
      wakeHeroQuiet?.();
      state.compat = state.compat === "ready" ? "all" : "ready";
      state.page = 1;
      renderCompatFilter();
      renderCategories();
      render({ announce: true });
    });
    renderSourceFilters();
    renderSortOptions();
    sort.addEventListener("change", () => {
      wakeHeroQuiet?.();
      state.sort = sort.value;
      state.page = 1;
      render({ announce: true });
    });
    await waitForHeroQuiet();
    const counted = await computeCategoryFiltersAsync(categoryScopePlugins(), yieldFrame);
    if (counted || !hasRenderedCatalog) renderCategories();
    await yieldFrame();
    if (!hasRenderedCatalog) {
      if (search.value !== state.query) {
        state.query = search.value;
        updateSearchAffordances();
      }
      render();
    }
    await yieldFrame();
    if (state.engagementEnabled) {
      loadEngagementStats().then((stats) => {
        state.engagement = { ...stats, ...state.engagementAuthoritative };
        state.engagementLoaded = true;
        engagementVersion += 1;
        renderHiddenGems();
        document.querySelectorAll("[data-plugin-engagement]").forEach((summary) => {
          const pluginId = summary.dataset.pluginEngagement;
          const pluginStats = state.engagement[pluginId] || { views: 0, copies: 0, hearts: 0 };
          updateEngagementSummary(document, pluginId, pluginStats);
          updatePluginHeart(document, pluginId, pluginStats, {
            hearted: hasPluginHeart(pluginId),
          });
        });
        refreshCardRanks();
        if (splitView() && !engagementSorts.has(state.sort)) render({ historyMode: "none" });
        else if (discoverView() && !engagementSorts.has(state.sort)) render({ historyMode: "none" });
        if (engagementSorts.has(state.sort)) {
          const focusToken = pluginCardFocusToken();
          render();
          if (!restorePluginCardFocus(focusToken) && focusToken) focusCatalogResult();
          const label = availableSortOptions().find(([value]) => value === state.sort)?.[1] || state.sort;
          catalogResultStatus.textContent = `Engagement loaded. Sorted plugins by ${label.toLowerCase()}.`;
        }
      }).catch((reason) => {
        console.warn("Engagement stats unavailable", reason);
        const focusToken = pluginCardFocusToken();
        state.engagementEnabled = false;
        hidePendingEngagement(document);
        if (splitView()) render({ historyMode: "none" });
        else if (discoverView()) render({ historyMode: "none" });
        const previousSort = state.sort;
        const previousLabel = sortOptions[state.source]
          .find(([value]) => value === previousSort)?.[1] || previousSort;
        renderSortOptions();
        if (state.sort !== previousSort) {
          state.page = 1;
          render();
          if (!restorePluginCardFocus(focusToken) && focusToken) focusCatalogResult();
          const fallbackLabel = availableSortOptions()
            .find(([value]) => value === state.sort)?.[1] || state.sort;
          catalogResultStatus.textContent = `${previousLabel} is unavailable because engagement stats could not be loaded. Showing ${fallbackLabel.toLowerCase()}.`;
        }
      });
    }
  } catch (error) {
    console.error(error);
    clearCatalogLoading({ failed: true });
    grid.hidden = true;
    empty.hidden = false;
    empty.querySelector("h3").textContent = "Catalog unavailable";
    empty.querySelector("p").textContent = "The plugin catalog could not be loaded. Please try again.";
  }

  search.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (["Enter", "ArrowDown", "ArrowUp", "ArrowRight", "Tab", "Escape"].includes(event.key)) flushSearchSuggestions();
    if (handleSearchEscape(event, {
      hasSuggestions: !searchSuggestions.hidden,
      closeSuggestions: closeSearchSuggestions,
      clearSearch: () => {
        search.value = "";
        state.query = "";
        state.page = 1;
        updateSearchAffordances();
        render({ announce: true });
        search.blur();
      },
    })) return;
    if (event.key === "Tab") {
      closeSearchSuggestions();
      return;
    }
    if (event.key === "Backspace" && !search.value && state.terms.length) {
      event.preventDefault();
      removeSearchTerm(state.terms.length - 1);
      return;
    }

    const inlineIndex = inlineSuggestionIndex();
    const action = searchKeyAction({
      key: event.key,
      completionCount: searchCompletions.length,
      activeSuggestion,
      caretAtEnd: searchCaretAtEnd(),
      hasInlineCompletion: inlineIndex >= 0,
    });
    if (action === "next-completion" || action === "previous-completion") {
      event.preventDefault();
      const offset = action === "next-completion" ? 1 : -1;
      const nextIndex = activeSuggestion < 0
        ? (offset > 0 ? 0 : searchCompletions.length - 1)
        : activeSuggestion + offset;
      setActiveSuggestion(nextIndex);
      return;
    }
    if (action === "submit-query") {
      event.preventDefault();
      commitSearchDraft();
      return;
    }
    if (action === "accept-active-completion") {
      event.preventDefault();
      commitSearchDraft(searchCompletions[activeSuggestion]);
      return;
    }
    if (action === "accept-inline-completion") {
      event.preventDefault();
      commitSearchDraft(searchCompletions[inlineIndex]);
    }
  });
  search.addEventListener("focus", () => {
    if (searchBlurTimer) window.clearTimeout(searchBlurTimer);
    searchBlurTimer = 0;
    updateSearchSuggestions();
  });
  search.addEventListener("blur", () => {
    searchBlurTimer = window.setTimeout(closeSearchSuggestions, 100);
  });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === search) updateFishPreview();
  });

  document.addEventListener("keydown", (event) => {
    const activeSearch = discoverView() && discoverAskInput ? discoverAskInput : search;
    if ((event.key === "/" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) && document.activeElement !== activeSearch) {
      event.preventDefault();
      activeSearch.focus();
    }
  });

  for (const link of document.querySelectorAll(".market-hero .market-primary, .market-nav a[href='#catalog']")) {
    link.addEventListener("click", (event) => {
      // Modifier clicks open the catalog elsewhere and must not move focus in this tab.
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      // Defer until fragment navigation has moved focus to #catalog, then keep the smooth scroll.
      window.setTimeout(() => search.focus({ preventScroll: true }), 0);
    });
  }

  searchClear.addEventListener("click", () => clearSearchTerms());

  const changePage = (offset) => {
    state.page += offset;
    render({ historyMode: "push", announce: true });
    const firstResult = grid.querySelector(".plugin-card-link");
    firstResult?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    grid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };
  previousPage.addEventListener("click", () => {
    if (!previousPage.disabled) changePage(-1);
  });
  nextPage.addEventListener("click", () => {
    if (!nextPage.disabled) changePage(1);
  });
  pageInput.addEventListener("change", () => {
    const page = Number.parseInt(pageInput.value, 10);
    if (!Number.isFinite(page) || page < 1) { pageInput.value = state.page; return; }
    const visible = filteredPlugins();
    const maxPage = Math.max(1, Math.ceil(visible.length / pluginsPerPage));
    const clamped = Math.min(page, maxPage);
    if (clamped === state.page) { pageInput.value = state.page; return; }
    state.page = clamped;
    render({ historyMode: "push", announce: true });
    const firstResult = grid.querySelector(".plugin-card-link");
    firstResult?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    grid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  });
  const enableShowAll = () => {
    const previousScrollTop = window.scrollY;
    const wasFirstPage = !state.showAll && state.page === 1;
    state.showAll = true;
    state.page = 1;
    render({ historyMode: "push", announce: true });
    if (wasFirstPage && showAllRendered < showAllVisible.length) {
      appendShowAllBatch(showAllBatchSize);
    }
    const resultLinks = grid.querySelectorAll(".plugin-card-link");
    resultLinks[pluginsPerPage]?.focus({ preventScroll: true });
    restoreViewScroll(previousScrollTop);
  };
  viewButton.addEventListener("click", enableShowAll);
  viewDockPrev?.addEventListener("click", () => {
    if (!viewDockPrev.disabled) changePage(-1);
  });
  viewDockNext?.addEventListener("click", () => {
    if (!viewDockNext.disabled) changePage(1);
  });
  viewDockButton.addEventListener("click", () => {
    if (state.showAll) {
      state.showAll = false;
      state.page = 1;
      render({ historyMode: "push", announce: true });
      focusCatalogResult();
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      grid.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      return;
    }
    if (lastCatalogTotal > pluginsPerPage) {
      enableShowAll();
    }
  });
  viewDockSearch?.addEventListener("click", () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    catalogSection?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => search.focus({ preventScroll: true }), 0);
  });
  viewDockTop?.addEventListener("click", () => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    catalogSection?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  });
  if ("IntersectionObserver" in window) {
    const catalogObserver = new IntersectionObserver(
      (entries) => {
        catalogInView = Boolean(entries[0]?.isIntersecting);
        syncViewDock();
      },
      { threshold: 0, rootMargin: "0px 0px -40px 0px" },
    );
    if (catalogSection) catalogObserver.observe(catalogSection);

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && state.showAll && showAllRendered < showAllVisible.length) {
          appendShowAllBatch(showAllBatchSize);
        }
      },
      { rootMargin: "1400px 0px" },
    );
    if (loadSentinel) loadObserver.observe(loadSentinel);
  } else {
    catalogInView = true;
  }
  let catalogScrollFrame = 0;
  const scheduleCatalogScrollSync = () => {
    if (catalogScrollFrame) return;
    catalogScrollFrame = window.requestAnimationFrame(() => {
      catalogScrollFrame = 0;
      if (state.showAll && loadSentinel && !loadSentinel.hidden && showAllRendered < showAllVisible.length) {
        if (loadSentinel.getBoundingClientRect().top <= window.innerHeight + 1200) {
          appendShowAllBatch(showAllBatchSize);
        }
      }
      syncViewDock();
    });
  };
  window.addEventListener("scroll", scheduleCatalogScrollSync, { passive: true });
  window.addEventListener("resize", scheduleCatalogScrollSync, { passive: true });
  window.addEventListener("popstate", () => {
    const active = document.activeElement;
    const controlFocus = catalogControlFocusToken(active);
    const catalogHadFocus = Boolean(controlFocus)
      || grid.contains(active)
      || empty.contains(active)
      || pagination.contains(active)
      || viewToggle.contains(active)
      || viewDock.contains(active);
    closeSearchSuggestions();
    restoreUrl();
    setCatalogView(new URLSearchParams(location.search).get("view") === "discover" ? "discover" : readCatalogView());
    renderSearchTerms();
    renderSourceFilters();
    renderSortOptions();
    renderCategories();
    render({ historyMode: "replace", announce: true });
    if (!restoreCatalogControlFocus(controlFocus) && catalogHadFocus) focusCatalogResult();
  });

  document.querySelector("#clear-filters").addEventListener("click", resetFilters);
  splitClearFilters?.addEventListener("click", resetFilters);
  document.querySelector("#empty-reset").addEventListener("click", resetFilters);
}

init();
