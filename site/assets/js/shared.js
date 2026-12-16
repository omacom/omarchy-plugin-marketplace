import {
  applyTheme,
  pickerLayout,
  readStoredTheme,
  siteThemes,
  themeById,
  themePreviewPath,
} from "./themes.js?v=20261201-02";
import { repositoryPublisher } from "./search.js?v=20261216-06";

const accentColors = {
  lime: "#b7ef51",
  violet: "#a78bfa",
  amber: "#f4bd62",
  cyan: "#68d6e8",
  coral: "#f18c75",
  blue: "#74a7f7",
  mint: "#69d4a7",
  rose: "#e896ba"
};

export function accentColor(name) {
  return accentColors[name] || accentColors.lime;
}

function hexChannels(value) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value || "").trim());
  if (!match) return null;
  const hex = match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join("") : match[1];
  return [0, 2, 4].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

function relativeLuminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const value = channel / 255;
    return value <= .03928 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  return .2126 * red + .7152 * green + .0722 * blue;
}

export function contrastRatio(first, second) {
  const firstChannels = hexChannels(first);
  const secondChannels = hexChannels(second);
  if (!firstChannels || !secondChannels) return Number.NaN;
  const [lighter, darker] = [relativeLuminance(firstChannels), relativeLuminance(secondChannels)].sort((a, b) => b - a);
  return (lighter + .05) / (darker + .05);
}

// Keeps palette colors on theme surfaces: mixes toward black on light surfaces and white on dark ones
// until the minimum contrast is reached. Colors that already pass, or cannot be parsed, are unchanged.
export function legibleColor(color, surface, minimum = 3) {
  const base = hexChannels(color);
  const background = hexChannels(surface);
  if (!base || !background || contrastRatio(color, surface) >= minimum) return color;
  const target = relativeLuminance(background) > .18 ? 0 : 255;
  for (let step = 1; step <= 20; step += 1) {
    const mixed = `#${base.map((channel) => Math.round(channel + (target - channel) * step / 20).toString(16).padStart(2, "0")).join("")}`;
    if (contrastRatio(mixed, surface) >= minimum) return mixed;
  }
  return color;
}

const taxonomyTagNames = Object.freeze({
  ai: "AI",
  education: "Education",
  finance: "Finance",
  games: "Games",
  launcher: "Launcher",
  media: "Media",
  "power-management": "Power",
  security: "Security",
  system: "System",
  vpn: "VPN",
  workspaces: "Workspace",
});

export function displayTaxonomyTag(value) {
  const tag = String(value || "").trim();
  return taxonomyTagNames[tag] || tag;
}

export async function loadCatalog() {
  const response = await fetch("catalog.json", { cache: "no-store" });
  if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
  return response.json();
}

export function formatDate(value) {
  if (!value) return "Unknown";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

export function formatStars(value = 0) {
  return formatEngagementCount(value);
}

function engagementCount(value) {
  const count = Math.trunc(Number(value));
  return Number.isSafeInteger(count) && count >= 0 ? count : 0;
}

export function formatEngagementCount(value = 0) {
  const count = engagementCount(value);
  if (count < 1000) return String(count);
  if (count < 10_000) return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  if (count < 1_000_000) return `${Math.round(count / 1000)}k`;
  return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}

const textCollator = new Intl.Collator();
const parsedTimestampCache = new Map();

function cachedTimestamp(value) {
  if (!value) return Number.NaN;
  const cached = parsedTimestampCache.get(value);
  if (cached !== undefined) return cached;
  const parsed = Date.parse(value);
  if (parsedTimestampCache.size < 20000) parsedTimestampCache.set(value, parsed);
  return parsed;
}

export function comparePluginEngagement(first, second, stats = {}, metric = "views") {
  const key = ["views", "copies", "hearts"].includes(metric) ? metric : "views";
  const value = (plugin) => engagementCount(stats?.[plugin?.id]?.[key]);
  return value(second) - value(first)
    || textCollator.compare(String(first?.name || ""), String(second?.name || ""))
    || textCollator.compare(String(first?.id || ""), String(second?.id || ""));
}

export const installRateMinimumViews = 20;

// Install rate: install-command copies per plugin detail view. Plugins are ranked by the lower bound of the 95 %
// Wilson score interval, so a few views with a lucky copy cannot outrank a well-measured plugin. A copy can also
// come from a card without a detail view, so the rate is capped at 100 %. Plugins without an install command or
// with fewer than installRateMinimumViews views are not rated (-1).
export function installRateScore(plugin, stats = {}) {
  const hasCommand = Boolean(plugin?.builtIn ? plugin.officialCommand : plugin?.installCommand);
  const views = engagementCount(stats?.views);
  if (!hasCommand || views < installRateMinimumViews) return -1;
  const copies = Math.min(engagementCount(stats?.copies), views);
  // With zero copies the lower bound is exactly 0; the formula would round it to ±1e-17, and a negative value reads as unrated.
  if (!copies) return 0;
  const rate = copies / views;
  const z = 1.96;
  const center = rate + z * z / (2 * views);
  const margin = z * Math.sqrt((rate * (1 - rate) + z * z / (4 * views)) / views);
  return (center - margin) / (1 + z * z / views);
}

export function comparePluginInstallRate(first, second, stats = {}) {
  return installRateScore(second, stats?.[second?.id]) - installRateScore(first, stats?.[first?.id])
    || engagementCount(stats?.[second?.id]?.views) - engagementCount(stats?.[first?.id]?.views)
    || textCollator.compare(String(first?.name || ""), String(second?.name || ""))
    || textCollator.compare(String(first?.id || ""), String(second?.id || ""));
}

// Median install rate (copies per detail view, capped at 1) of all rated community plugins, as a fraction; null when none is rated.
export function medianInstallRate(plugins, stats = {}) {
  const rates = (plugins || [])
    .filter((plugin) => plugin && !plugin.builtIn && !plugin.placeholder && (plugin.sourceType || "community") === "community"
      && installRateScore(plugin, stats?.[plugin.id]) >= 0)
    .map((plugin) => {
      const views = engagementCount(stats[plugin.id].views);
      return Math.min(engagementCount(stats[plugin.id].copies), views) / views;
    })
    .sort((a, b) => a - b);
  if (!rates.length) return null;
  const middle = Math.floor(rates.length / 2);
  return rates.length % 2 ? rates[middle] : (rates[middle - 1] + rates[middle]) / 2;
}

// Hidden gems: verified, rated plugins with a screenshot that fewer people have seen (below the 75th percentile
// of detail views across community plugins) but that convince the ones who do, ordered by install rate.
export function selectHiddenGems(plugins, stats = {}, { limit = 3, viewShare = .75 } = {}) {
  const community = (plugins || []).filter((plugin) => plugin && !plugin.builtIn && !plugin.placeholder
    && (plugin.sourceType || "community") === "community");
  if (!community.length) return [];
  const views = community.map((plugin) => engagementCount(stats?.[plugin.id]?.views)).sort((a, b) => a - b);
  const threshold = views[Math.min(views.length - 1, Math.floor(views.length * viewShare))];
  return community
    .filter((plugin) => plugin.verificationStatus === "verified"
      && Boolean(plugin.previewThumbnail || plugin.previewImage)
      && installRateScore(plugin, stats?.[plugin.id]) >= 0
      && engagementCount(stats?.[plugin.id]?.views) < threshold)
    .sort((first, second) => comparePluginInstallRate(first, second, stats))
    .slice(0, limit);
}

function engagementMetric(type, count, detail) {
  const views = type === "views";
  const label = views ? "marketplace detail views" : "successful command copies";
  const tooltipLabel = views ? "Marketplace detail views" : "Successful command copies";
  const icon = views
    ? '<span class="engagement-glyph" aria-hidden="true"></span>'
    : '<span class="copy-icon engagement-copy-icon" aria-hidden="true"></span>';
  const visibleName = views ? "views" : "copies";
  const tooltip = detail
    ? ` title="${label}"`
    : `<span class="control-tooltip" role="tooltip" aria-hidden="true">${tooltipLabel}</span>`;
  return `<span class="engagement-metric${detail ? "" : " has-control-tooltip"}" data-engagement-metric="${type}"${detail ? tooltip : ""}><span class="engagement-visual" aria-hidden="true">${icon}<span data-engagement-value>${formatEngagementCount(count)}</span>${detail ? `<span class="engagement-name">${visibleName}</span>` : ""}</span><span class="sr-only" data-engagement-accessible>${count} ${label}</span>${detail ? "" : tooltip}</span>`;
}

export function engagementSummary(plugin, stats = {}, {
  detail = false,
  pending = false,
} = {}) {
  const views = engagementCount(stats.views);
  const copies = engagementCount(stats.copies);
  const hasCommand = Boolean(plugin?.builtIn ? plugin.officialCommand : plugin?.installCommand);
  return `<div class="plugin-engagement${detail ? " detail-engagement" : ""}${pending ? " is-pending" : ""}" data-plugin-engagement="${escapeHtml(plugin?.id || "")}"${pending ? ' aria-busy="true"' : ""}>${engagementMetric("views", views, detail)}${hasCommand ? engagementMetric("copies", copies, detail) : ""}</div>`;
}

export function pluginHeartButton(plugin, stats = {}, {
  detail = false,
  hearted = false,
  pending = false,
} = {}) {
  const pluginId = escapeHtml(plugin?.id || "");
  const pluginName = escapeHtml(plugin?.name || "plugin");
  const count = engagementCount(stats.hearts);
  const action = hearted ? "Heart sent" : "Send a heart";
  const tooltip = detail
    ? ""
    : `<span class="control-tooltip" data-heart-tooltip role="tooltip" aria-hidden="true">${action}</span>`;
  return `<button class="plugin-heart${detail ? " detail-heart" : " has-control-tooltip"}${hearted ? " is-hearted" : ""}${pending ? " is-pending" : ""}" type="button" data-plugin-heart="${pluginId}" data-plugin-name="${pluginName}" aria-label="${action} for ${pluginName}; ${count} anonymous hearts" aria-pressed="${hearted}"${pending ? ' aria-busy="true"' : ""}${hearted ? ' aria-disabled="true"' : ""}><span class="social-glyph heart-glyph" data-heart-glyph aria-hidden="true"></span><span class="social-count" data-heart-value aria-hidden="true">${formatEngagementCount(count)}</span>${tooltip}</button>`;
}

export function hidePendingEngagement(root) {
  root.querySelectorAll(".plugin-engagement.is-pending, .plugin-heart.is-pending").forEach((element) => {
    element.hidden = true;
    element.classList.remove("is-pending");
    element.removeAttribute("aria-busy");
  });
}

export function updatePluginHeart(root, pluginId, stats = {}, {
  animate = false,
  hearted = false,
} = {}) {
  const count = engagementCount(stats.hearts);
  root.querySelectorAll("[data-plugin-heart]").forEach((button) => {
    if (button.dataset.pluginHeart !== pluginId) return;
    button.hidden = false;
    button.classList.remove("is-pending");
    button.classList.toggle("is-hearted", hearted);
    button.removeAttribute("aria-busy");
    button.setAttribute("aria-pressed", String(hearted));
    button.disabled = false;
    if (hearted) button.setAttribute("aria-disabled", "true");
    else button.removeAttribute("aria-disabled");
    const action = hearted ? "Heart sent" : "Send a heart";
    button.setAttribute("aria-label", `${action} for ${button.dataset.pluginName || "plugin"}; ${count} anonymous hearts`);
    const tooltip = button.querySelector("[data-heart-tooltip]");
    if (tooltip) {
      tooltip.textContent = action;
      positionControlTooltip(button);
    }
    const value = button.querySelector("[data-heart-value]");
    if (value) value.textContent = formatEngagementCount(count);
    if (!animate) return;
    button.classList.remove("is-celebrating");
    void button.offsetWidth;
    button.classList.add("is-celebrating");
    button.addEventListener("animationend", () => {
      button.classList.remove("is-celebrating");
    }, { once: true });
  });
}

const controlTooltipRoots = new WeakSet();
const controlTooltipDocuments = new WeakSet();

// A tooltip that sticks out of a horizontal scroller (the hidden-gems carousel) grows its scroll width and shifts it,
// so it stays inside the nearest one when it fits there; otherwise only the viewport bounds it.
function tooltipBounds(host, tooltipWidth, viewportWidth) {
  const viewport = { left: 8, right: viewportWidth - 8 };
  const view = host.ownerDocument.defaultView;
  for (let node = host.parentElement; node && node !== host.ownerDocument.body; node = node.parentElement) {
    const overflowX = view.getComputedStyle(node).overflowX;
    if (overflowX !== "auto" && overflowX !== "scroll") continue;
    const rect = node.getBoundingClientRect();
    const bounds = { left: Math.max(viewport.left, rect.left), right: Math.min(viewport.right, rect.right) };
    return bounds.right - bounds.left >= tooltipWidth ? bounds : viewport;
  }
  const card = host.closest?.(".plugin-card");
  if (card) {
    const rect = card.getBoundingClientRect();
    const inset = 8;
    const cardBounds = {
      left: Math.max(viewport.left, rect.left + inset),
      right: Math.min(viewport.right, rect.right - inset),
    };
    if (cardBounds.right - cardBounds.left >= tooltipWidth) return cardBounds;
  }
  return viewport;
}

export function positionTooltip(host, tooltip) {
  const hostRect = host.getBoundingClientRect();
  const tooltipWidth = tooltip.getBoundingClientRect().width;
  const viewportWidth = host.ownerDocument.documentElement.clientWidth;
  const bounds = tooltipBounds(host, tooltipWidth, viewportWidth);
  const originLeft = hostRect.left + host.clientLeft;
  const centered = (hostRect.width - tooltipWidth) / 2 - host.clientLeft;
  const minimum = bounds.left - originLeft;
  const maximum = bounds.right - originLeft - tooltipWidth;
  const clamped = Math.min(Math.max(centered, minimum), maximum);
  const positioned = clamped <= minimum
    ? Math.ceil(clamped)
    : clamped >= maximum
      ? Math.floor(clamped)
      : Math.round(clamped);
  tooltip.style.right = "auto";
  tooltip.style.left = `${positioned}px`;
}

function positionControlTooltip(host) {
  const tooltip = host.querySelector(":scope > .control-tooltip");
  if (tooltip) positionTooltip(host, tooltip);
}

export function setupControlTooltips(root) {
  root.querySelectorAll(".has-control-tooltip").forEach((host) => {
    if (host.dataset.controlTooltipReady === "true") return;
    host.dataset.controlTooltipReady = "true";
    const show = () => {
      host.classList.remove("is-tooltip-dismissed");
      positionControlTooltip(host);
    };
    host.addEventListener("pointerenter", show);
    host.addEventListener("focusin", show);
  });

  if (!controlTooltipRoots.has(root)) {
    controlTooltipRoots.add(root);
    root.ownerDocument.defaultView?.addEventListener("resize", () => {
      root.querySelectorAll(".has-control-tooltip").forEach((host) => {
        if (host.matches(":hover, :focus-within")) return;
        const tooltip = host.querySelector(":scope > .control-tooltip");
        if (!tooltip) return;
        tooltip.style.left = "";
        tooltip.style.right = "";
      });
      root.querySelectorAll(".has-control-tooltip:hover, .has-control-tooltip:focus-within")
        .forEach(positionControlTooltip);
    });
  }

  const documentRef = root.ownerDocument;
  if (!controlTooltipDocuments.has(documentRef)) {
    controlTooltipDocuments.add(documentRef);
    documentRef.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      documentRef.querySelectorAll(".has-control-tooltip:hover, .has-control-tooltip:focus-within")
        .forEach((host) => host.classList.add("is-tooltip-dismissed"));
    });
  }
}

export function updateEngagementSummary(root, pluginId, stats = {}) {
  const values = {
    views: engagementCount(stats.views),
    copies: engagementCount(stats.copies),
  };
  root.querySelectorAll("[data-plugin-engagement]").forEach((summary) => {
    if (summary.dataset.pluginEngagement !== pluginId) return;
    summary.hidden = false;
    summary.classList.remove("is-pending");
    summary.removeAttribute("aria-busy");
    summary.querySelectorAll("[data-engagement-metric]").forEach((metric) => {
      const type = metric.dataset.engagementMetric;
      if (!Object.hasOwn(values, type)) return;
      const count = values[type];
      const label = type === "views" ? "marketplace detail views" : "successful command copies";
      const value = metric.querySelector("[data-engagement-value]");
      if (value) value.textContent = formatEngagementCount(count);
      const accessible = metric.querySelector("[data-engagement-accessible]");
      if (accessible) accessible.textContent = `${count} ${label}`;
    });
  });
}

export function listingTime(plugin) {
  if (plugin?.listedAt) return cachedTimestamp(plugin.listedAt);
  if (plugin?.addedAt) return cachedTimestamp(`${plugin.addedAt}T00:00:00Z`);
  return Number.NaN;
}

export function currentHashId() {
  const raw = location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function isRecentlyAdded(plugin, now = Date.now(), windowHours = 12) {
  if (plugin?.builtIn || plugin?.placeholder) return false;
  const listedAt = listingTime(plugin);
  if (!Number.isFinite(listedAt)) return false;
  const age = now - listedAt;
  return age >= 0 && age < windowHours * 60 * 60 * 1000;
}

export function isRecentlyUpdated(plugin, now = Date.now(), windowHours = 12) {
  if (!plugin?.versionUpdatedAt || plugin?.builtIn || plugin?.placeholder) return false;
  const updatedAt = Date.parse(plugin.versionUpdatedAt);
  if (!Number.isFinite(updatedAt)) return false;
  const age = now - updatedAt;
  return age >= 0 && age < windowHours * 60 * 60 * 1000;
}

const hourMs = 60 * 60 * 1000;

export function recentListings(plugins, now = Date.now(), windowHours = 24) {
  return (plugins || [])
    .filter((plugin) => {
      if (!plugin || plugin.builtIn || plugin.placeholder || (plugin.sourceType || "community") !== "community") return false;
      const age = now - listingTime(plugin);
      return age >= 0 && age < windowHours * hourMs;
    })
    .sort((a, b) => listingTime(b) - listingTime(a) || textCollator.compare(String(a.name || ""), String(b.name || "")));
}

export function versionUpdateTime(plugin) {
  const detectedAt = cachedTimestamp(plugin?.versionUpdatedAt);
  const pushedAt = cachedTimestamp(plugin?.repositoryUpdatedAt);
  return Number.isFinite(pushedAt) ? Math.min(detectedAt, pushedAt) : detectedAt;
}

export function compareRecentlyUpdated(a, b) {
  return (versionUpdateTime(b) || 0) - (versionUpdateTime(a) || 0)
    || (cachedTimestamp(b?.repositoryUpdatedAt) || 0) - (cachedTimestamp(a?.repositoryUpdatedAt) || 0)
    || textCollator.compare(String(a?.name || ""), String(b?.name || ""));
}

export function recentUpdates(plugins, now) {
  const publishers = new Set();
  return updatedListings(plugins, now, 7 * 24)
    .sort(compareRecentlyUpdated)
    .filter((plugin) => {
      const publisher = repositoryPublisher(plugin.repo).toLowerCase();
      if (!publisher) return true;
      if (publishers.has(publisher)) return false;
      publishers.add(publisher);
      return true;
    })
    .slice(0, 48);
}

export function updatedListings(plugins, now, windowHours) {
  return (plugins || []).filter((plugin) => {
    if (!plugin || plugin.builtIn || plugin.placeholder || (plugin.sourceType || "community") !== "community") return false;
    const updatedAt = Date.parse(plugin.versionUpdatedAt);
    if (!Number.isFinite(updatedAt) || updatedAt - listingTime(plugin) < 24 * hourMs) return false;
    const age = now - versionUpdateTime(plugin);
    return age >= 0 && age < windowHours * hourMs;
  });
}

export function catalogAuthorCount(plugins) {
  return new Set((plugins || []).map((plugin) => repositoryPublisher(plugin?.repo).toLowerCase()).filter(Boolean)).size;
}

export function listingAgeLabel(plugin, now = Date.now()) {
  return ageLabel(listingTime(plugin), now);
}

export function ageLabel(time, now = Date.now()) {
  const age = now - time;
  if (!Number.isFinite(age) || age < 0) return "";
  const minutes = Math.floor(age / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h ago` : `${Math.floor(hours / 24)}d ago`;
}

export function pluginVersionLabel(plugin) {
  if (plugin?.placeholder || !plugin?.version) return "";
  const version = String(plugin.version).trim();
  if (!version) return "";
  return `manifest ${/^v\d/i.test(version) ? version : `v${version}`}`;
}

function fullCommit(value) {
  return /^[a-f0-9]{40}$/i.test(value || "") ? value.toLowerCase() : "";
}

export function listingCommitComparison(plugin) {
  const listingCommit = fullCommit(plugin?.listingValidatedCommit);
  const upstreamCommit = fullCommit(plugin?.upstreamObservedCommit)
    || fullCommit(plugin?.upstreamValidatedCommit);
  const comparison = !listingCommit || !upstreamCommit
    ? "unknown"
    : upstreamCommit === listingCommit
      ? "unchanged"
      : "changed";
  return { listingCommit, upstreamCommit, comparison };
}

export function hasExactVerificationSnapshot(plugin) {
  const verificationCommit = fullCommit(plugin?.verificationCommit);
  const { listingCommit } = listingCommitComparison(plugin);
  return plugin?.verificationSnapshotStatus === "verified"
    && Boolean(verificationCommit)
    && verificationCommit === listingCommit;
}

export function matchesVerificationStatus(plugin, status) {
  return !plugin?.builtIn
    && plugin?.repositoryLayout !== "suite"
    && plugin?.verificationStatus === status;
}

const omarchyCompatIssueLabels = Object.freeze({
  "qt612-unqualified-color": "Qt 6.12 unqualified Color.*",
  "legacy-bg-fg-color-key": "removed Color.bg / Color.fg",
  "third-party-service-restricted": "restricted serviceFor() lookup",
  "third-party-registry-restricted": "restricted pluginRegistry internal",
  "second-quickshell-process": "spawns second Quickshell",
});

export function pluginOmarchyCompatState(plugin) {
  if (!plugin || plugin.builtIn || plugin.placeholder) return null;
  const compat = plugin.omarchyCompat;
  if (!compat || typeof compat !== "object") return null;
  if (compat.status === "ready") {
    return {
      status: "ready",
      label: "Compatible",
      detailLabel: "Compatible",
      tone: "is-passed",
      issues: [],
      issueSummaries: [],
      explanation: "Static QML check passed for current Omarchy. Not a runtime test or security audit.",
    };
  }
  if (compat.status === "needs-fixes") {
    const issueIds = Array.isArray(compat.issues)
      ? compat.issues.filter((id) => typeof id === "string" && id.trim())
      : [];
    const issueSummaries = issueIds.map((id) => omarchyCompatIssueLabels[id] || id);
    return {
      status: "needs-fixes",
      label: "Needs update",
      detailLabel: "Needs update",
      tone: "is-caution",
      issues: issueIds,
      issueSummaries,
      explanation: issueSummaries.length
        ? `Static check: ${issueSummaries.join("; ")}. Not a runtime test or security audit.`
        : "Static QML compatibility issues found for current Omarchy. Not a runtime test or security audit.",
    };
  }
  return null;
}

export function matchesOmarchyCompat(plugin, filter) {
  if (filter !== "ready") return true;
  if (plugin?.builtIn) return true;
  return plugin?.omarchyCompat?.status === "ready";
}

export function compatCheckerUrl(plugin) {
  let safeRepo = "";
  try {
    const parsed = new URL(String(plugin?.repo || ""));
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === "https:" && (host === "github.com" || host === "www.github.com")) {
      safeRepo = parsed.toString();
    }
  } catch {
    return "";
  }
  if (!safeRepo) return "";
  const params = new URLSearchParams({ repo: safeRepo });
  const manifestPath = String(plugin?.manifestPath || "").trim().replace(/^\.\//, "");
  if (manifestPath && manifestPath !== "manifest.json" && /^[A-Za-z0-9._-]+\/manifest\.json$/i.test(manifestPath) && !manifestPath.includes("..")) {
    params.set("manifest", manifestPath);
  }
  return `publish.html?${params.toString()}#check-plugin`;
}

export function pluginVerificationState(plugin) {
  if (plugin?.builtIn) return null;
  if (plugin?.verificationStatus === "verified") {
    return {
      status: "verified",
      label: "Verified",
      explanation: plugin?.verificationMethod === "maintainer-reviewed"
        ? "A marketplace maintainer reviewed the reported capabilities for the listed commit. This is not a security audit."
        : "Automated checks passed for the listed commit. This is not a security audit.",
    };
  }
  return {
    status: "unverified",
    label: "Unverified",
    explanation: "No current verification record is available for the listed commit. This does not mean the plugin is malicious.",
  };
}

export function pluginVerificationDetailState(plugin) {
  if (plugin?.builtIn || plugin?.repositoryLayout === "suite") return null;
  if (
    hasExactVerificationSnapshot(plugin)
    && (
      plugin?.verificationStatus === "verified"
      || plugin?.verificationCoverage === "update-unverified"
    )
  ) {
    const verifiedCommit = fullCommit(plugin.verificationCommit);
    const { upstreamCommit } = listingCommitComparison(plugin);
    const updateUnverified = plugin?.verificationCoverage === "update-unverified"
      || !upstreamCommit
      || upstreamCommit !== verifiedCommit;
    if (updateUnverified) {
      return {
        status: "unverified",
        coverage: "update-unverified",
        label: "Snapshot verified. Update unverified",
        markerLabels: ["Snapshot verified", "Update unverified"],
        explanation: upstreamCommit
          ? "The current upstream commit differs from the verified snapshot. The update and mutable upstream install command are not covered by that verification."
          : "The current upstream commit could not be confirmed. The mutable upstream install command is not covered by the snapshot verification.",
      };
    }
    return {
      status: "verified",
      coverage: "snapshot-verified",
      label: "Snapshot verified",
      markerLabels: ["Snapshot verified"],
      explanation: plugin?.verificationMethod === "maintainer-reviewed"
        ? "A marketplace maintainer reviewed the reported findings and capabilities for this exact snapshot. The mutable upstream install command is not commit-bound. This is not a security audit."
        : "Automated checks passed for this exact snapshot. The mutable upstream install command is not commit-bound. This is not a security audit.",
    };
  }
  return {
    status: "unverified",
    coverage: "unverified",
    label: "Unverified",
    markerLabels: ["Unverified"],
    explanation: "No current verification record is available for the listed snapshot. This does not mean the plugin is malicious.",
  };
}

export function listingCheckState(plugin) {
  const { upstreamCommit, comparison } = listingCommitComparison(plugin);

  if (plugin?.upstreamCheckStatus === "passed") {
    return {
      statusLabel: "Passed",
      statusTone: "is-passed",
      commitLabel: "Checked commit",
      checkedCommit: upstreamCommit,
      comparison,
    };
  }

  if (plugin?.upstreamCheckStatus === "failed") {
    return {
      statusLabel: "Failed",
      statusTone: "is-failed",
      commitLabel: "Checked commit",
      checkedCommit: upstreamCommit,
      lastCompatibleCommit: fullCommit(plugin.upstreamValidatedCommit),
      comparison,
    };
  }

  return {
    statusLabel: "Status unknown",
    statusTone: "is-caution",
    commitLabel: "Last compatible",
    checkedCommit: fullCommit(plugin?.upstreamValidatedCommit),
    lastSuccessfulAt: plugin?.upstreamValidatedAt,
    comparison: "unknown",
  };
}

export const engagementRankMetrics = Object.freeze(["hearts", "copies", "views", "stars"]);

export function engagementRanks(plugins, stats = {}) {
  const starsById = new Map(plugins.map((plugin) => [plugin.id, Number(plugin.stars) || 0]));
  const ids = plugins.map((plugin) => plugin.id);
  const metricValues = {
    hearts: new Map(),
    copies: new Map(),
    views: new Map(),
    stars: starsById,
  };
  const ranked = [];
  const copiesEligible = new Set();
  for (const plugin of plugins) {
    const { id } = plugin;
    const entry = stats[id];
    const hearts = Number(entry?.hearts) || 0;
    const copies = Number(entry?.copies) || 0;
    const views = Number(entry?.views) || 0;
    const stars = starsById.get(id) || 0;
    metricValues.hearts.set(id, hearts);
    metricValues.copies.set(id, copies);
    metricValues.views.set(id, views);
    if (hearts > 0 || copies > 0 || views > 0 || stars > 0) {
      ranked.push(id);
      if (plugin.installAvailable !== false || Boolean(plugin.installCommand) || copies > 0) {
        copiesEligible.add(id);
      }
    }
  }
  const ranks = new Map(ids.map((id) => [id, {
    total: ranked.length, hearts: null, copies: null, views: null, stars: null, overall: null,
  }]));
  const compareIds = (a, b) => textCollator.compare(a, b);
  engagementRankMetrics.forEach((metric) => {
    const values = metricValues[metric];
    const pool = metric === "copies" ? ranked.filter((id) => copiesEligible.has(id)) : ranked;
    const ordered = [...pool].sort((a, b) => (values.get(b) || 0) - (values.get(a) || 0) || compareIds(a, b));
    let rank = 0;
    let previous = null;
    for (let index = 0; index < ordered.length; index += 1) {
      const id = ordered[index];
      const value = values.get(id) || 0;
      if (value !== previous) rank = index + 1;
      previous = value;
      ranks.get(id)[metric] = rank;
    }
  });
  const scoreById = new Map();
  for (const id of ranked) {
    const r = ranks.get(id);
    const score = r.copies === null
      ? (r.hearts + r.views + r.stars) * 4
      : (r.hearts + r.copies + r.views + r.stars) * 3;
    scoreById.set(id, score);
  }
  const overall = [...ranked].sort((a, b) => scoreById.get(a) - scoreById.get(b) || compareIds(a, b));
  let rank = 0;
  let previous = null;
  for (let index = 0; index < overall.length; index += 1) {
    const id = overall[index];
    const value = scoreById.get(id);
    if (value !== previous) rank = index + 1;
    previous = value;
    ranks.get(id).overall = rank;
  }
  return ranks;
}

export function splitViewPageSize(gridWidth, { tileWidth = 140, rows = 3, fallbackColumns = 5 } = {}) {
  const columns = gridWidth > 0 ? Math.max(1, Math.floor(gridWidth / tileWidth)) : fallbackColumns;
  return columns * rows;
}

export function readCatalogView(storage = globalThis.localStorage) {
  try {
    return storage?.getItem("omarchy-catalog-view") === "split" ? "split" : "cards";
  } catch {
    return "cards";
  }
}

export function storeCatalogView(view, storage = globalThis.localStorage) {
  try {
    storage?.setItem("omarchy-catalog-view", view === "split" ? "split" : "cards");
  } catch {
    /* storage unavailable */
  }
}

export function paginationState(totalItems, requestedPage = 1, pageSize = 9) {
  const total = Math.max(0, Math.trunc(Number(totalItems)) || 0);
  const size = Math.max(1, Math.trunc(Number(pageSize)) || 1);
  const totalPages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(totalPages, Math.max(1, Math.trunc(Number(requestedPage)) || 1));
  const start = (page - 1) * size;

  return {
    page,
    totalPages,
    start,
    end: Math.min(start + size, total),
    hasPrevious: page > 1,
    hasNext: page < totalPages,
  };
}

export function catalogViewControls(totalItems, showAll, pageSize = 100, { inCatalog = true } = {}) {
  const total = Math.max(0, Math.trunc(Number(totalItems)) || 0);
  const size = Math.max(1, Math.trunc(Number(pageSize)) || 1);
  const dockVisible = Boolean(showAll) || (Boolean(inCatalog) && total > 0);
  return {
    paginationHidden: Boolean(showAll) || total <= size,
    browseAllHidden: Boolean(showAll) || total <= size,
    dockHidden: !dockVisible,
    reserveDockSpace: dockVisible,
  };
}

export function appendCatalogViewState(params, { showAll = false, page = 1 } = {}) {
  params.delete("view");
  params.delete("page");
  if (showAll) params.set("view", "all");
  else if (page > 1) params.set("page", String(page));
  return params;
}

export function readCatalogViewState(params) {
  const showAll = params.get("view") === "all";
  return {
    showAll,
    page: showAll
      ? 1
      : Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
  };
}

export function setupSectionNavigation({
  sectionSelector,
  linkSelector,
  markerRatio = 0.55,
  markerMax = Number.POSITIVE_INFINITY,
  activateLastAtPageEnd = true,
}) {
  const sections = [...document.querySelectorAll(sectionSelector)];
  const links = [...document.querySelectorAll(linkSelector)];
  if (!sections.length || !links.length) return () => {};

  let frame = 0;
  let pinnedId = "";
  let pinTimer = 0;

  const setActive = (id) => {
    for (const link of links) {
      const sectionIds = link.dataset.sectionIds
        ?.trim()
        .split(/\s+/)
        .filter(Boolean) || [link.hash.slice(1)];
      const active = sectionIds.includes(id);
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };

  const update = () => {
    frame = 0;
    const atPageEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    let active = sections[0];

    if (activateLastAtPageEnd && atPageEnd) {
      active = sections.at(-1);
    } else {
      const marker = window.scrollY + Math.min(markerMax, window.innerHeight * markerRatio);
      for (const section of sections) {
        const sectionTop = section.getBoundingClientRect().top + window.scrollY;
        if (sectionTop <= marker) active = section;
        else break;
      }
    }

    if (!pinnedId) setActive(active.id);
  };

  const scheduleUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  const pinSection = (id) => {
    pinnedId = id;
    window.clearTimeout(pinTimer);
    pinTimer = window.setTimeout(() => {
      pinnedId = "";
    }, 900);
    setActive(id);
  };

  for (const link of links) {
    link.addEventListener("click", () => pinSection(link.hash.slice(1)));
  }
  const releasePinnedSection = () => {
    if (!pinnedId) return;
    window.clearTimeout(pinTimer);
    pinnedId = "";
    scheduleUpdate();
  };
  const releaseOnNavigationKey = (event) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) {
      releasePinnedSection();
    }
  };
  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("wheel", releasePinnedSection, { passive: true });
  window.addEventListener("touchstart", releasePinnedSection, { passive: true });
  window.addEventListener("keydown", releaseOnNavigationKey);
  const handleHashChange = () => {
    const id = currentHashId();
    if (sections.some((section) => section.id === id)) {
      pinSection(id);
    }
  };
  window.addEventListener("hashchange", handleHashChange);

  const initialId = currentHashId();
  if (sections.some((section) => section.id === initialId)) {
    pinSection(initialId);
  } else {
    update();
  }

  return () => {
    if (frame) window.cancelAnimationFrame(frame);
    window.clearTimeout(pinTimer);
    window.removeEventListener("scroll", scheduleUpdate);
    window.removeEventListener("resize", scheduleUpdate);
    window.removeEventListener("wheel", releasePinnedSection);
    window.removeEventListener("touchstart", releasePinnedSection);
    window.removeEventListener("keydown", releaseOnNavigationKey);
    window.removeEventListener("hashchange", handleHashChange);
  };
}

export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function setupThemeToggle() {
  const toggle = document.querySelector(".theme-toggle");
  if (!toggle) return;
  const header = toggle.closest(".market-header, .doc-topbar") || document.body;
  const label = toggle.querySelector(".theme-toggle-label");
  const compact = () => window.matchMedia("(max-width: 760px)").matches;

  const picker = document.createElement("div");
  picker.className = "theme-picker";
  picker.hidden = true;
  picker.setAttribute("aria-label", "Choose an Omarchy theme");
  picker.innerHTML = `
    <div class="theme-picker-strip">${siteThemes.map((theme) => `
      <button class="theme-picker-item" type="button" tabindex="-1" aria-pressed="false" data-theme-value="${escapeHtml(theme.id)}" aria-label="${escapeHtml(theme.name)}">
        <span class="theme-picker-pane" style="--pane-bg:${escapeHtml(theme.bg)};--pane-accent:${escapeHtml(theme.accent)}">${
          themePreviewPath(theme)
            ? `<img data-src="${escapeHtml(themePreviewPath(theme))}" alt="" width="800" height="450" loading="lazy" decoding="async" draggable="false">`
            : `<span class="theme-picker-swatch" aria-hidden="true"><b></b><i></i><i></i><i></i></span>`
        }<span class="theme-picker-name" aria-hidden="true">${escapeHtml(theme.name)}</span><i class="theme-picker-shade" aria-hidden="true"></i></span>
      </button>`).join("")}
    </div>
    <p class="theme-picker-label" role="status" aria-live="polite" aria-atomic="true"><b></b><span class="theme-picker-help">←→ browse · enter apply · esc cancel</span></p>`;
  if (header === document.body) document.body.append(picker);
  else header.after(picker);
  const strip = picker.querySelector(".theme-picker-strip");
  const options = [...picker.querySelectorAll("[data-theme-value]")];
  const status = picker.querySelector(".theme-picker-label b");
  let selected = 0;
  let committed = readStoredTheme();
  let wheelAcc = 0;
  let previewsLoaded = false;
  let restoreFocusElement = null;

  const reflect = () => {
    const current = themeById(document.documentElement.dataset.theme);
    if (label) label.textContent = current.name;
    toggle.setAttribute("aria-label", `Choose color theme; current ${current.name}`);
    options.forEach((option) => {
      option.setAttribute("aria-pressed", String(option.dataset.themeValue === current.id));
    });
  };
  const loadPreviews = () => {
    if (previewsLoaded) return;
    previewsLoaded = true;
    picker.querySelectorAll("img[data-src]").forEach((img) => { img.src = img.dataset.src; });
  };
  const layout = () => {
    const top = header === document.body ? 0 : Math.max(0, Math.round(header.getBoundingClientRect().bottom));
    picker.style.top = `${top}px`;
    if (compact()) {
      strip.style.removeProperty("height");
      options.forEach((option) => {
        option.hidden = false;
        ["left", "top", "width", "height", "z-index"].forEach((property) => option.style.removeProperty(property));
      });
      return;
    }
    const result = pickerLayout(options.length, selected, strip.clientWidth || window.innerWidth);
    strip.style.height = `${result.height}px`;
    result.items.forEach((item, index) => {
      const option = options[index];
      option.style.left = `${item.left}px`;
      option.style.top = `${item.top}px`;
      option.style.width = `${item.width}px`;
      option.style.height = `${item.height}px`;
      option.style.zIndex = String(item.zIndex);
      option.hidden = item.hidden;
    });
  };
  const preview = () => {
    const option = options[selected];
    applyTheme(option.dataset.themeValue, { persist: false });
    status.textContent = `Previewing ${themeById(option.dataset.themeValue).name}`;
    options.forEach((other, index) => {
      other.classList.toggle("is-selected", index === selected);
      other.tabIndex = index === selected ? 0 : -1;
    });
  };
  const focusOption = () => {
    const option = options[selected];
    option?.focus({ preventScroll: !compact() });
    if (compact()) option?.scrollIntoView({ block: "nearest" });
  };
  const close = () => {
    picker.hidden = true;
    picker.classList.remove("is-ready");
    toggle.setAttribute("aria-expanded", "false");
    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("click", onDocumentClick);
  };
  const restoreFocus = () => {
    const target = restoreFocusElement?.isConnected ? restoreFocusElement : toggle;
    target.focus({ preventScroll: true });
    restoreFocusElement = null;
  };
  const apply = ({ restore = false } = {}) => {
    committed = applyTheme(options[selected].dataset.themeValue).id;
    reflect();
    close();
    if (restore) restoreFocus();
  };
  const cancel = ({ restore = false } = {}) => {
    applyTheme(committed);
    reflect();
    close();
    if (restore) restoreFocus();
  };
  const move = (direction) => {
    selected = (selected + direction + options.length) % options.length;
    preview();
    layout();
    focusOption();
  };
  const open = () => {
    const active = document.activeElement;
    restoreFocusElement = active instanceof HTMLElement && active !== document.body ? active : toggle;
    loadPreviews();
    committed = themeById(document.documentElement.dataset.theme).id;
    selected = Math.max(0, options.findIndex((option) => option.dataset.themeValue === committed));
    picker.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("click", onDocumentClick);
    preview();
    layout();
    focusOption();
    window.requestAnimationFrame(() => picker.classList.add("is-ready"));
  };
  const onKeydown = (event) => {
    if (!["Escape", "Enter", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      cancel({ restore: true });
      return;
    }
    if (!picker.contains(event.target)) return;
    event.preventDefault();
    if (event.key === "Enter") apply({ restore: true });
    else move(event.key === "ArrowLeft" ? -1 : 1);
  };
  const onDocumentClick = (event) => {
    if (picker.contains(event.target) || toggle.contains(event.target)) return;
    cancel();
  };

  options.forEach((option, index) => {
    option.addEventListener("click", () => {
      if (compact() || index === selected) {
        selected = index;
        preview();
        apply({ restore: true });
        return;
      }
      selected = index;
      preview();
      layout();
    });
  });
  picker.addEventListener("wheel", (event) => {
    if (compact()) return;
    event.preventDefault();
    wheelAcc += event.deltaY + event.deltaX;
    if (Math.abs(wheelAcc) >= 60) {
      move(wheelAcc > 0 ? 1 : -1);
      wheelAcc = 0;
    }
  }, { passive: false });
  picker.addEventListener("focusout", () => {
    window.requestAnimationFrame(() => {
      if (picker.hidden) return;
      const focused = document.activeElement;
      if (!picker.contains(focused) && focused !== toggle) cancel();
    });
  });
  window.addEventListener("resize", () => {
    if (!picker.hidden) layout();
  });
  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing = /^(input|textarea|select)$/i.test(target?.tagName || "") || target?.isContentEditable;
    if (event.key.toLowerCase() !== "t" || event.metaKey || event.ctrlKey || event.altKey || typing) return;
    event.preventDefault();
    if (picker.hidden) open();
    else cancel({ restore: true });
  });
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-haspopup", "true");
  toggle.addEventListener("click", () => {
    if (picker.hidden) open();
    else cancel();
  });

  applyTheme(readStoredTheme(), { persist: false });
  reflect();
}

let toastTimer;
const copyLabelStates = new WeakMap();

export function findCopyLabel(button) {
  return button?.querySelector("[data-copy-label]")
    ?? button?.querySelector('.copy-button > span:not([aria-hidden="true"])');
}

export function showCopiedState(label, icon, duration = 1400) {
  if (!label) return;
  const previous = copyLabelStates.get(label);
  const original = previous?.original ?? label.textContent;
  const activeIcon = icon ?? previous?.icon;
  if (previous) clearTimeout(previous.timer);
  label.textContent = "Copied";
  activeIcon?.classList.add("is-copied");
  const timer = setTimeout(() => {
    label.textContent = original;
    activeIcon?.classList.remove("is-copied");
    copyLabelStates.delete(label);
  }, duration);
  copyLabelStates.set(label, { original, timer, icon: activeIcon });
}

export function showToast(message = "Copied to clipboard") {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
}

export async function writeClipboard(value, {
  clipboard = globalThis.navigator?.clipboard,
  documentRef = globalThis.document,
} = {}) {
  try {
    if (!clipboard?.writeText) throw new Error("Clipboard API unavailable");
    await clipboard.writeText(value);
    return true;
  } catch {
    if (!documentRef?.createElement || !documentRef?.body) return false;
    const area = documentRef.createElement("textarea");
    area.value = value;
    area.style.position = "fixed";
    area.style.opacity = "0";
    documentRef.body.append(area);
    area.select();
    try {
      return Boolean(documentRef.execCommand?.("copy"));
    } catch {
      return false;
    } finally {
      area.remove();
    }
  }
}

export async function copyText(value, button) {
  if (!value) return false;
  if (!await writeClipboard(value)) {
    showToast("Copy failed. Select and copy manually.");
    return false;
  }

  const label = findCopyLabel(button);
  showCopiedState(label, button?.querySelector(".copy-icon"));
  showToast("Copied to clipboard");
  return true;
}

export function setupCopyButtons(root = document) {
  root.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyText(button.dataset.copy, button));
  });
}

export function starIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></svg>';
}

export function clockIcon() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>';
}

export function xMarkIcon(className = "x-share-icon") {
  return `<svg class="${escapeHtml(className)}" viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
}

export function pluginShareIntentUrl(plugin) {
  const id = String(plugin?.id || "").trim();
  const url = id
    ? `https://plugins.omarchy.org/plugin.html?id=${encodeURIComponent(id)}`
    : "https://plugins.omarchy.org/";
  const name = String(plugin?.name || id || "this Omarchy plugin").trim();
  const rawAuthor = String(plugin?.author || "").replace(/^@+/, "").trim();
  const by = rawAuthor && !plugin?.builtIn ? ` by ${rawAuthor}` : "";
  const summary = String(plugin?.description || "").replace(/\s+/g, " ").trim();
  const shortSummary = summary.length > 110 ? `${summary.slice(0, 107).trimEnd()}…` : summary;
  const text = shortSummary
    ? `${name}${by} — ${shortSummary} #Omarchy`
    : `Check out ${name}${by} on Omarchy Plugins #Omarchy`;
  const params = new URLSearchParams({ text, url });
  return `https://x.com/intent/post?${params.toString()}`;
}
