const supportedKinds = new Set([
  "bar-widget",
  "panel",
  "overlay",
  "menu",
  "service",
  "bar",
]);

const validBarSections = new Set([
  "left",
  "centerBegin",
  "center",
  "centerEnd",
  "tray",
  "right",
]);

const kindEntryKeys = Object.freeze({
  "bar-widget": "barWidget",
  panel: "panel",
  overlay: "overlay",
  menu: "menu",
  service: "service",
  bar: "bar",
});

const manifestFieldLimits = Object.freeze({
  id: 128,
  name: 120,
  version: 64,
  author: 120,
  description: 500,
  license: 120,
});

const restrictedAuthServices = new Set([
  "omarchy.lock",
  "omarchy.polkit",
  "omarchy.fingerprint",
]);

export function parseGitHubRepoInput(value) {
  const raw = String(value || "").trim();
  if (!raw) return null;
  let candidate = raw;
  if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?\/?$/.test(candidate)) {
    candidate = `https://github.com/${candidate}`;
  } else if (/^github\.com\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  let url;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  const segments = url.pathname.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
  if (segments.length < 2) return null;
  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(owner)) return null;
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || repo === "." || repo === "..") return null;
  return {
    owner,
    repo,
    slug: `${owner}/${repo}`,
    url: `https://github.com/${owner}/${repo}`,
  };
}

function stripQmlCommentsAndStrings(source) {
  let out = "";
  let inBlockComment = false;
  let inLineComment = false;
  let quote = "";
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] || "";
    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += "\n";
      } else {
        out += " ";
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        out += "  ";
        i += 1;
      } else {
        out += ch === "\n" ? "\n" : " ";
      }
      continue;
    }
    if (quote) {
      if (ch === "\\" && next) {
        out += "  ";
        i += 1;
      } else if (ch === quote) {
        quote = "";
        out += " ";
      } else {
        out += ch === "\n" ? "\n" : " ";
      }
      continue;
    }
    if (ch === "/" && next === "/") {
      inLineComment = true;
      out += "  ";
      i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      out += "  ";
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += " ";
      continue;
    }
    out += ch;
  }
  return out;
}

function stripQmlComments(source) {
  let out = "";
  let inBlockComment = false;
  let inLineComment = false;
  let quote = "";
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1] || "";
    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += "\n";
      } else {
        out += " ";
      }
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        out += "  ";
        i += 1;
      } else {
        out += ch === "\n" ? "\n" : " ";
      }
      continue;
    }
    if (quote) {
      if (ch === "\\" && next) {
        out += ch + next;
        i += 1;
      } else {
        if (ch === quote) quote = "";
        out += ch;
      }
      continue;
    }
    if (ch === "/" && next === "/") {
      inLineComment = true;
      out += "  ";
      i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      out += "  ";
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    }
    out += ch;
  }
  return out;
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text[i] === "\n") line += 1;
  }
  return line;
}

function isSafeRelativePath(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.startsWith("/") || value.includes("..") || /[\\:\r\n\0]/.test(value)) {
    return false;
  }
  return true;
}

export function validatePluginManifest(manifest, filePaths = new Set()) {
  const checks = [];
  const add = (severity, id, title, detail, file = "manifest.json") => {
    checks.push({ severity, id, title, detail, file });
  };

  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    add("error", "manifest-json", "Invalid manifest.json", "manifest.json must be a JSON object.");
    return checks;
  }

  if (manifest.schemaVersion !== 1) {
    add(
      "error",
      "manifest-schema-version",
      "Unsupported schemaVersion",
      `Expected numeric schemaVersion: 1 (found ${JSON.stringify(manifest.schemaVersion)}).`,
    );
  }

  for (const field of ["id", "name", "version", "author", "description"]) {
    const val = manifest[field];
    if (typeof val !== "string" || !val.trim()) {
      add("error", `manifest-missing-${field}`, `Missing required field "${field}"`, `Marketplace submission requires a non-empty string "${field}" in manifest.json.`);
      continue;
    }
    const normalized = val.trim();
    if (field === "id" && val !== normalized) {
      add("error", "manifest-id-whitespace", 'Plugin ID has leading or trailing whitespace', 'Remove leading and trailing spaces from manifest.id.');
    }
    if (/[\u0000-\u001f\u007f-\u009f]/u.test(normalized)) {
      add("error", `manifest-${field}-control-chars`, `Field "${field}" contains control characters`, `Remove control characters from manifest.${field}.`);
    }
    if (normalized.length > manifestFieldLimits[field]) {
      add(
        "error",
        `manifest-${field}-length`,
        `Field "${field}" exceeds ${manifestFieldLimits[field]} characters`,
        `Marketplace submission limits manifest.${field} to ${manifestFieldLimits[field]} characters.`,
      );
    }
  }

  if (manifest.license !== undefined) {
    if (typeof manifest.license !== "string" || !manifest.license.trim()) {
      add("error", "manifest-license-invalid", 'Invalid "license" field', 'When present, manifest.license must be a non-empty string.');
    } else {
      const normalizedLicense = manifest.license.trim();
      if (/[\u0000-\u001f\u007f-\u009f]/u.test(normalizedLicense)) {
        add("error", "manifest-license-control-chars", 'Field "license" contains control characters', 'Remove control characters from manifest.license.');
      }
      if (normalizedLicense.length > manifestFieldLimits.license) {
        add(
          "error",
          "manifest-license-length",
          `Field "license" exceeds ${manifestFieldLimits.license} characters`,
          `Marketplace submission limits manifest.license to ${manifestFieldLimits.license} characters.`,
        );
      }
    }
  }

  if (typeof manifest.id === "string" && manifest.id.trim()) {
    const id = manifest.id.trim();
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(id) || id.includes("..")) {
      add("error", "manifest-id-format", `Invalid plugin ID "${id}"`, "Use a namespaced identifier such as io.github.yourname.plugin-name.");
    } else if (id !== id.toLowerCase()) {
      add("error", "manifest-id-uppercase", `Plugin ID "${id}" must be lowercase`, "Community marketplace plugin IDs must use lowercase characters only.");
    } else if (/^omarchy\./i.test(id)) {
      add("error", "manifest-id-reserved", `Reserved plugin ID "${id}"`, "The omarchy.* namespace is reserved for built-in plugins.");
    }
  }

  if (!Array.isArray(manifest.kinds) || manifest.kinds.length === 0) {
    add("error", "manifest-kinds", 'Missing or empty "kinds"', "Declare at least one supported kind: bar-widget, panel, overlay, menu, service, or bar.");
  } else {
    const invalidKinds = manifest.kinds.filter((kind) => typeof kind !== "string" || !supportedKinds.has(kind));
    if (invalidKinds.length) {
      add("error", "manifest-kinds-unsupported", `Unsupported kind(s): ${invalidKinds.join(", ")}`, "Supported kinds are bar-widget, panel, overlay, menu, service, and bar.");
    }
  }

  if (!manifest.entryPoints || typeof manifest.entryPoints !== "object" || Array.isArray(manifest.entryPoints)) {
    add("error", "manifest-entrypoints", 'Missing "entryPoints" object', "Map each declared kind to its QML entry point file.");
  } else {
    if (Array.isArray(manifest.kinds)) {
      for (const kind of manifest.kinds) {
        const expectedKey = kindEntryKeys[kind];
        if (expectedKey && !Object.hasOwn(manifest.entryPoints, expectedKey)) {
          add("error", "manifest-entrypoint-key", `Missing entryPoints.${expectedKey}`, `Kind "${kind}" requires entryPoints.${expectedKey}.`);
        }
      }
    }
    const entries = Object.entries(manifest.entryPoints);
    if (entries.length === 0) {
      add("error", "manifest-entrypoints-empty", 'Empty "entryPoints" object', "Declare at least one entry point file in manifest.entryPoints.");
    }
    for (const [key, ep] of entries) {
      if (!isSafeRelativePath(ep)) {
        add("error", "manifest-entrypoint-path", `Unsafe entry point path for "${key}"`, "Entry points must be safe relative paths without leading slashes, backslashes, colons, or '..'.");
      } else if (filePaths.size > 0 && !filePaths.has(ep.replace(/^\.\//, ""))) {
        add("error", "manifest-entrypoint-missing", `Entry point file not found: ${ep}`, `entryPoints.${key} points to "${ep}", which does not exist in the repository.`);
      }
    }
  }

  if (
    manifest.barWidget
    && typeof manifest.barWidget === "object"
    && !Array.isArray(manifest.barWidget)
    && Object.hasOwn(manifest.barWidget, "defaultSection")
  ) {
    const section = manifest.barWidget.defaultSection;
    if (typeof section !== "string" || !validBarSections.has(section)) {
      add(
        "error",
        "manifest-bar-section",
        `Invalid barWidget.defaultSection "${section}"`,
        "Allowed sections in Omarchy 4.5 / 4.6+ are left, centerBegin, center, centerEnd, tray, and right.",
      );
    } else if (section === "center") {
      add(
        "warning",
        "bar-widget-center-section-note",
        'barWidget.defaultSection is "center"',
        'In Omarchy 4.5 / 4.6+, "center" places widgets in centerEnd beside the clock so the clock stays centered. Use centerEnd explicitly if that is what you intend.',
      );
    }
  }

  return checks;
}

function normalizeRelativePath(value) {
  return String(value || "").trim().replace(/^\.\//, "").replace(/^\/+/, "");
}

function pinsQtQuickBelow612(stripped) {
  let hasPinnedBelow612 = false;
  const importPattern = /(?:^|[;\n])\s*import\s+QtQuick(?![.\w$])(?:\s+(\d+)(?:\.(\d+))?)?(?:\s+as\s+[A-Za-z_]\w*)?\s*(?=[;\n]|$)/g;
  for (const match of stripped.matchAll(importPattern)) {
    const majorStr = match[1];
    const minorStr = match[2];
    if (majorStr === undefined) {
      return false;
    }
    const major = Number(majorStr);
    if (minorStr === undefined) {
      if (major >= 6) return false;
      hasPinnedBelow612 = true;
      continue;
    }
    const minor = Number(minorStr);
    if (major > 6 || (major === 6 && minor >= 12)) {
      return false;
    }
    hasPinnedBelow612 = true;
  }
  return hasPinnedBelow612;
}

function buildNestedManifestMap(nestedManifests = []) {
  const byDir = new Map();
  if (!Array.isArray(nestedManifests)) return byDir;
  for (const entry of nestedManifests) {
    if (!entry || typeof entry !== "object") continue;
    const manifest = entry.manifest;
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) continue;
    const normalized = normalizeRelativePath(entry.path);
    if (!/(?:^|\/)manifest\.json$/i.test(normalized)) continue;
    const slashIndex = normalized.lastIndexOf("/");
    const dir = slashIndex >= 0 ? normalized.slice(0, slashIndex) : "";
    byDir.set(dir, manifest);
  }
  return byDir;
}

function resolveOwningManifest(filePath, rootManifest, nestedManifestMap) {
  if (!nestedManifestMap || nestedManifestMap.size === 0) return rootManifest;
  const normalized = normalizeRelativePath(filePath);
  let slashIndex = normalized.lastIndexOf("/");
  while (slashIndex >= 0) {
    const dir = normalized.slice(0, slashIndex);
    if (nestedManifestMap.has(dir)) {
      return nestedManifestMap.get(dir);
    }
    slashIndex = dir.lastIndexOf("/");
  }
  return nestedManifestMap.get("") || rootManifest;
}

export function checkQmlCompatibility(qmlFiles = [], manifest = null, options = {}) {
  const checks = [];
  const add = (severity, id, title, detail, file) => {
    checks.push({ severity, id, title, detail, file });
  };

  const kinds = Array.isArray(manifest?.kinds) ? manifest.kinds : [];
  const isBarWidget = kinds.includes("bar-widget");
  const isFullBar = kinds.includes("bar");
  const nestedManifestMap = buildNestedManifestMap(options?.nestedManifests);
  const repoHasFullBar = isFullBar
    || [...nestedManifestMap.values()].some((item) => Array.isArray(item?.kinds) && item.kinds.includes("bar"));
  const barWidgetEntry = typeof manifest?.entryPoints?.barWidget === "string"
    ? manifest.entryPoints.barWidget.replace(/^\.\//, "")
    : "";

  let barWidgetChecksVertical = false;

  for (const { path, content } of qmlFiles) {
    if (typeof content !== "string" || !content) continue;
    const stripped = stripQmlCommentsAndStrings(content);
    const withoutComments = stripQmlComments(content);
    const importsCommons = /\bimport\s+qs\.Commons\b/.test(stripped);
    const definesOwnColorProp = /\bproperty\s+\w+\s+Color\b/.test(stripped);
    const pinnedBelowQt612 = pinsQtQuickBelow612(stripped);
    const owningManifest = resolveOwningManifest(path, manifest, nestedManifestMap);
    const fileIsFullBar = Array.isArray(owningManifest?.kinds) && owningManifest.kinds.includes("bar");

    // 1. Qt 6.12 unqualified Color.* shadowing (#14553, #16512)
    if (!definesOwnColorProp && !pinnedBelowQt612) {
      const bareColorMatch = /(?<![.\w$])Color\.(?:background|foreground|accent|selection|muted|urgent|bar|popups|menu|osd|lock|border|surface|text|bg|fg|dark|light|bright|red|green|yellow|blue|magenta|cyan|white|black|alpha)\b/.exec(stripped)
        || (importsCommons ? /\btarget\s*:\s*Color\b/.exec(stripped) : null);
      if (bareColorMatch) {
        const line = lineNumberAt(stripped, bareColorMatch.index);
        add(
          "error",
          "qt612-unqualified-color",
          `Unqualified Color reference in ${path}:${line}`,
          'Qt 6.12 in Omarchy 4.5 / 4.6+ introduces its own QtQuick.Color type that shadows bare "Color". Add "import qs.Commons as Commons" and use "Commons.Color.*".',
          path,
        );
      }
    }

    // 2. Removed legacy Color.bg / Color.fg keys (afa2839a5a)
    const legacyKeyMatch = /\bColor\.(?:bg|fg|darkBg|darkerBg|lighterBg|darkFg|lightFg|brightFg)\b/.exec(stripped);
    if (legacyKeyMatch) {
      const line = lineNumberAt(stripped, legacyKeyMatch.index);
      add(
        "error",
        "legacy-bg-fg-color-key",
        `Removed palette key "${legacyKeyMatch[0]}" in ${path}:${line}`,
        'Omarchy removed short "bg"/"fg" palette keys. Replace them with "Commons.Color.background" / "Commons.Color.foreground".',
        path,
      );
    }

    // 3. Restricted third-party shell/registry capabilities (1702cf0bee, #16512)
    const crossServicePattern = /(\bbar\s*(?:\?\.|\.)\s*shell\s*(?:\?\.|\.)\s*)?\b(serviceFor|firstPartyServiceFor)\s*\(\s*["'](omarchy\.[a-z0-9._-]+)["']\s*\)/gi;
    for (const crossServiceMatch of withoutComments.matchAll(crossServicePattern)) {
      const viaBarFacade = Boolean(crossServiceMatch[1])
        && crossServiceMatch[2].toLowerCase() === "firstpartyservicefor";
      const targetId = crossServiceMatch[3];
      const normalizedTargetId = targetId.toLowerCase();
      const allowedByBar = fileIsFullBar || (repoHasFullBar && viaBarFacade);
      const blocked = restrictedAuthServices.has(normalizedTargetId) || !allowedByBar;
      if (blocked) {
        const line = lineNumberAt(withoutComments, crossServiceMatch.index);
        add(
          "error",
          "third-party-service-restricted",
          `Restricted service lookup "${targetId}" in ${path}:${line}`,
          "Omarchy 4.5 / 4.6+ restricts third-party plugins to their own service via PluginShellApi and blocks authentication services (omarchy.lock, omarchy.polkit, omarchy.fingerprint).",
          path,
        );
        break;
      }
    }

    const hostRegistryMatch = /\bpluginRegistry\.(?:firstPartyPlugins|services|loadPlugin|unloadPlugin)\b/.exec(stripped);
    if (hostRegistryMatch) {
      const line = lineNumberAt(stripped, hostRegistryMatch.index);
      add(
        "error",
        "third-party-registry-restricted",
        `Host pluginRegistry internal "${hostRegistryMatch[0]}" in ${path}:${line}`,
        "Omarchy 4.5 / 4.6+ injects a self-scoped PluginRegistryApi facade instead of the raw host PluginRegistry.",
        path,
      );
    }

    // 4. Spawning a second Quickshell instance
    const secondQsMatch = /(?:execDetached\s*\(\s*\[?|command\s*:\s*\[)\s*["'](?:quickshell|qs)["']/i.exec(withoutComments);
    if (secondQsMatch && !/\bqs\s+log\b/i.test(withoutComments.slice(secondQsMatch.index, secondQsMatch.index + 80))) {
      const line = lineNumberAt(withoutComments, secondQsMatch.index);
      add(
        "error",
        "second-quickshell-process",
        `Spawns a second Quickshell process in ${path}:${line}`,
        "Omarchy plugins share the single omarchy-shell Quickshell process and must not launch a separate Quickshell instance.",
        path,
      );
    }

    // 5. Vertical bar awareness check for bar widgets
    if (isBarWidget && (!barWidgetEntry || path === barWidgetEntry || path.endsWith(`/${barWidgetEntry}`) || /BarWidget/i.test(path))) {
      if (/\bvertical\b|\bbarSize\b|\bfixedEdge\b/.test(stripped)) {
        barWidgetChecksVertical = true;
      }
    }
  }

  if (isBarWidget && qmlFiles.length > 0 && !barWidgetChecksVertical) {
    add(
      "warning",
      "bar-widget-no-vertical-support",
      "No vertical bar layout handling detected",
      'Omarchy 4.5 / 4.6+ supports vertical bars. Consider checking "root.vertical" (and "root.barSize" / "root.fixedEdge") in your bar widget so it renders cleanly on left/right bars.',
      barWidgetEntry || qmlFiles[0].path,
    );
  }

  return checks;
}

export const nonRuntimeCompatDirPattern = /(?:^|\/)(?:\.github|test|tests|fixtures|node_modules|demo|demos|example|examples|docs|doc|mock|mocks|harness)\//i;

export function isExcludedCompatQmlPath(relativePath, entryPointPaths = null) {
  const normalized = String(relativePath || "").replace(/^\.\//, "");
  if (entryPointPaths && entryPointPaths.has(normalized)) return false;
  return nonRuntimeCompatDirPattern.test(normalized);
}

export function normalizeManifestPath(value) {
  const raw = String(value || "").trim().replace(/^\.\//, "");
  if (!raw || raw === "manifest.json") return "manifest.json";
  if (/^[A-Za-z0-9._-]+\/manifest\.json$/i.test(raw) && !raw.includes("..")) {
    return raw;
  }
  return "manifest.json";
}

export function checkRepositoryReadiness({
  treeEntries = [],
  manifest = null,
  manifestPath = "manifest.json",
  manifestError = "",
  nestedManifests = [],
  qmlFiles = [],
  textFiles = [],
  catalogIds = null,
  scanMeta = {},
} = {}) {
  const checks = [];
  const add = (severity, id, title, detail, file = "") => {
    checks.push({ severity, id, title, detail, file });
  };

  const targetManifestPath = normalizeManifestPath(manifestPath);
  const pluginDirPrefix = targetManifestPath.includes("/")
    ? targetManifestPath.slice(0, targetManifestPath.lastIndexOf("/") + 1)
    : "";

  const filePaths = new Set();
  const pluginFilePaths = new Set();
  const symlinks = [];
  for (const entry of treeEntries) {
    if (!entry || !entry.path) continue;
    if (entry.mode === "120000") {
      if (!pluginDirPrefix || entry.path.startsWith(pluginDirPrefix)) symlinks.push(entry.path);
    } else if (entry.type === "blob" || !entry.type) {
      filePaths.add(entry.path);
      if (!pluginDirPrefix) {
        pluginFilePaths.add(entry.path);
      } else if (entry.path.startsWith(pluginDirPrefix)) {
        pluginFilePaths.add(entry.path.slice(pluginDirPrefix.length));
      }
    }
  }

  if (symlinks.length > 0) {
    add(
      "error",
      "repo-symlinks",
      `Repository contains symlink(s): ${symlinks.slice(0, 3).join(", ")}`,
      "omarchy plugin validate rejects plugin directories containing symlinks.",
      symlinks[0],
    );
  }

  const hasTargetManifest = filePaths.has(targetManifestPath);
  if (!hasTargetManifest) {
    add(
      "error",
      "repo-manifest-missing",
      pluginDirPrefix ? `Missing ${targetManifestPath}` : "Missing root manifest.json",
      pluginDirPrefix
        ? `Expected plugin manifest at ${targetManifestPath}.`
        : "Place manifest.json at the root of the public GitHub repository.",
      targetManifestPath,
    );
  } else if (manifestError) {
    add("error", "manifest-parse-error", `Invalid ${targetManifestPath} JSON`, manifestError, targetManifestPath);
  } else {
    checks.push(...validatePluginManifest(manifest, pluginFilePaths));
  }

  const hasReadme = [...filePaths].some((path) => /^readme(?:\.[a-z0-9]+)?$/i.test(path));
  if (!hasReadme) {
    add("error", "repo-readme-missing", "Missing root README", "Add a root README.md with installation, usage, dependencies, and removal instructions.");
  }

  const hasLicense = [...filePaths].some((path) => /^(?:license|licence|copying)(?:\.[a-z0-9]+)?$/i.test(path));
  if (!hasLicense) {
    add("error", "repo-license-missing", "Missing root LICENSE file", "Add a root LICENSE file so users and the marketplace know the plugin terms.");
  }

  const alreadyListed = Boolean(manifest?.id && catalogIds && catalogIds.has(manifest.id));
  const hasPreview = [...filePaths].some((path) => /^preview\.(?:png|jpe?g|webp|avif|gif)$/i.test(path));
  if (!hasPreview) {
    if (alreadyListed || pluginDirPrefix) {
      add("warning", "repo-preview-missing", "No root preview image found", "Required for new submissions. Adding preview.png (or .webp / .jpg / .avif / .gif) gives your plugin a screenshot card in the marketplace.");
    } else {
      add("error", "repo-preview-missing", "Missing root preview image", "New submissions require a root preview.png (or .webp / .jpg / .jpeg / .avif / .gif) image.");
    }
  }

  if (alreadyListed) {
    add(
      "warning",
      "catalog-id-exists",
      `Plugin ID "${manifest.id}" is already listed in the marketplace`,
      "If you are updating this listed plugin, use the Verify or Update form. If this is a new plugin, choose a unique ID.",
      "manifest.json",
    );
  }

  const readableQmlFiles = qmlFiles.filter((file) => typeof file?.content === "string");
  const readableTextFiles = textFiles.filter((file) => typeof file?.content === "string");
  const implicitUnread = [
    ...qmlFiles.filter((file) => typeof file?.content !== "string").map((file) => file?.path).filter(Boolean),
    ...textFiles.filter((file) => typeof file?.content !== "string").map((file) => file?.path).filter(Boolean),
  ];
  const unreadFiles = [...new Set([...(Array.isArray(scanMeta?.unreadFiles) ? scanMeta.unreadFiles : []), ...implicitUnread])];
  const omittedQmlCount = Number(scanMeta?.omittedQmlCount) || 0;
  const omittedScriptCount = Number(scanMeta?.omittedScriptCount) || 0;
  const oversizedFiles = Array.isArray(scanMeta?.oversizedFiles) ? scanMeta.oversizedFiles : [];
  const treeTruncated = Boolean(scanMeta?.treeTruncated);

  checks.push(...checkQmlCompatibility(readableQmlFiles, manifest, { nestedManifests }));

  // Quick pre-check for blocking Automated Security Baseline patterns
  for (const { path, content } of readableTextFiles) {
    if (!content) continue;
    if (/\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b/i.test(content)) {
      add(
        "warning",
        "security-curl-pipe-shell",
        `Download-to-shell pattern in ${path}`,
        "The Automated Security Baseline flags curl/wget pipe-to-shell commands. Prefer standard package installs or pinned releases.",
        path,
      );
    }
    if (/\bcargo\s+install\b[^\n]*--git\b(?![^\n]*--rev\s+[0-9a-f]{40}\b)/i.test(content)) {
      add(
        "warning",
        "security-cargo-git-unpinned",
        `Unpinned cargo install --git in ${path}`,
        "Pin external Git builds with a full 40-character --rev commit SHA to pass the Automated Security Baseline.",
        path,
      );
    }
    if (/\bNOPASSWD\s*:\s*ALL\b/i.test(content)) {
      add(
        "error",
        "security-sudoers-all",
        `Dangerous NOPASSWD: ALL rule in ${path}`,
        "The Automated Security Baseline blocks passwordless ALL sudoers policies.",
        path,
      );
    }
  }

  if (unreadFiles.length > 0) {
    const sample = unreadFiles.slice(0, 3).join(", ");
    const extra = unreadFiles.length > 3 ? ` (+${unreadFiles.length - 3} more)` : "";
    add(
      "warning",
      "scan-unread-files",
      `Could not download ${unreadFiles.length} file${unreadFiles.length === 1 ? "" : "s"} for scanning`,
      `Skipped unread file(s): ${sample}${extra}. Re-run the check or run omarchy plugin validate and qmllint locally for a complete scan.`,
      unreadFiles[0],
    );
  }

  const omittedReasons = [];
  if (treeTruncated) omittedReasons.push("GitHub truncated the repository tree");
  if (omittedQmlCount > 0) omittedReasons.push(`${omittedQmlCount} additional QML file${omittedQmlCount === 1 ? "" : "s"} beyond the browser scan cap`);
  if (omittedScriptCount > 0) omittedReasons.push(`${omittedScriptCount} additional shell script${omittedScriptCount === 1 ? "" : "s"} beyond the browser scan cap`);
  if (oversizedFiles.length > 0) omittedReasons.push(`${oversizedFiles.length} file${oversizedFiles.length === 1 ? "" : "s"} over the 512 KB browser scan limit`);
  if (omittedReasons.length > 0) {
    add(
      "warning",
      "scan-omitted-files",
      "Partial repository scan",
      `Not all files were inspected in the browser (${omittedReasons.join("; ")}). Run omarchy plugin validate and qmllint locally for full coverage.`,
    );
  }

  const incomplete = unreadFiles.length > 0 || omittedReasons.length > 0;
  const errors = checks.filter((item) => item.severity === "error");
  const warnings = checks.filter((item) => item.severity === "warning");
  const status = errors.length > 0
    ? "incompatible"
    : incomplete
      ? "incomplete"
      : warnings.length > 0
        ? "compatible-with-notes"
        : "compatible";

  return {
    status,
    incomplete,
    errors,
    warnings,
    checks,
    summary: {
      errorCount: errors.length,
      warningCount: warnings.length,
      qmlScanned: readableQmlFiles.length,
      unreadCount: unreadFiles.length,
      omittedCount: omittedQmlCount + omittedScriptCount + oversizedFiles.length,
      hasPreview,
    },
  };
}

export function buildFixPrompt(repoUrl, report) {
  const nonFixableIds = new Set([
    "repo-preview-optional",
    "catalog-id-exists",
    "scan-unread-files",
    "scan-omitted-files",
  ]);
  const issues = [...(report?.errors || []), ...(report?.warnings || [])]
    .filter((item) => !nonFixableIds.has(item.id));
  if (!issues.length) return "";
  const list = issues
    .map((item, index) => `${index + 1}. [${item.severity.toUpperCase()}] ${item.title}${item.file ? ` (${item.file})` : ""}: ${item.detail}`)
    .join("\n");
  return `Update my Omarchy shell plugin (${repoUrl}) so it is fully compatible with Omarchy 4.5 / 4.6+ (Qt 6.12) and passes Omarchy Plugin Marketplace validation.

Before editing, read $OMARCHY_PATH/docs/omarchy-shell.md and $OMARCHY_PATH/shell/Ui/PluginBarApi.qml so the code matches the installed shell contract.

Fix these issues found by the static compatibility check:
${list}

After fixing them, run and confirm zero errors from:
- omarchy plugin validate "$PLUGIN_DIR"
- qmllint -I "$OMARCHY_PATH/shell" "$PLUGIN_DIR"/*.qml
- omarchy-shell shell rescanPlugins && omarchy plugin list --json`;
}
