import {
  accentColor,
  compatCheckerUrl,
  copyText,
  currentHashId,
  displayTaxonomyTag,
  engagementSummary,
  escapeHtml,
  formatDate,
  formatStars,
  hasExactVerificationSnapshot,
  hidePendingEngagement,
  listingCheckState,
  listingCommitComparison,
  loadCatalog,
  pluginHeartButton,
  pluginOmarchyCompatState,
  pluginShareIntentUrl,
  pluginVerificationDetailState,
  pluginVersionLabel,
  setupControlTooltips,
  setupSectionNavigation,
  setupThemeToggle,
  showToast,
  updateEngagementSummary,
  updatePluginHeart,
  xMarkIcon
} from "./shared.js?v=20261221-01";
import {
  engagementApiBaseUrl,
  hasPluginHeart,
  loadEngagementStats,
  recordPluginCopy,
  recordPluginHeart,
  recordPluginView,
} from "./engagement.js?v=20261221-01";
import { repositoryPublisher } from "./search.js?v=20261221-01";

function safeGitHubWebUrl(value) {
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:"
      || url.hostname !== "github.com"
      || url.username
      || url.password
      || url.port
    ) return "";
    return url.href;
  } catch {
    return "";
  }
}

function safeExternalWebUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "";
    return url.href;
  } catch {
    return "";
  }
}

function githubMarkIcon(className = "detail-github-icon") {
  return `<svg class="${className}" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .2a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38l-.01-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.42 7.42 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48l-.01 2.2c0 .21.15.46.55.38A8.01 8.01 0 0 0 8 .2Z"/></svg>`;
}

function authorLink(plugin) {
  const login = repositoryPublisher(plugin.repo);
  if (!login || plugin.builtIn) return escapeHtml(plugin.author);
  return `<a href="index.html?${new URLSearchParams({ author: login })}" aria-label="Show all plugins by @${escapeHtml(login)}">${escapeHtml(plugin.author)}</a>`;
}

function marketplaceInstallAvailable(plugin) {
  return Boolean(plugin.installAvailable && plugin.upstreamCheckStatus !== "failed");
}

function displayedStatus(plugin) {
  if (plugin.upstreamCheckStatus === "failed") return "Compatibility failed";
  return plugin.status || (marketplaceInstallAvailable(plugin) ? "Available" : "Installation unavailable");
}

function statusTone(plugin) {
  if (plugin.upstreamCheckStatus === "failed") return "is-failed";
  if (
    plugin.upstreamCheckStatus === "unreachable"
    || (!plugin.installAvailable && !plugin.builtIn && !plugin.placeholder)
  ) return "is-caution";
  return "";
}

function verificationMarkers(verification) {
  return verification.markerLabels.map((label) => (
    `<span class="card-verification-marker${label === "Snapshot verified" ? " is-snapshot" : label === "Update unverified" ? " is-update" : ""}">${escapeHtml(label)}</span>`
  )).join("");
}

function detailVerificationBadge(plugin) {
  const verification = pluginVerificationDetailState(plugin);
  if (!verification) return "";
  return `<span class="card-verification detail-verification is-${verification.status}" aria-label="${escapeHtml(verification.label)}">
    <span class="card-verification-trigger">${verificationMarkers(verification)}</span>
  </span>`;
}

function asideVerificationBadge(verification) {
  const markers = verification.markerLabels.map((label) => {
    const tone = label === "Snapshot verified" ? "" : " is-unverified";
    return `<span class="aside-verification-marker status-label${tone}">${escapeHtml(label)}</span>`;
  }).join("");
  return `<span class="aside-verification is-${verification.status}" aria-label="${escapeHtml(verification.label)}">${markers}</span>`;
}

function setupDetailMetaLineStarts(root) {
  const meta = root.querySelector(".page-meta");
  if (!meta) return;
  const update = () => {
    let lineCenter = null;
    [...meta.children].forEach((item) => {
      item.classList.remove("is-line-start");
      if (getComputedStyle(item).display === "none") return;
      const rect = item.getBoundingClientRect();
      const center = (rect.top + rect.bottom) / 2;
      if (lineCenter === null || Math.abs(center - lineCenter) > 2) {
        item.classList.add("is-line-start");
        lineCenter = center;
      }
    });
  };
  update();
  root.ownerDocument.fonts?.ready.then(update);
  root.ownerDocument.defaultView?.addEventListener("resize", update);
}

export function setupPreviewSwitcher(root) {
  const switcher = root.querySelector("[data-preview-switcher]");
  const trigger = root.querySelector("[data-preview-open]");
  const previewImage = trigger?.querySelector("img");
  if (!switcher || !trigger || !previewImage) return;
  const buttons = [...switcher.querySelectorAll("[data-preview-choice]")];
  if (!buttons.length) return;

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextSrc = safePreviewSrc(button.dataset.previewSrc);
      if (!nextSrc) return;
      const nextWidth = Number(button.dataset.previewWidth) || 1600;
      const nextHeight = Number(button.dataset.previewHeight) || 900;
      const nextAlt = button.dataset.previewAlt || previewImage.alt;
      const nextAriaLabel = button.dataset.previewAriaLabel || trigger.getAttribute("aria-label") || "";
      trigger.dataset.fullSrc = nextSrc;
      previewImage.setAttribute("src", nextSrc);
      previewImage.setAttribute("width", String(nextWidth));
      previewImage.setAttribute("height", String(nextHeight));
      previewImage.setAttribute("alt", nextAlt);
      if (nextAriaLabel) trigger.setAttribute("aria-label", nextAriaLabel);
      buttons.forEach((other) => {
        const active = other === button;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
    });
  });
}

export function setupPreviewLightbox(root, dialog) {
  const trigger = root.querySelector("[data-preview-open]");
  const previewImage = trigger?.querySelector("img");
  if (!trigger || !previewImage || !dialog) return;

  const document = root.ownerDocument;
  const openPreview = () => {
    if (dialog.open) return;

    const closeButton = document.createElement("button");
    closeButton.className = "lightbox-close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close preview");
    closeButton.textContent = "×";

    const fullImage = document.createElement("img");
    fullImage.className = "lightbox-img";
    fullImage.src = trigger.dataset.fullSrc || previewImage.currentSrc || previewImage.src;
    fullImage.alt = previewImage.alt;
    fullImage.width = Number(previewImage.getAttribute("width")) || 1600;
    fullImage.height = Number(previewImage.getAttribute("height")) || 900;
    fullImage.decoding = "async";

    closeButton.addEventListener("click", () => dialog.close());
    dialog.replaceChildren(closeButton, fullImage);
    dialog.showModal();
  };

  trigger.addEventListener("click", openPreview);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    dialog.replaceChildren();
    trigger.focus({ preventScroll: true });
  });
}

function safePreviewSrc(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^assets\/img\/plugins\/[a-z0-9._/-]+$/i.test(raw) && !raw.includes("..")) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return url.href;
  } catch {
    return "";
  }
  return "";
}

const similarStopWords = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "by", "for", "from", "has", "have",
  "in", "into", "is", "it", "its", "of", "on", "or", "that", "the", "their", "this", "to",
  "with", "your", "you", "via", "using", "built", "based", "support", "supports", "status",
  "omarchy", "plugin", "plugins", "widget", "widgets", "quickshell", "hyprland", "shell",
  "bar", "panel", "overlay", "module", "app", "apps", "tool", "tools", "custom", "simple",
  "lightweight", "minimal", "modern", "clean", "show", "shows", "display", "displays",
  "desktop", "linux", "quick", "fast", "easy", "control", "manager", "real", "time", "live",
]);

const genericSimilarTags = new Set([
  "bar", "bar-widget", "desktop", "hyprland", "menu", "omarchy", "overlay", "panel",
  "plugin", "quickshell", "service", "widget",
]);

function stemSimilarToken(token) {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("ing") && token.length > 5) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us") && token.length > 3) return token.slice(0, -1);
  return token;
}

function similarTokenList(value) {
  let text = String(value || "").toLowerCase();
  if (/[^\x00-\x7f]/.test(text)) {
    text = text.normalize("NFKD").replace(/\p{M}+/gu, "");
  }
  return text
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !similarStopWords.has(token))
    .map(stemSimilarToken)
    .filter((token) => token.length >= 2 && !similarStopWords.has(token));
}

function similarBigrams(list) {
  const pairs = new Set();
  for (let i = 0; i < list.length - 1; i += 1) {
    if (list[i] !== list[i + 1]) pairs.add(`${list[i]} ${list[i + 1]}`);
  }
  return pairs;
}

function normalizedTagList(plugin) {
  return [...new Set(
    (Array.isArray(plugin?.tags) ? plugin.tags : [])
      .map((tag) => String(tag || "").trim().toLowerCase())
      .filter(Boolean),
  )];
}

function normalizedRepoKey(value) {
  return String(value || "").trim().toLowerCase().replace(/\/+$/, "").replace(/\.git$/i, "").replace(/\/+$/, "");
}

function authorIdentity(plugin) {
  const login = repositoryPublisher(plugin?.repo);
  if (login && !plugin?.builtIn) return login.toLowerCase();
  return String(plugin?.author || "").trim().toLowerCase();
}

export function selectSimilarPlugins(target, plugins, { limit = 6 } = {}) {
  const maxItems = Math.max(0, Math.trunc(Number(limit)) || 0);
  if (!target || !Array.isArray(plugins) || !plugins.length || maxItems === 0) return [];

  const targetId = String(target.id || "");
  const targetRepo = normalizedRepoKey(target.repo);
  const targetCategory = String(target.category || "").trim().toLowerCase();
  const targetKind = String(target.kind || "").trim().toLowerCase();
  const targetAuthor = authorIdentity(target);
  const targetTags = normalizedTagList(target);
  const targetSpecificTags = new Set(targetTags.filter((tag) => !genericSimilarTags.has(tag)));
  const targetGenericTags = new Set(targetTags.filter((tag) => genericSimilarTags.has(tag)));
  const targetNameList = similarTokenList(target.name);
  const targetDescList = similarTokenList(target.description);
  const targetNameTokens = new Set(targetNameList);
  const targetTagTokens = new Set([...targetSpecificTags].flatMap(similarTokenList));
  const targetQueryTerms = new Set([...targetNameTokens, ...targetDescList, ...targetTagTokens]);
  const targetPairSet = new Set([...similarBigrams(targetNameList), ...similarBigrams(targetDescList)]);

  const eligible = [];
  const seenIds = new Set([targetId]);
  const seenRepos = new Set(targetRepo ? [targetRepo] : []);
  const termDf = new Map();
  const tagDf = new Map();

  for (const candidate of plugins) {
    if (!candidate || typeof candidate !== "object") continue;
    const candidateId = String(candidate.id || "");
    if (!candidateId || seenIds.has(candidateId)) continue;
    if (candidate.placeholder || candidate.upstreamCheckStatus === "failed") continue;
    const candidateRepo = normalizedRepoKey(candidate.repo);
    if (candidateRepo && !candidate.builtIn && seenRepos.has(candidateRepo)) continue;

    seenIds.add(candidateId);
    if (candidateRepo && !candidate.builtIn) seenRepos.add(candidateRepo);

    const tags = normalizedTagList(candidate);
    const nameList = similarTokenList(candidate.name);
    const descList = similarTokenList(candidate.description);
    const nameTokens = new Set(nameList);
    const descTokens = new Set(descList);
    const tagTokens = new Set(tags.filter((tag) => !genericSimilarTags.has(tag)).flatMap(similarTokenList));

    for (const tag of tags) {
      if (targetSpecificTags.has(tag)) tagDf.set(tag, (tagDf.get(tag) || 0) + 1);
    }
    if (targetQueryTerms.size) {
      for (const term of targetQueryTerms) {
        if (nameTokens.has(term) || tagTokens.has(term) || descTokens.has(term)) {
          termDf.set(term, (termDf.get(term) || 0) + 1);
        }
      }
    }

    eligible.push({
      plugin: candidate,
      tags,
      nameList,
      descList,
      nameTokens,
      descTokens,
      tagTokens,
    });
  }

  const total = Math.max(1, eligible.length);
  const idf = (dfMap, key) => Math.log(1 + total / (1 + (dfMap.get(key) || 0)));
  const scored = [];

  for (const entry of eligible) {
    const { plugin, tags, nameList, descList, nameTokens, descTokens, tagTokens } = entry;
    let score = 0;
    let topicalOverlap = 0;

    for (const tag of tags) {
      if (targetSpecificTags.has(tag)) {
        const w = 4.5 * Math.min(4.5, idf(tagDf, tag));
        score += w;
        topicalOverlap += w;
      } else if (targetGenericTags.has(tag)) {
        score += 0.35;
      }
    }

    for (const term of targetQueryTerms) {
      const weight = Math.min(5, idf(termDf, term));
      let hit = 0;
      if (nameTokens.has(term)) hit = Math.max(hit, (targetNameTokens.has(term) ? 4.4 : 3.0) * weight);
      if (tagTokens.has(term)) hit = Math.max(hit, 2.8 * weight);
      if (descTokens.has(term)) hit = Math.max(hit, 1.7 * weight);
      if (hit > 0) {
        score += hit;
        topicalOverlap += hit;
      }
    }

    if (targetPairSet.size && topicalOverlap > 0) {
      const candidatePairs = new Set([...similarBigrams(nameList), ...similarBigrams(descList)]);
      let bigramHits = 0;
      for (const pair of targetPairSet) {
        if (candidatePairs.has(pair)) {
          bigramHits += 1;
          if (bigramHits >= 3) break;
        }
      }
      if (bigramHits > 0) {
        score += bigramHits * 5;
        topicalOverlap += bigramHits * 5;
      }
    }

    const sameCategory = Boolean(targetCategory && String(plugin.category || "").trim().toLowerCase() === targetCategory);
    const sameKind = Boolean(targetKind && String(plugin.kind || "").trim().toLowerCase() === targetKind);
    if (sameCategory) score += 2.4;
    if (sameKind) score += 1.2;

    if (topicalOverlap <= 0 && !sameCategory) continue;

    if (plugin.omarchyCompat?.status === "ready") score *= 1.15;
    if (safePreviewSrc(plugin.previewThumbnail || plugin.previewImage)) score *= 1.08;
    const candidateAuthor = authorIdentity(plugin);
    if (targetAuthor && candidateAuthor === targetAuthor) score *= 0.72;
    score += Math.min(2.2, Math.log10(1 + Math.max(0, Number(plugin.stars) || 0)) * 0.85);

    scored.push({
      plugin,
      score,
      author: candidateAuthor,
      stars: Number(plugin.stars) || 0,
    });
  }

  scored.sort((a, b) => (
    b.score - a.score
    || b.stars - a.stars
    || String(a.plugin.name || "").localeCompare(String(b.plugin.name || ""))
    || String(a.plugin.id || "").localeCompare(String(b.plugin.id || ""))
  ));

  const picked = [];
  const pickedIds = new Set();
  const authorCounts = new Map();
  const tryPick = (maxPerAuthor) => {
    for (const item of scored) {
      if (picked.length >= maxItems) break;
      if (pickedIds.has(item.plugin.id)) continue;
      const count = item.author ? (authorCounts.get(item.author) || 0) : 0;
      if (item.author && count >= maxPerAuthor) continue;
      picked.push(item.plugin);
      pickedIds.add(item.plugin.id);
      if (item.author) authorCounts.set(item.author, count + 1);
    }
  };

  tryPick(1);
  if (picked.length < maxItems) tryPick(2);
  if (picked.length < maxItems) tryPick(maxItems);

  return picked;
}

export function selectAuthorPlugins(target, plugins, { limit = 6 } = {}) {
  const maxItems = Math.max(0, Math.trunc(Number(limit)) || 0);
  if (!target || target.builtIn || !Array.isArray(plugins) || !plugins.length || maxItems === 0) return [];

  const targetLogin = repositoryPublisher(target.repo);
  if (!targetLogin) return [];
  const normalizedTargetLogin = targetLogin.toLowerCase();
  const targetId = String(target.id || "");
  const targetRepo = normalizedRepoKey(target.repo);
  const seenIds = new Set([targetId]);
  const seenRepos = new Set(targetRepo ? [targetRepo] : []);
  const matches = [];

  for (const candidate of plugins) {
    if (!candidate || typeof candidate !== "object") continue;
    const candidateId = String(candidate.id || "");
    if (!candidateId || seenIds.has(candidateId)) continue;
    if (candidate.builtIn || candidate.placeholder || candidate.upstreamCheckStatus === "failed") continue;
    const candidateLogin = repositoryPublisher(candidate.repo);
    if (!candidateLogin || candidateLogin.toLowerCase() !== normalizedTargetLogin) continue;
    const candidateRepo = normalizedRepoKey(candidate.repo);
    if (candidateRepo && seenRepos.has(candidateRepo)) continue;

    seenIds.add(candidateId);
    if (candidateRepo) seenRepos.add(candidateRepo);
    matches.push(candidate);
  }

  matches.sort((a, b) => (
    Number(b.omarchyCompat?.status === "ready") - Number(a.omarchyCompat?.status === "ready")
    || (Number(b.stars) || 0) - (Number(a.stars) || 0)
    || String(a.name || "").localeCompare(String(b.name || ""))
    || String(a.id || "").localeCompare(String(b.id || ""))
  ));

  return matches.slice(0, maxItems);
}

export function setupSimilarTabs(root) {
  const tabs = [...root.querySelectorAll("[data-similar-tab]")];
  if (!tabs.length) return;
  const panels = [...root.querySelectorAll("[data-similar-panel]")];
  const browseLinks = [...root.querySelectorAll("[data-similar-browse]")];
  const activate = (key) => {
    tabs.forEach((tab) => {
      tab.setAttribute("aria-pressed", String(tab.dataset.similarTab === key));
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.similarPanel !== key;
    });
    browseLinks.forEach((link) => {
      link.hidden = link.dataset.similarBrowse !== key;
    });
  };
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activate(tab.dataset.similarTab));
  });
}

function similarPluginCard(item) {
  const previewSrc = safePreviewSrc(item.previewThumbnail || item.previewImage);
  const media = previewSrc
    ? `<div class="similar-card-media image-preview"><img src="${escapeHtml(previewSrc)}" alt="" width="${Number(item.previewThumbnailWidth || item.previewWidth) || 720}" height="${Number(item.previewThumbnailHeight || item.previewHeight) || 405}" loading="lazy" decoding="async"></div>`
    : `<div class="similar-card-media" aria-hidden="true"><span class="similar-card-mark">${escapeHtml(item.initials || "")}</span></div>`;
  const login = repositoryPublisher(item.repo);
  const authorText = login && !item.builtIn ? `by @${login}` : (item.author ? `by ${item.author}` : "");
  const topBadge = item.builtIn
    ? '<span class="similar-card-builtin">Built-in</span>'
    : `<span class="similar-card-stars" aria-label="${escapeHtml(`${formatStars(item.stars)} repository stars`)}"><svg class="social-glyph star-glyph" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 .5 8.9 4.6l4.6.6-3.35 3.15L11 13 7 10.75 3 13l.85-4.65L.5 5.2l4.6-.6Z"/></svg><span aria-hidden="true">${escapeHtml(formatStars(item.stars))}</span></span>`;
  const footState = item.omarchyCompat?.status === "ready"
    ? '<span class="similar-card-compat">Compatible</span>'
    : `<span class="similar-card-category">${escapeHtml(item.category || "Plugin")}</span>`;
  const primaryTag = (Array.isArray(item.tags) ? item.tags : [])
    .find((tag) => tag && !genericSimilarTags.has(String(tag).toLowerCase()));
  const footRight = primaryTag
    ? `<span class="similar-card-tag">${escapeHtml(displayTaxonomyTag(primaryTag))}</span>`
    : '<span class="similar-card-arrow" aria-hidden="true">→</span>';

  return `<a class="similar-card" href="plugin.html?id=${encodeURIComponent(item.id)}" style="--card-accent:${accentColor(item.accent)}">
    ${media}
    <div class="similar-card-body">
      <div class="similar-card-head">
        <strong class="similar-card-name">${escapeHtml(item.name)}</strong>
        ${topBadge}
      </div>
      ${authorText ? `<span class="similar-card-author">${escapeHtml(authorText)}</span>` : ""}
      <p class="similar-card-desc">${escapeHtml(item.description || "")}</p>
      <div class="similar-card-foot">${footState}${footRight}</div>
    </div>
  </a>`;
}

export function detailTemplate(plugin, engagement, {
  engagementEnabled = false,
  hearted = false,
  pendingEngagement = false,
  similarPlugins = [],
  authorPlugins = [],
  authorPluginCount = null,
} = {}) {
  const securityReportUrl = "https://github.com/omacom/omarchy-plugin-marketplace/security/advisories/new";
  const verificationRequestUrl = "https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=verify-plugin.yml";
  const tags = (plugin.tags || []).map((tag) => {
    const label = displayTaxonomyTag(tag);
    const params = new URLSearchParams({ tag });
    return `<a class="tag tag-link" href="index.html?${escapeHtml(params.toString())}#catalog" aria-label="${escapeHtml(`Browse plugins tagged ${label}`)}">${escapeHtml(label)}</a>`;
  }).join("");
  const primaryPreviewSrc = safePreviewSrc(plugin.previewImage);
  const secondaryPreviewSrc = safePreviewSrc(plugin.previewSecondaryImage);
  const primaryWidth = Number(plugin.previewWidth) || 1600;
  const primaryHeight = Number(plugin.previewHeight) || 900;
  const secondaryWidth = Number(plugin.previewSecondaryWidth) || 1600;
  const secondaryHeight = Number(plugin.previewSecondaryHeight) || 900;
  const primaryButton = primaryPreviewSrc
    ? `<button class="detail-preview" type="button" data-preview-open data-full-src="${escapeHtml(primaryPreviewSrc)}" aria-label="${escapeHtml(`Open ${plugin.name} preview`)}"><img src="${escapeHtml(primaryPreviewSrc)}" alt="${escapeHtml(plugin.name)} desktop preview" width="${primaryWidth}" height="${primaryHeight}"></button>`
    : "";
  const preview = primaryButton && secondaryPreviewSrc
    ? `<div class="detail-preview-wrap">${primaryButton}<div class="detail-preview-switcher" data-preview-switcher role="group" aria-label="Preview media">
      <button class="detail-preview-tab is-active" type="button" data-preview-choice="primary" aria-pressed="true" data-preview-src="${escapeHtml(primaryPreviewSrc)}" data-preview-width="${primaryWidth}" data-preview-height="${primaryHeight}" data-preview-alt="${escapeHtml(`${plugin.name} animated preview`)}" data-preview-aria-label="${escapeHtml(`Open ${plugin.name} animated preview`)}">Animation (GIF)</button>
      <button class="detail-preview-tab" type="button" data-preview-choice="secondary" aria-pressed="false" data-preview-src="${escapeHtml(secondaryPreviewSrc)}" data-preview-width="${secondaryWidth}" data-preview-height="${secondaryHeight}" data-preview-alt="${escapeHtml(`${plugin.name} static screenshot`)}" data-preview-aria-label="${escapeHtml(`Open ${plugin.name} static screenshot`)}">Screenshot</button>
    </div></div>`
    : primaryButton;
  const installAvailable = marketplaceInstallAvailable(plugin);
  const pluginStatus = displayedStatus(plugin);
  const command = plugin.builtIn
    ? plugin.officialCommand
    : installAvailable
      ? plugin.installCommand
      : "";
  const commandLabel = plugin.builtIn ? plugin.officialCommandLabel : "Install current upstream";
  const copyCommandLabel = plugin.builtIn
    ? `Copy ${commandLabel.toLowerCase()} command`
    : "Copy mutable upstream install command";
  const commandPanel = command ? `<div class="command-panel">
        <div class="command-panel-head"><span>BASH <span>${escapeHtml(commandLabel)}</span></span>
        <button class="copy-button has-control-tooltip" type="button" data-install-copy aria-label="${escapeHtml(copyCommandLabel)}">
          <span class="copy-icon" aria-hidden="true"></span><span data-copy-label>Copy</span>
          <span class="control-tooltip" role="tooltip" aria-hidden="true">${escapeHtml(copyCommandLabel)}</span>
        </button></div><pre><code><span class="prompt">❯</span> ${escapeHtml(command)}</code></pre></div>` : "";
  const isThirdPartyListing = plugin.sourceType === "community"
    && !plugin.builtIn
    && !plugin.placeholder;
  const verificationEligible = isThirdPartyListing && plugin.repositoryLayout !== "suite";
  const canRequestVerification = verificationEligible;
  const snapshotVerified = verificationEligible && hasExactVerificationSnapshot(plugin);
  const verificationDetail = pluginVerificationDetailState(plugin);
  const updateUnverified = snapshotVerified && verificationDetail?.coverage === "update-unverified";
  const snapshotNotice = !verificationEligible && isThirdPartyListing
    ? `<li class="verification-unverified"><strong>Verification unavailable:</strong> Suite listings are outside the plugin verification workflow.</li>`
    : snapshotVerified
      ? `<li class="verification-snapshot"><strong>Snapshot verified:</strong> Marketplace verification covers only the exact commit shown under Listing checks.</li>`
      : isThirdPartyListing
        ? `<li class="verification-unverified"><strong>Snapshot unverified:</strong> This listed commit has not been verified.</li>`
        : "";
  const updateNotice = updateUnverified
    ? `<li class="verification-update"><strong>Update unverified:</strong> The latest upstream changes have not been verified.</li>`
    : "";
  const contributorAction = canRequestVerification && updateUnverified
    ? `<li class="verification-contributor-action"><strong>Contributor action:</strong> Submit the new exact commit through the <a href="${verificationRequestUrl}" target="_blank" rel="noreferrer">plugin verification form <span aria-hidden="true">↗</span></a>.</li>`
    : canRequestVerification && !snapshotVerified
      ? `<li class="verification-contributor-action"><strong>Contributor action:</strong> Submit the exact listed commit through the <a href="${verificationRequestUrl}" target="_blank" rel="noreferrer">plugin verification form <span aria-hidden="true">↗</span></a>.</li>`
      : "";
  const verificationStatusSection = isThirdPartyListing
    ? `<section class="detail-section" id="verification"><h2>Verification status</h2><div class="placeholder-install verification-status-note"><ul class="verification-status-list">${snapshotNotice}${updateNotice}${contributorAction}</ul></div></section>`
    : "";
  const securityContext = plugin.upstreamCheckStatus === "failed"
    ? "Compatibility has not been confirmed — any external install is not bound to the listed or verified snapshot."
    : command
      ? "This command clones the repository’s current HEAD, not the verified snapshot — check the commit before enabling."
      : pluginStatus === "Manual setup"
        ? "Manual installation follows upstream instructions and is not bound to the listed or verified snapshot — check the commit before enabling."
        : "Compatibility has not been confirmed — any external install is not bound to the listed or verified snapshot.";
  const installSecurityNotice = isThirdPartyListing
    ? `<div class="callout prominent-callout install-security-note"><strong id="security-notice-title">Security Notice</strong><p>${securityContext} Third-party plugins run as unsandboxed code; automated checks are not a security audit or guarantee. Inspect the source and <a href="${securityReportUrl}" target="_blank" rel="noreferrer">report suspicious plugins ASAP <span aria-hidden="true">↗</span></a>.</p></div>`
    : "";
  const securityNoticeSection = installSecurityNotice
    ? `<section class="detail-section security-notice-section" id="security" aria-labelledby="security-notice-title">${installSecurityNotice}</section>`
    : "";
  const displayedInstallNote = installAvailable && plugin.repositoryLayout === "root-plugin"
    ? ""
    : plugin.installNote || "";
  const installNote = displayedInstallNote
    ? `<p class="install-note">${escapeHtml(displayedInstallNote)}</p>`
    : "";
  const install = plugin.builtIn
    ? `${commandPanel}<div class="placeholder-install builtin-availability"><strong>Included with Omarchy Quattro</strong><p>This first-party plugin ships with Omarchy. The command configures the included plugin; it does not download marketplace code.</p></div>`
    : plugin.placeholder
      ? `<div class="placeholder-install"><strong>Coming soon</strong><p>${escapeHtml(plugin.installNote)}</p></div>`
      : !installAvailable
        ? `<div class="placeholder-install"><strong>${escapeHtml(pluginStatus)}</strong><p>${escapeHtml(plugin.installNote || "")}</p></div>`
        : `${commandPanel}${installNote}`;

  const availabilityHeading = plugin.builtIn || plugin.placeholder || !installAvailable
    ? "Availability"
    : "Install";
  const sourceNote = plugin.builtIn
    ? `<div class="placeholder-install terms-source-note"><strong>Official Omarchy source</strong><p>This first-party plugin is included with Omarchy Quattro. Review its source in the official Omarchy repository.</p></div>`
    : "";
  const sourceUrl = safeExternalWebUrl(plugin.sourceUrl || plugin.repo);
  const shortSha = (value) => /^[a-f0-9]{40}$/i.test(value || "") ? value.slice(0, 7) : "unknown";
  const repositoryUrl = String(plugin.repo || "").replace(/\/+$/, "");
  const commitLink = (sha, label) => /^[a-f0-9]{40}$/i.test(sha || "")
    ? `<a href="${escapeHtml(`${repositoryUrl}/commit/${sha}`)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(`${label}: ${shortSha(sha)}`)}"><code>${escapeHtml(shortSha(sha))}</code> <span aria-hidden="true">↗</span></a>`
    : "Unknown";
  const branchPath = String(plugin.upstreamObservedBranch || plugin.listingValidatedBranch || "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
  const branchLink = branchPath
    ? `<a href="${escapeHtml(`${repositoryUrl}/tree/${branchPath}`)}" target="_blank" rel="noreferrer">${escapeHtml(plugin.upstreamObservedBranch || plugin.listingValidatedBranch)} <span aria-hidden="true">↗</span></a>`
    : "Unknown";
  const formatCheckTime = (value) => {
    if (!value) return "Unknown";
    return new Intl.DateTimeFormat("en", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short"
    }).format(new Date(value));
  };
  const check = listingCheckState(plugin);
  const comparedCommits = listingCommitComparison(plugin);
  const comparison = check.comparison === "changed"
    ? `<a href="${escapeHtml(`${repositoryUrl}/compare/${comparedCommits.listingCommit}...${comparedCommits.upstreamCommit}`)}" target="_blank" rel="noreferrer">View changes <span aria-hidden="true">↗</span></a>`
    : check.comparison === "unknown"
      ? "Could not determine"
      : "No changes detected";
  const lastCompatible = check.lastCompatibleCommit
    ? `<div class="listing-check-row"><dt>Last compatible</dt><dd>${commitLink(check.lastCompatibleCommit, "View last compatible commit")}</dd></div>`
    : "";
  const lastSuccessful = check.lastSuccessfulAt
    ? `<div class="listing-check-row"><dt>Last successful</dt><dd><time datetime="${escapeHtml(check.lastSuccessfulAt)}">${escapeHtml(formatCheckTime(check.lastSuccessfulAt))}</time></dd></div>`
    : "";
  const repositoryReleaseUrl = safeGitHubWebUrl(plugin.repositoryRelease?.url);
  const repositoryRelease = plugin.repositoryRelease?.tag && repositoryReleaseUrl
    ? `<a href="${escapeHtml(repositoryReleaseUrl)}" target="_blank" rel="noreferrer">${escapeHtml(plugin.repositoryRelease.tag)} <span aria-hidden="true">↗</span></a>`
    : "No release tag";
  const omarchyCompat = pluginOmarchyCompatState(plugin);
  const inspectCompatUrl = compatCheckerUrl(plugin);
  const compatNote = omarchyCompat
    ? (omarchyCompat.status === "needs-fixes" && omarchyCompat.issueSummaries.length
        ? `${omarchyCompat.issueSummaries.join("; ")} · Static check only, not a security audit.`
        : "Static QML check passed — not a runtime test or security audit.")
    : "";
  const omarchyCompatRow = omarchyCompat
    ? `<div class="listing-check-row listing-check-compat-row"><dt>Omarchy compatibility</dt><dd><div class="listing-check-compat-head"><span class="listing-check-status ${omarchyCompat.tone}">${escapeHtml(omarchyCompat.detailLabel)}</span>${omarchyCompat.status === "needs-fixes" && inspectCompatUrl ? `<a class="listing-check-action" href="${escapeHtml(inspectCompatUrl)}">Inspect &amp; get AI fix prompt →</a>` : ""}</div><small class="listing-check-detail">${escapeHtml(compatNote)}</small></dd></div>`
    : "";
  const checksExpandedByDefault = plugin.upstreamCheckStatus === "failed" || omarchyCompat?.status === "needs-fixes";
  const summaryCommit = shortSha(check.checkedCommit || plugin.listingValidatedCommit);
  const summaryBranch = String(plugin.upstreamObservedBranch || plugin.listingValidatedBranch || "").trim();
  const summaryDiffLabel = check.comparison === "changed"
    ? "Upstream changed"
    : check.comparison === "unknown"
      ? "Diff unknown"
      : "No changes";
  const summaryPills = [
    `<span class="listing-checks-pill ${check.statusTone}"><i class="listing-checks-dot" aria-hidden="true"></i>${escapeHtml(check.statusLabel)}</span>`,
    omarchyCompat
      ? `<span class="listing-checks-pill ${omarchyCompat.tone}"><i class="listing-checks-dot" aria-hidden="true"></i>${escapeHtml(omarchyCompat.detailLabel)}</span>`
      : "",
  ].filter(Boolean).join("");
  const summaryMeta = [
    summaryCommit !== "unknown" ? `<code>${escapeHtml(summaryCommit)}</code>` : "",
    summaryBranch ? `<span>${escapeHtml(summaryBranch)}</span>` : "",
    `<span>${escapeHtml(summaryDiffLabel)}</span>`,
  ].filter(Boolean).join('<span class="listing-checks-sep" aria-hidden="true">·</span>');
  const provenance = !plugin.builtIn && !plugin.placeholder && plugin.listingValidatedCommit
    ? `<section class="listing-checks" aria-labelledby="listing-checks-title">
        <details class="listing-checks-details"${checksExpandedByDefault ? " open" : ""}>
          <summary class="listing-checks-summary">
            <h3 id="listing-checks-title">Listing checks</h3>
            <span class="listing-checks-summary-pills">${summaryPills}</span>
            <span class="listing-checks-summary-meta">${summaryMeta}</span>
            <span class="listing-checks-toggle" aria-hidden="true"><span class="listing-checks-toggle-open">Details</span><span class="listing-checks-toggle-close">Hide</span><span class="listing-checks-chevron"></span></span>
          </summary>
          <dl>
            <div class="listing-check-row"><dt>Compatibility</dt><dd><span class="listing-check-status ${check.statusTone}">${check.statusLabel}</span></dd></div>
            ${omarchyCompatRow}
            <div class="listing-check-row"><dt>Last checked</dt><dd><time datetime="${escapeHtml(plugin.upstreamCheckedAt || "")}">${escapeHtml(formatCheckTime(plugin.upstreamCheckedAt))}</time></dd></div>
            <div class="listing-check-row"><dt>Last known release</dt><dd>${repositoryRelease}</dd></div>
            <div class="listing-check-row"><dt>${check.commitLabel}</dt><dd>${commitLink(check.checkedCommit, `View ${check.commitLabel.toLowerCase()}`)}</dd></div>
            ${lastSuccessful}
            ${lastCompatible}
            <div class="listing-check-row"><dt>${snapshotVerified ? "Verified snapshot" : "Listing snapshot"}</dt><dd>${commitLink(plugin.listingValidatedCommit, snapshotVerified ? "View verified snapshot" : "View listing snapshot")}<small>${escapeHtml(formatDate(plugin.listingValidatedAt))}</small></dd></div>
            <div class="listing-check-row"><dt>Branch</dt><dd>${branchLink}</dd></div>
            <div class="listing-check-row"><dt>Upstream changes</dt><dd>${comparison}</dd></div>
          </dl>
        </details>
      </section>`
    : "";
  const termsFallbackNote = !sourceNote && !provenance
    ? `<p class="terms-fallback-note">Review the upstream repository and license before enabling this plugin.</p>`
    : "";
  const versionLabel = pluginVersionLabel(plugin);
  const manifestVersion = versionLabel
    ? `<span class="manifest-version"><span>${escapeHtml(versionLabel)}</span></span>`
    : "";
  const verificationBadge = detailVerificationBadge(plugin);
  const categoryHref = plugin.category
    ? `index.html?${new URLSearchParams({ category: plugin.category }).toString()}#catalog`
    : "index.html#catalog";
  const authorLogin = !plugin.builtIn ? repositoryPublisher(plugin.repo) : "";
  const authorHref = authorLogin
    ? `index.html?${new URLSearchParams({ author: authorLogin }).toString()}#catalog`
    : "";
  const similarItems = Array.isArray(similarPlugins) ? similarPlugins.slice(0, 6) : [];
  const authorItems = authorLogin && Array.isArray(authorPlugins) ? authorPlugins.slice(0, 6) : [];
  const authorTotal = Math.max(authorItems.length, Math.trunc(Number(authorPluginCount)) || 0);
  const similarSection = similarItems.length && authorItems.length
    ? `<section class="detail-section similar-plugins-section" id="similar" aria-labelledby="similar-plugins-title">
        <div class="similar-plugins-head">
          <div class="similar-plugins-tabs">
            <h2 id="similar-plugins-title"><button class="similar-tab" type="button" data-similar-tab="related" aria-pressed="true">Similar plugins</button></h2>
            <button class="similar-tab" type="button" data-similar-tab="author" aria-pressed="false">More by @${escapeHtml(authorLogin)} <span class="similar-tab-count">${escapeHtml(String(authorTotal))}</span></button>
          </div>
          ${plugin.category ? `<a class="similar-browse-link" data-similar-browse="related" href="${escapeHtml(categoryHref)}">Browse ${escapeHtml(plugin.category)} <span aria-hidden="true">→</span></a>` : ""}
          <a class="similar-browse-link" data-similar-browse="author" href="${escapeHtml(authorHref)}" hidden>All by @${escapeHtml(authorLogin)} <span aria-hidden="true">→</span></a>
        </div>
        <div class="similar-plugins-grid" data-similar-panel="related">${similarItems.map(similarPluginCard).join("")}</div>
        <div class="similar-plugins-grid" data-similar-panel="author" hidden>${authorItems.map(similarPluginCard).join("")}</div>
      </section>`
    : similarItems.length
      ? `<section class="detail-section similar-plugins-section" id="similar" aria-labelledby="similar-plugins-title">
          <div class="similar-plugins-head">
            <h2 id="similar-plugins-title">Similar plugins</h2>
            ${plugin.category ? `<a class="similar-browse-link" href="${escapeHtml(categoryHref)}">Browse ${escapeHtml(plugin.category)} <span aria-hidden="true">→</span></a>` : ""}
          </div>
          <div class="similar-plugins-grid">${similarItems.map(similarPluginCard).join("")}</div>
        </section>`
      : authorItems.length
        ? `<section class="detail-section similar-plugins-section" id="similar" aria-labelledby="similar-plugins-title">
            <div class="similar-plugins-head">
              <h2 id="similar-plugins-title">More by @${escapeHtml(authorLogin)}</h2>
              <a class="similar-browse-link" href="${escapeHtml(authorHref)}">All by @${escapeHtml(authorLogin)} <span aria-hidden="true">→</span></a>
            </div>
            <div class="similar-plugins-grid">${authorItems.map(similarPluginCard).join("")}</div>
          </section>`
        : "";

  return `
    <article class="plugin-detail-article" style="--card-accent:${accentColor(plugin.accent)}">
      <header class="page-header" id="overview"><a class="page-eyebrow page-eyebrow-link" href="${escapeHtml(categoryHref)}">${escapeHtml(plugin.category)}</a>
        <div class="detail-title"><span class="detail-icon">${escapeHtml(plugin.initials)}</span><h1>${escapeHtml(plugin.name)}</h1></div>
        <div class="page-meta"><span>${escapeHtml(plugin.id)}</span>${manifestVersion}<span>by ${authorLink(plugin)}</span><span class="detail-status-meta"><span class="status ${statusTone(plugin)}"><i class="status-dot" aria-hidden="true"></i>${escapeHtml(pluginStatus)}</span>${verificationBadge}</span></div>
        <div class="detail-header-actions">
          ${engagementEnabled ? `<div class="detail-engagement-cluster">
            ${engagementSummary(plugin, engagement, { detail: true, pending: pendingEngagement })}
            ${pluginHeartButton(plugin, engagement, { detail: true, hearted, pending: pendingEngagement })}
          </div>` : ""}
          <div class="detail-action-buttons">
            <a class="detail-share-x" href="${escapeHtml(pluginShareIntentUrl(plugin))}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(`Share ${plugin.name} on X`)}">${xMarkIcon("x-share-icon")}<span>Share</span></a>
            ${sourceUrl ? `<a class="detail-source-link" href="${escapeHtml(sourceUrl)}" target="_blank" rel="noreferrer" aria-label="${escapeHtml(`View ${plugin.name} source on GitHub`)}">${githubMarkIcon("detail-github-icon")}<span>View source <span aria-hidden="true">↗</span></span></a>` : ""}
          </div>
        </div>
      </header>
      <p class="detail-description">${escapeHtml(plugin.description)}</p>${preview}<div class="plugin-tags">${tags}</div>
      <section class="detail-section${isThirdPartyListing ? " detail-section-before-verification" : ""}" id="install"><h2>${plugin.builtIn ? escapeHtml(plugin.officialCommandLabel) : availabilityHeading}</h2>${install}</section>
      ${verificationStatusSection}
      ${securityNoticeSection}
      <section class="detail-section" id="terms"><h2>Terms of Use</h2>${sourceNote}${provenance}${termsFallbackNote}</section>
      ${similarSection}
    </article>`;
}

function showDetailError({ title, message, crumb }) {
  const content = document.querySelector("#detail-content");
  const error = document.querySelector("#detail-error");
  content.hidden = true;
  error.hidden = false;
  error.querySelector("h1").textContent = title;
  error.querySelector("p").textContent = message;
  document.querySelector("#crumb-name").textContent = crumb;
  document.title = `${title} | Omarchy Plugins`;
}

async function init() {
  setupThemeToggle();
  const id = new URLSearchParams(location.search).get("id");
  const content = document.querySelector("#detail-content");
  const engagementEnabled = Boolean(engagementApiBaseUrl());
  let pluginEngagement = { views: 0, copies: 0, hearts: 0 };
  let authoritativeEngagement = null;
  let engagementLoaded = false;
  let catalog;
  try {
    catalog = await loadCatalog();
  } catch (reason) {
    console.error(reason);
    showDetailError({
      title: "Catalog unavailable",
      message: "The plugin catalog could not be loaded. Try again in a moment.",
      crumb: "Unavailable",
    });
    return;
  }

  if (!catalog || !Array.isArray(catalog.plugins)) {
    showDetailError({
      title: "Catalog unavailable",
      message: "The plugin catalog could not be loaded. Try again in a moment.",
      crumb: "Unavailable",
    });
    return;
  }

  const plugin = catalog.plugins.find((item) => item?.id === id);
  if (!plugin) {
    showDetailError({
      title: "Plugin not found",
      message: "This plugin does not exist in the current catalog.",
      crumb: "Not found",
    });
    return;
  }

  try {
    document.title = `${plugin.name} | Omarchy Plugins`;
    document.querySelector("#crumb-name").textContent = plugin.name;
    content.className = "";
    const similarPlugins = selectSimilarPlugins(plugin, catalog.plugins, { limit: 6 });
    const allAuthorPlugins = selectAuthorPlugins(plugin, catalog.plugins, { limit: Infinity });
    const authorPlugins = allAuthorPlugins.slice(0, 6);
    const authorLogin = !plugin.builtIn ? repositoryPublisher(plugin.repo) : "";
    content.innerHTML = detailTemplate(plugin, pluginEngagement, {
      engagementEnabled,
      hearted: hasPluginHeart(plugin.id),
      pendingEngagement: engagementEnabled,
      similarPlugins,
      authorPlugins,
      authorPluginCount: allAuthorPlugins.length,
    });
    setupControlTooltips(content);
    setupDetailMetaLineStarts(content);
    setupPreviewSwitcher(content);
    setupPreviewLightbox(content, document.querySelector("#preview-lightbox"));
    setupSimilarTabs(content);
    document.querySelector("#aside-verification-link").hidden = !content.querySelector("#verification");
    document.querySelector("#aside-security-link").hidden = !content.querySelector("#security");
    const asideSimilarLink = document.querySelector("#aside-similar-link");
    if (asideSimilarLink) {
      asideSimilarLink.hidden = !content.querySelector("#similar");
      if (!similarPlugins.length && authorPlugins.length && authorLogin) {
        asideSimilarLink.textContent = `More by @${authorLogin}`;
      }
    }
    if (currentHashId() === "trust") {
      const url = new URL(location.href);
      url.hash = "terms";
      history.replaceState(history.state, "", url);
    }
    setupSectionNavigation({
      sectionSelector: "#detail-content .plugin-detail-article > [id]",
      linkSelector: ".right-aside .aside-link[href^='#'], .mobile-bottom a[href^='#']",
    });
    if (location.hash) {
      const targetId = currentHashId();
      const target = document.getElementById(targetId);
      if (target) {
        let allowDeferredScroll = true;
        const cancelDeferredScroll = () => { allowDeferredScroll = false; };
        const scrollToTarget = () => {
          if (!allowDeferredScroll || currentHashId() !== targetId) return;
          window.requestAnimationFrame(() => {
            if (allowDeferredScroll && currentHashId() === targetId) target.scrollIntoView();
          });
        };
        window.requestAnimationFrame(scrollToTarget);
        window.addEventListener("pointerdown", cancelDeferredScroll, { once: true, passive: true });
        window.addEventListener("wheel", cancelDeferredScroll, { once: true, passive: true });
        window.addEventListener("touchstart", cancelDeferredScroll, { once: true, passive: true });
        window.addEventListener("keydown", cancelDeferredScroll, { once: true });
        content.querySelectorAll("img:not([loading='lazy'])").forEach((image) => {
          if (image.complete) return;
          image.addEventListener("load", scrollToTarget, { once: true });
          image.addEventListener("error", scrollToTarget, { once: true });
        });
      }
    }
    document.querySelector("#aside-status").innerHTML = `<span class="status-label ${statusTone(plugin)}">${escapeHtml(displayedStatus(plugin))}</span>`;
    const verification = pluginVerificationDetailState(plugin);
    const verificationRow = document.querySelector("#aside-verification-row");
    verificationRow.hidden = !verification;
    if (verification) {
      document.querySelector("#aside-verification").innerHTML = asideVerificationBadge(verification);
    }
    const versionLabel = pluginVersionLabel(plugin);
    document.querySelector("#aside-version").textContent = versionLabel
      ? versionLabel.replace(/^manifest\s+/, "")
      : "—";
    document.querySelector("#aside-license").textContent = plugin.license || "Unknown";
    document.querySelector("#aside-owner").innerHTML = authorLink(plugin);
    if (plugin.builtIn || plugin.placeholder || !marketplaceInstallAvailable(plugin)) {
      const navigationLabel = plugin.builtIn ? plugin.officialCommandLabel : "Availability";
      document.querySelector("#aside-install-link").textContent = navigationLabel;
      document.querySelector("#mobile-install-link").textContent = plugin.builtIn
        ? "Command"
        : plugin.placeholder
          ? "Preview"
          : "Status";
    }

    const applyAuthoritativeEngagement = (result) => {
      if (!result?.recorded || !result.stats) return;
      authoritativeEngagement = {
        views: Math.max(authoritativeEngagement?.views || 0, result.stats.views),
        copies: Math.max(authoritativeEngagement?.copies || 0, result.stats.copies),
        hearts: Math.max(authoritativeEngagement?.hearts || 0, result.stats.hearts),
      };
      pluginEngagement = authoritativeEngagement;
      engagementLoaded = true;
      const engagementCluster = content.querySelector(".detail-engagement-cluster");
      if (engagementCluster) engagementCluster.hidden = false;
      updateEngagementSummary(document, plugin.id, pluginEngagement);
      updatePluginHeart(document, plugin.id, pluginEngagement, {
        hearted: hasPluginHeart(plugin.id),
      });
    };

    const heartButton = content.querySelector("[data-plugin-heart]");
    heartButton?.addEventListener("click", async () => {
      if (heartButton.getAttribute("aria-disabled") === "true" || heartButton.dataset.heartSubmitting === "true") return;
      heartButton.dataset.heartSubmitting = "true";
      heartButton.setAttribute("aria-busy", "true");
      const result = await recordPluginHeart(plugin.id);
      delete heartButton.dataset.heartSubmitting;
      heartButton.removeAttribute("aria-busy");
      if (!result?.recorded) {
        if (result?.reason === "repeat") showToast("Heart already counted from your network today.");
        else showToast("Heart could not be sent. Try again.");
        return;
      }
      applyAuthoritativeEngagement(result);
      updatePluginHeart(document, plugin.id, result.stats, {
        animate: true,
        hearted: true,
      });
      showToast("Heart sent.");
    });

    const copyButton = content.querySelector("[data-install-copy]");
    copyButton?.addEventListener("click", async () => {
      const command = plugin.builtIn ? plugin.officialCommand : plugin.installCommand;
      if (!await copyText(command, copyButton)) return;
      applyAuthoritativeEngagement(await recordPluginCopy(plugin.id));
    });

    if (engagementEnabled) {
      loadEngagementStats().then((stats) => {
        const current = stats[plugin.id] || { views: 0, copies: 0, hearts: 0 };
        pluginEngagement = authoritativeEngagement || current;
        engagementLoaded = true;
        updateEngagementSummary(document, plugin.id, pluginEngagement);
        updatePluginHeart(document, plugin.id, pluginEngagement, {
          hearted: hasPluginHeart(plugin.id),
        });
      }).catch((reason) => {
        console.warn("Engagement stats unavailable", reason);
        if (!engagementLoaded) {
          hidePendingEngagement(document);
          const engagementCluster = content.querySelector(".detail-engagement-cluster");
          if (engagementCluster) engagementCluster.hidden = true;
        }
      });
      recordPluginView(plugin.id).then(applyAuthoritativeEngagement);
    }
  } catch (reason) {
    console.error(reason);
    showDetailError({
      title: "Plugin details unavailable",
      message: "The plugin details could not be displayed. Return to the marketplace and try again.",
      crumb: "Unavailable",
    });
  }
}

if (typeof document !== "undefined") init();
