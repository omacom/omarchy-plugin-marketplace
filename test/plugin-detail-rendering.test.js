import assert from "node:assert/strict";
import test from "node:test";
import { detailTemplate, selectAuthorPlugins, selectSimilarPlugins, setupPreviewLightbox, setupPreviewSwitcher, setupSimilarTabs } from "../site/assets/js/plugin.js";

const verifiedCommit = "1".repeat(40);
const upstreamCommit = "2".repeat(40);

function communityPlugin(overrides = {}) {
  return {
    id: "example.community-plugin",
    name: "Community Plugin",
    initials: "CP",
    category: "Desktop",
    author: "Example Maintainer",
    description: "A community plugin used by rendering tests.",
    tags: ["desktop"],
    accent: "lime",
    version: "1.0.0",
    license: "MIT",
    sourceType: "community",
    builtIn: false,
    placeholder: false,
    installAvailable: true,
    installCommand: "omarchy plugin add https://github.com/example/community-plugin.git --enable",
    installNote: "",
    status: "Available",
    repositoryLayout: "root-plugin",
    verificationStatus: "unverified",
    verificationSnapshotStatus: "unverified",
    verificationCoverage: "unverified",
    repo: "https://github.com/example/community-plugin",
    sourceUrl: "https://github.com/example/community-plugin",
    ...overrides,
  };
}

function render(overrides = {}) {
  return detailTemplate(communityPlugin(overrides), { views: 0, copies: 0, hearts: 0 });
}

function assertCommunitySectionOrder(html) {
  const install = html.indexOf('id="install"');
  const verification = html.indexOf('id="verification"');
  const security = html.indexOf('id="security"');
  const terms = html.indexOf('id="terms"');
  assert.ok(install >= 0 && verification > install && security > verification && terms > security);
}

test("installable unverified plugin details render exact snapshot and mutable-install warnings", () => {
  const html = render();

  assertCommunitySectionOrder(html);
  assert.match(html, /<h2>Install<\/h2>/);
  assert.match(html, /Snapshot unverified:<\/strong> This listed commit has not been verified\./);
  assert.match(html, /Contributor action:<\/strong> Submit the exact listed commit/);
  assert.match(html, /This command clones the repository’s current HEAD, not the verified snapshot/);
  assert.doesNotMatch(html, /Manual installation follows upstream instructions/);
  assert.match(html, /href="https:\/\/github\.com\/omacom\/omarchy-plugin-marketplace\/issues\/new\?template=verify-plugin\.yml"/);
  assert.match(html, /href="https:\/\/github\.com\/omacom\/omarchy-plugin-marketplace\/security\/advisories\/new"/);
  assert.doesNotMatch(html, /github\.com\/HANCORE-linux\/omarchy-plugin-marketplace/);
  assert.match(html, /<section class="detail-section security-notice-section" id="security" aria-labelledby="security-notice-title">[\s\S]*<strong id="security-notice-title">Security Notice<\/strong>/);
});

test("detail tags use clickable links with curated Games, Security, and AI labels", () => {
  const html = render({ tags: ["games", "security", "ai", "quickshell"] });
  assert.match(html, /<a class="tag tag-link" href="index\.html\?tag=games#catalog"[^>]*>Games<\/a>/);
  assert.match(html, /<a class="tag tag-link" href="index\.html\?tag=security#catalog"[^>]*>Security<\/a>/);
  assert.match(html, /<a class="tag tag-link" href="index\.html\?tag=ai#catalog"[^>]*>AI<\/a>/);
  assert.match(html, /<a class="tag tag-link" href="index\.html\?tag=quickshell#catalog"[^>]*>quickshell<\/a>/);
  assert.match(html, /class="detail-share-x" href="https:\/\/x\.com\/intent\/post\?[^"]*" target="_blank" rel="noreferrer" aria-label="Share Community Plugin on X">[\s\S]*<span>Share<\/span><\/a>/);
});

test("plugin preview uses an escaped native button", () => {
  const html = render({
    name: `\"><span data-injected>Unsafe</span>`,
    previewImage: "assets/img/plugins/example-detail.webp",
    previewWidth: 1200,
    previewHeight: 800,
  });

  assert.match(html, /<button class="detail-preview" type="button" data-preview-open/);
  assert.match(html, /aria-label="Open &quot;&gt;&lt;span data-injected&gt;Unsafe&lt;\/span&gt; preview"/);
  assert.match(html, /alt="&quot;&gt;&lt;span data-injected&gt;Unsafe&lt;\/span&gt; desktop preview"/);
  assert.doesNotMatch(html, /<figure class="detail-preview"|<span data-injected>/);
  assert.doesNotMatch(html, /data-preview-switcher/);
});

test("plugin detail renders an Animation/Screenshot switcher when a secondary static preview exists", () => {
  const html = render({
    previewImage: "assets/img/plugins/example-detail.webp",
    previewWidth: 960,
    previewHeight: 540,
    previewAnimated: true,
    previewSecondaryImage: "assets/img/plugins/example-still.webp",
    previewSecondaryWidth: 1600,
    previewSecondaryHeight: 900,
  });
  assert.match(html, /class="detail-preview-wrap"/);
  assert.match(html, /data-preview-switcher/);
  assert.match(html, /data-preview-choice="primary"[^>]*aria-pressed="true"[^>]*>Animation \(GIF\)<\/button>/);
  assert.match(html, /data-preview-choice="secondary"[^>]*aria-pressed="false"[^>]*>Screenshot<\/button>/);

  // Unsafe secondary URL is ignored
  const unsafeHtml = render({
    previewImage: "assets/img/plugins/example-detail.webp",
    previewSecondaryImage: "javascript:alert(1)",
  });
  assert.doesNotMatch(unsafeHtml, /data-preview-switcher/);

  // Clicking secondary tab updates the preview button & img attributes
  const attrs = new Map([["src", "assets/img/plugins/example-detail.webp"], ["width", "960"], ["height", "540"], ["alt", "Community Plugin desktop preview"]]);
  const previewImage = {
    alt: "Community Plugin desktop preview",
    setAttribute: (k, v) => attrs.set(k, v),
    getAttribute: (k) => attrs.get(k),
  };
  const triggerAttrs = new Map([["aria-label", "Open Community Plugin preview"]]);
  const trigger = {
    dataset: { fullSrc: "assets/img/plugins/example-detail.webp" },
    querySelector: (sel) => sel === "img" ? previewImage : null,
    setAttribute: (k, v) => triggerAttrs.set(k, v),
    getAttribute: (k) => triggerAttrs.get(k),
  };
  const makeBtn = (dataset, active) => {
    const classes = new Set(active ? ["is-active"] : []);
    const btnAttrs = new Map([["aria-pressed", String(active)]]);
    let clickHandler = null;
    return {
      dataset,
      classList: {
        toggle: (name, flag) => { if (flag) classes.add(name); else classes.delete(name); },
        contains: (name) => classes.has(name),
      },
      setAttribute: (k, v) => btnAttrs.set(k, v),
      getAttribute: (k) => btnAttrs.get(k),
      addEventListener: (type, fn) => { if (type === "click") clickHandler = fn; },
      click: () => clickHandler?.(),
    };
  };
  const primaryBtn = makeBtn({
    previewSrc: "assets/img/plugins/example-detail.webp",
    previewWidth: "960",
    previewHeight: "540",
    previewAlt: "Community Plugin animated preview",
    previewAriaLabel: "Open Community Plugin animated preview",
  }, true);
  const secondaryBtn = makeBtn({
    previewSrc: "assets/img/plugins/example-still.webp",
    previewWidth: "1600",
    previewHeight: "900",
    previewAlt: "Community Plugin static screenshot",
    previewAriaLabel: "Open Community Plugin static screenshot",
  }, false);
  const switcher = {
    querySelectorAll: (sel) => sel === "[data-preview-choice]" ? [primaryBtn, secondaryBtn] : [],
  };
  const root = {
    querySelector: (sel) => sel === "[data-preview-switcher]" ? switcher : sel === "[data-preview-open]" ? trigger : null,
  };
  setupPreviewSwitcher(root);
  secondaryBtn.click();
  assert.equal(trigger.dataset.fullSrc, "assets/img/plugins/example-still.webp");
  assert.equal(attrs.get("src"), "assets/img/plugins/example-still.webp");
  assert.equal(attrs.get("width"), "1600");
  assert.equal(attrs.get("height"), "900");
  assert.equal(secondaryBtn.getAttribute("aria-pressed"), "true");
  assert.equal(primaryBtn.getAttribute("aria-pressed"), "false");
  assert.equal(secondaryBtn.classList.contains("is-active"), true);
  assert.equal(primaryBtn.classList.contains("is-active"), false);
});

test("preview lightbox keeps untrusted alt text inert and restores focus", () => {
  const listenersFor = (element) => {
    element.listeners = new Map();
    element.addEventListener = (type, listener) => element.listeners.set(type, listener);
    return element;
  };
  const document = {
    createElement(tagName) {
      const element = listenersFor({ tagName, attributes: {} });
      element.setAttribute = (name, value) => { element.attributes[name] = String(value); };
      return element;
    },
  };
  const unsafeAlt = `\"><img src=x onerror=alert(1)> desktop preview`;
  const previewImage = {
    alt: unsafeAlt,
    currentSrc: "",
    src: "https://example.test/fallback.webp",
    getAttribute: (name) => ({ width: "1200", height: "800" })[name] || null,
  };
  const trigger = listenersFor({
    dataset: { fullSrc: "assets/img/plugins/example-detail.webp" },
    querySelector: (selector) => selector === "img" ? previewImage : null,
    focusOptions: null,
    focus(options) { this.focusOptions = options; },
  });
  const root = {
    ownerDocument: document,
    querySelector: (selector) => selector === "[data-preview-open]" ? trigger : null,
  };
  const dialog = listenersFor({
    open: false,
    children: [],
    closeCount: 0,
    replaceChildren(...children) { this.children = children; },
    showModal() { this.open = true; },
    close() { this.closeCount += 1; },
  });
  Object.defineProperty(dialog, "innerHTML", {
    set() { assert.fail("Lightbox content must not use innerHTML"); },
  });

  setupPreviewLightbox(root, dialog);
  trigger.listeners.get("click")();

  assert.equal(dialog.open, true);
  assert.equal(dialog.children.length, 2);
  const [closeButton, fullImage] = dialog.children;
  assert.equal(closeButton.tagName, "button");
  assert.equal(closeButton.attributes["aria-label"], "Close preview");
  assert.equal(fullImage.tagName, "img");
  assert.equal(fullImage.src, "assets/img/plugins/example-detail.webp");
  assert.equal(fullImage.alt, unsafeAlt);
  assert.equal(fullImage.width, 1200);
  assert.equal(fullImage.height, 800);

  closeButton.listeners.get("click")();
  dialog.listeners.get("click")({ target: dialog });
  assert.equal(dialog.closeCount, 2);

  dialog.listeners.get("close")();
  assert.deepEqual(dialog.children, []);
  assert.deepEqual(trigger.focusOptions, { preventScroll: true });
});

test("manual setup plugin details render the manual-install security context", () => {
  const html = render({
    installAvailable: false,
    installCommand: "",
    installNote: "Follow the upstream installation instructions.",
    status: "Manual setup",
  });

  assertCommunitySectionOrder(html);
  assert.match(html, /<h2>Availability<\/h2>/);
  assert.match(html, /<strong>Manual setup<\/strong>/);
  assert.match(html, /Snapshot unverified:<\/strong> This listed commit has not been verified\./);
  assert.match(html, /Manual installation follows upstream instructions and is not bound to the listed or verified snapshot/);
  assert.doesNotMatch(html, /This command clones the repository’s current HEAD/);
});

test("verified plugin details render only the exact verified snapshot", () => {
  const html = render({
    verificationStatus: "verified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "snapshot-verified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    listingValidatedAt: "2026-08-20T12:00:00.000Z",
    listingValidatedBranch: "main",
    upstreamCheckStatus: "passed",
    upstreamValidatedCommit: verifiedCommit,
    upstreamObservedCommit: verifiedCommit,
    upstreamObservedBranch: "main",
    upstreamCheckedAt: "2026-08-20T12:00:00.000Z",
  });

  assertCommunitySectionOrder(html);
  assert.match(html, /Snapshot verified:<\/strong> Marketplace verification covers only the exact commit/);
  assert.match(html, new RegExp(`<dt>Verified snapshot<\\/dt><dd><a href="https:\\/\\/github\\.com\\/example\\/community-plugin\\/commit\\/${verifiedCommit}"[\\s\\S]*<code>1111111<\\/code>`));
  assert.doesNotMatch(html, /Snapshot unverified:|Update unverified:|Contributor action:/);
});

test("changed upstream details preserve the verified snapshot and flag the update", () => {
  const html = render({
    verificationStatus: "unverified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "update-unverified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    listingValidatedAt: "2026-08-20T12:00:00.000Z",
    listingValidatedBranch: "main",
    upstreamCheckStatus: "passed",
    upstreamValidatedCommit: upstreamCommit,
    upstreamObservedCommit: upstreamCommit,
    upstreamObservedBranch: "main",
    upstreamCheckedAt: "2026-08-21T12:00:00.000Z",
  });

  assertCommunitySectionOrder(html);
  assert.match(html, /Snapshot verified:<\/strong>/);
  assert.match(html, /Update unverified:<\/strong> The latest upstream changes have not been verified\./);
  assert.match(html, /Contributor action:<\/strong> Submit the new exact commit/);
});

test("observed commit drift overrides stale snapshot coverage", () => {
  const html = render({
    verificationStatus: "verified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "snapshot-verified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    upstreamObservedCommit: upstreamCommit,
  });

  assert.match(html, /Snapshot verified:<\/strong>/);
  assert.match(html, /Update unverified:<\/strong> The latest upstream changes have not been verified\./);
  assert.match(html, /Contributor action:<\/strong> Submit the new exact commit/);
});

test("detail checks use a valid fallback when observed commit metadata is malformed", () => {
  const html = render({
    verificationStatus: "verified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "snapshot-verified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    upstreamObservedCommit: "malformed",
    upstreamValidatedCommit: upstreamCommit.toUpperCase(),
    upstreamCheckStatus: "passed",
  });

  assert.match(html, /Update unverified:<\/strong>/);
  assert.match(html, new RegExp(`/compare/${verifiedCommit}\\.\\.\\.${upstreamCommit}`));
  assert.doesNotMatch(html, /No changes detected|Could not determine/);
});

test("detail checks fail closed when current commit metadata is invalid", () => {
  const html = render({
    verificationStatus: "verified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "snapshot-verified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    upstreamObservedCommit: "malformed",
    upstreamValidatedCommit: "also-malformed",
    upstreamCheckStatus: "passed",
  });

  assert.match(html, /Update unverified:<\/strong>/);
  assert.match(html, /Could not determine/);
  assert.doesNotMatch(html, /View changes|No changes detected/);
});

test("compatibility failures override stale manual status and install commands", () => {
  const html = render({
    installAvailable: false,
    installCommand: "omarchy plugin add https://github.com/example/stale.git --enable",
    installNote: "The latest compatibility check failed.",
    status: "Manual setup",
    upstreamCheckStatus: "failed",
  });

  assertCommunitySectionOrder(html);
  assert.match(html, /<strong>Compatibility failed<\/strong>/);
  assert.match(html, /Compatibility has not been confirmed — any external install is not bound to the listed or verified snapshot\./);
  assert.doesNotMatch(html, /Manual installation follows upstream instructions|data-install-copy/);
});

test("mismatched snapshot commits fail closed as unverified", () => {
  const html = render({
    verificationStatus: "verified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "snapshot-verified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: upstreamCommit,
  });

  assert.match(html, /Snapshot unverified:<\/strong>/);
  assert.match(html, /Contributor action:<\/strong> Submit the exact listed commit/);
  assert.match(html, /<dt>Listing snapshot<\/dt>/);
  assert.doesNotMatch(html, /Snapshot verified:|Update unverified:|<dt>Verified snapshot<\/dt>/);
});

test("suite listings do not offer the unsupported verification workflow", () => {
  const html = render({
    installAvailable: false,
    installCommand: "",
    installNote: "Follow the suite installation instructions.",
    status: "Manual setup",
    repositoryLayout: "suite",
    verificationStatus: "unverified",
    verificationSnapshotStatus: "verified",
    verificationCoverage: "update-unverified",
    verificationCommit: verifiedCommit,
    listingValidatedCommit: verifiedCommit,
    upstreamObservedCommit: upstreamCommit,
  });

  assert.match(html, /Verification unavailable:<\/strong> Suite listings are outside the plugin verification workflow\./);
  assert.doesNotMatch(html, /Snapshot verified:|Snapshot unverified:|Update unverified:|Contributor action:|plugin verification form|detail-verification/);
});

test("community plugin author links to the marketplace author filter", () => {
  const html = render();

  assert.match(html, /<span>by <a href="index\.html\?author=example" aria-label="Show all plugins by @example">Example Maintainer<\/a><\/span>/);
});

test("built-in plugin author renders as plain text", () => {
  const html = render({
    builtIn: true,
    repo: "https://github.com/basecamp/omarchy",
    sourceType: "builtin",
    officialCommand: "omarchy plugin enable example.community-plugin",
    officialCommandLabel: "Enable plugin",
  });

  assert.match(html, /<span>by Example Maintainer<\/span>/);
  assert.doesNotMatch(html, /<a href="index\.html\?author=/);
});

test("selectSimilarPlugins ranks topical matches, excludes broken or duplicate entries, and diversifies authors", () => {
  const target = communityPlugin({
    id: "alpha.spotify-bar",
    name: "Spotify Bar",
    category: "Media",
    kind: "bar-widget",
    tags: ["spotify", "music", "bar-widget"],
    description: "Show current Spotify track and playback controls in the bar.",
    repo: "https://github.com/alice/spotify-bar",
    author: "Alice",
  });
  const candidates = [
    target,
    communityPlugin({
      id: "alpha.spotify-bar-dup",
      name: "Spotify Bar Duplicate Repo",
      category: "Media",
      tags: ["spotify", "music"],
      description: "Duplicate repository entry.",
      repo: "https://github.com/alice/spotify-bar.git/",
      author: "Alice",
    }),
    communityPlugin({
      id: "bob.failed-spotify",
      name: "Broken Spotify",
      category: "Media",
      tags: ["spotify", "music"],
      description: "Failed check should be excluded.",
      repo: "https://github.com/bob/broken-spotify",
      author: "Bob",
      upstreamCheckStatus: "failed",
    }),
    communityPlugin({
      id: "carol.placeholder-music",
      name: "Coming Soon Music",
      category: "Media",
      tags: ["spotify", "music"],
      description: "Placeholder should be excluded.",
      repo: "https://github.com/carol/coming-soon",
      author: "Carol",
      placeholder: true,
    }),
    communityPlugin({
      id: "dan.unrelated-vpn",
      name: "WireGuard VPN",
      category: "Security",
      kind: "service",
      tags: ["vpn", "wireguard"],
      description: "Manage encrypted WireGuard tunnels.",
      repo: "https://github.com/dan/wireguard",
      author: "Dan",
    }),
    communityPlugin({
      id: "erin.mpris-player",
      name: "MPRIS Music Bar",
      category: "Media",
      kind: "bar-widget",
      tags: ["music", "spotify", "mpris"],
      description: "Spotify and MPRIS track display with playback controls.",
      repo: "https://github.com/erin/mpris-player",
      author: "Erin",
      stars: 42,
      omarchyCompat: { status: "ready" },
    }),
    communityPlugin({
      id: "erin.spotify-mini",
      name: "Spotify Mini",
      category: "Media",
      kind: "bar-widget",
      tags: ["spotify", "music"],
      description: "Second Spotify widget from the same author.",
      repo: "https://github.com/erin/spotify-mini",
      author: "Erin",
      stars: 30,
    }),
    communityPlugin({
      id: "frank.now-playing",
      name: "Now Playing",
      category: "Media",
      kind: "bar-widget",
      tags: ["music", "audio"],
      description: "Live playback status for media players.",
      repo: "https://github.com/frank/now-playing",
      author: "Frank",
      stars: 18,
    }),
    communityPlugin({
      id: "grace.mpd-bar",
      name: "MPD Controls",
      category: "Media",
      kind: "bar-widget",
      tags: ["music", "mpd"],
      description: "Compact music player bar widget.",
      repo: "https://github.com/grace/mpd-bar",
      author: "Grace",
      stars: 12,
    }),
    communityPlugin({
      id: "heidi.radio-stream",
      name: "Radio Stream",
      category: "Media",
      kind: "bar-widget",
      tags: ["music", "radio"],
      description: "Internet radio playback controls.",
      repo: "https://github.com/heidi/radio-stream",
      author: "Heidi",
      stars: 9,
    }),
    communityPlugin({
      id: "ivan.lyrics-view",
      name: "Spotify Lyrics",
      category: "Media",
      kind: "overlay",
      tags: ["spotify", "lyrics"],
      description: "Synced Spotify track lyrics overlay.",
      repo: "https://github.com/ivan/lyrics-view",
      author: "Ivan",
      stars: 25,
    }),
    communityPlugin({
      id: "judy.album-art",
      name: "Album Art Popup",
      category: "Media",
      kind: "bar-widget",
      tags: ["music"],
      description: "Display cover art for current track.",
      repo: "https://github.com/judy/album-art",
      author: "Judy",
      stars: 7,
    }),
  ];

  const similar = selectSimilarPlugins(target, candidates, { limit: 6 });
  const ids = similar.map((item) => item.id);
  assert.equal(similar.length, 6);
  assert.equal(ids[0], "erin.mpris-player");
  assert.ok(!ids.includes("alpha.spotify-bar"));
  assert.ok(!ids.includes("alpha.spotify-bar-dup"));
  assert.ok(!ids.includes("bob.failed-spotify"));
  assert.ok(!ids.includes("carol.placeholder-music"));
  assert.ok(!ids.includes("dan.unrelated-vpn"));
  // Distinct authors fill all 6 slots before repeating Erin's second plugin.
  assert.ok(!ids.includes("erin.spotify-mini"));
  assert.deepEqual(selectSimilarPlugins(target, [target, candidates[4]], { limit: 6 }), []);
});

test("detailTemplate renders up to six escaped similar plugin cards after terms and rejects unsafe preview URLs", () => {
  const similarPlugins = Array.from({ length: 7 }, (_, index) => communityPlugin({
    id: `example.similar-${index + 1}`,
    name: index === 0 ? `<script>alert(1)</script> Twin` : `Similar ${index + 1}`,
    initials: `S${index + 1}`,
    author: index === 0 ? `<b>Bad</b>` : `Author ${index + 1}`,
    repo: `https://github.com/author${index + 1}/similar-${index + 1}`,
    description: `Related plugin number ${index + 1}.`,
    tags: ["desktop", "launcher"],
    stars: 10 + index,
    omarchyCompat: index === 0 ? { status: "ready" } : undefined,
    previewThumbnail: index === 0
      ? "javascript:alert(1)"
      : index === 1
        ? "assets/img/plugins/similar-2-card.webp"
        : "",
  }));

  const html = detailTemplate(communityPlugin(), { views: 0, copies: 0, hearts: 0 }, { similarPlugins });
  const termsIndex = html.indexOf('id="terms"');
  const similarIndex = html.indexOf('id="similar"');
  assert.ok(termsIndex >= 0 && similarIndex > termsIndex);
  assert.equal((html.match(/class="similar-card"/g) || []).length, 6);
  assert.match(html, /href="plugin\.html\?id=example\.similar-1"/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; Twin/);
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>|javascript:alert\(1\)/);
  assert.match(html, /<img src="assets\/img\/plugins\/similar-2-card\.webp"/);
  assert.match(html, /<span class="similar-card-compat">Compatible<\/span>/);
  assert.match(html, /<a class="similar-browse-link" href="index\.html\?category=Desktop#catalog">Browse Desktop <span aria-hidden="true">→<\/span><\/a>/);
  assert.doesNotMatch(render(), /id="similar"/);
});

test("selectAuthorPlugins lists other healthy community plugins by the same publisher", () => {
  const target = communityPlugin({
    id: "alice.clock",
    name: "Alice Clock",
    repo: "https://github.com/AliceDev/alice-clock",
    author: "Alice",
  });
  const candidates = [
    target,
    communityPlugin({
      id: "alice.clock-dup",
      name: "Clock Dup",
      repo: "https://github.com/alicedev/alice-clock.git/",
    }),
    communityPlugin({
      id: "alice.broken",
      name: "Broken",
      repo: "https://github.com/alicedev/broken",
      upstreamCheckStatus: "failed",
    }),
    communityPlugin({
      id: "alice.soon",
      name: "Coming Soon",
      repo: "https://github.com/alicedev/soon",
      placeholder: true,
    }),
    communityPlugin({
      id: "alice.builtin",
      name: "Built-in",
      repo: "https://github.com/alicedev/builtin",
      builtIn: true,
    }),
    communityPlugin({
      id: "bob.other",
      name: "Bob Plugin",
      repo: "https://github.com/bob/other",
      stars: 500,
    }),
    communityPlugin({
      id: "alice.notes",
      name: "Notes",
      repo: "https://github.com/alicedev/notes",
      stars: 40,
    }),
    communityPlugin({
      id: "alice.weather",
      name: "Weather",
      repo: "https://github.com/ALICEDEV/weather",
      stars: 12,
      omarchyCompat: { status: "ready" },
    }),
    communityPlugin({
      id: "alice.timer",
      name: "Timer",
      repo: "https://github.com/alicedev/timer",
      stars: 28,
      omarchyCompat: { status: "ready" },
    }),
  ];

  const picked = selectAuthorPlugins(target, candidates, { limit: 6 });
  assert.deepEqual(picked.map((item) => item.id), ["alice.timer", "alice.weather", "alice.notes"]);
  assert.deepEqual(selectAuthorPlugins({ ...target, builtIn: true }, candidates, { limit: 6 }), []);
});

test("listing checks collapse for healthy plugins and auto-open for compatibility issues or failures", () => {
  const healthyHtml = render({
    listingValidatedCommit: verifiedCommit,
    listingValidatedAt: "2026-08-20T12:00:00.000Z",
    listingValidatedBranch: "main",
    upstreamCheckStatus: "passed",
    upstreamValidatedCommit: verifiedCommit,
    upstreamObservedCommit: verifiedCommit,
    upstreamObservedBranch: "main",
    upstreamCheckedAt: "2026-08-20T12:00:00.000Z",
    omarchyCompat: { status: "ready" },
  });
  assert.match(healthyHtml, /<details class="listing-checks-details">/);
  assert.doesNotMatch(healthyHtml, /<details class="listing-checks-details" open>/);
  assert.match(healthyHtml, /<summary class="listing-checks-summary">[\s\S]*<h3 id="listing-checks-title">Listing checks<\/h3>[\s\S]*Passed[\s\S]*Compatible[\s\S]*<code>1111111<\/code>[\s\S]*No changes/);
  assert.match(healthyHtml, /class="detail-action-buttons"[\s\S]*class="detail-share-x"[\s\S]*class="detail-source-link" href="https:\/\/github\.com\/example\/community-plugin" target="_blank" rel="noreferrer" aria-label="View Community Plugin source on GitHub"/);
  assert.doesNotMatch(render({ sourceUrl: "javascript:alert(1)", repo: "javascript:alert(1)" }), /class="detail-source-link"/);

  const needsFixesHtml = render({
    listingValidatedCommit: verifiedCommit,
    listingValidatedAt: "2026-08-20T12:00:00.000Z",
    listingValidatedBranch: "main",
    upstreamCheckStatus: "passed",
    omarchyCompat: { status: "needs-fixes", issues: [{ summary: "Deprecated import" }] },
  });
  assert.match(needsFixesHtml, /<details class="listing-checks-details" open>/);

  const failedHtml = render({
    listingValidatedCommit: verifiedCommit,
    listingValidatedAt: "2026-08-20T12:00:00.000Z",
    listingValidatedBranch: "main",
    upstreamCheckStatus: "failed",
  });
  assert.match(failedHtml, /<details class="listing-checks-details" open>/);
});

test("detailTemplate renders and toggles the Similar plugins and More by author tabs", () => {
  const similarPlugins = [communityPlugin({
    id: "other.peer",
    name: "Peer Plugin",
    repo: "https://github.com/other/peer",
  })];
  const authorPlugins = [communityPlugin({
    id: "example.second",
    name: "Second Plugin",
    repo: "https://github.com/example/second",
  })];

  const html = detailTemplate(communityPlugin(), { views: 0, copies: 0, hearts: 0 }, {
    similarPlugins,
    authorPlugins,
    authorPluginCount: 4,
  });
  assert.match(html, /data-similar-tab="related" aria-pressed="true">Similar plugins<\/button>/);
  assert.match(html, /data-similar-tab="author" aria-pressed="false">More by @example <span class="similar-tab-count">4<\/span><\/button>/);
  assert.match(html, /data-similar-browse="related" href="index\.html\?category=Desktop#catalog"/);
  assert.match(html, /data-similar-browse="author" href="index\.html\?author=example#catalog" hidden>/);
  assert.match(html, /data-similar-panel="related">[\s\S]*other\.peer/);
  assert.match(html, /data-similar-panel="author" hidden>[\s\S]*example\.second/);

  const authorOnlyHtml = detailTemplate(communityPlugin(), { views: 0, copies: 0, hearts: 0 }, {
    similarPlugins: [],
    authorPlugins,
  });
  assert.match(authorOnlyHtml, /<h2 id="similar-plugins-title">More by @example<\/h2>/);
  assert.doesNotMatch(authorOnlyHtml, /data-similar-tab=/);

  const makeEl = (dataset, initial = {}) => {
    const attrs = { ...initial };
    const listeners = new Map();
    return {
      dataset,
      hidden: Boolean(initial.hidden),
      setAttribute: (k, v) => { attrs[k] = String(v); },
      getAttribute: (k) => attrs[k],
      addEventListener: (type, fn) => listeners.set(type, fn),
      click: () => listeners.get("click")?.(),
    };
  };
  const relatedTab = makeEl({ similarTab: "related" }, { "aria-pressed": "true" });
  const authorTab = makeEl({ similarTab: "author" }, { "aria-pressed": "false" });
  const relatedPanel = makeEl({ similarPanel: "related" }, { hidden: false });
  const authorPanel = makeEl({ similarPanel: "author" }, { hidden: true });
  const relatedBrowse = makeEl({ similarBrowse: "related" }, { hidden: false });
  const authorBrowse = makeEl({ similarBrowse: "author" }, { hidden: true });
  const root = {
    querySelectorAll: (selector) => ({
      "[data-similar-tab]": [relatedTab, authorTab],
      "[data-similar-panel]": [relatedPanel, authorPanel],
      "[data-similar-browse]": [relatedBrowse, authorBrowse],
    })[selector] || [],
  };

  setupSimilarTabs(root);
  authorTab.click();
  assert.equal(relatedTab.getAttribute("aria-pressed"), "false");
  assert.equal(authorTab.getAttribute("aria-pressed"), "true");
  assert.equal(relatedPanel.hidden, true);
  assert.equal(authorPanel.hidden, false);
  assert.equal(relatedBrowse.hidden, true);
  assert.equal(authorBrowse.hidden, false);

  relatedTab.click();
  assert.equal(relatedTab.getAttribute("aria-pressed"), "true");
  assert.equal(authorTab.getAttribute("aria-pressed"), "false");
  assert.equal(relatedPanel.hidden, false);
  assert.equal(authorPanel.hidden, true);
  assert.equal(relatedBrowse.hidden, false);
  assert.equal(authorBrowse.hidden, true);
});
