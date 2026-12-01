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

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text[i] === "\n") line += 1;
  }
  return line;
}

function isSafeRelativePath(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.includes("\n") || value.includes("\r") || value.startsWith("/") || value.startsWith("\\")) {
    return false;
  }
  return !value.split(/[\\/]/).some((part) => part === "..");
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

  for (const field of ["id", "name", "version"]) {
    const val = manifest[field];
    if (typeof val !== "string" || !val.trim()) {
      add("error", `manifest-missing-${field}`, `Missing required field "${field}"`, `Omarchy requires a non-empty string "${field}" in manifest.json.`);
    }
  }

  if (typeof manifest.version === "string" && manifest.version.length > 64) {
    add("error", "manifest-version-length", "Version exceeds 64 characters", "Marketplace display limits manifest.version to 64 characters.");
  }

  if (typeof manifest.id === "string" && manifest.id.trim()) {
    const id = manifest.id.trim();
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) || id.includes("..")) {
      add("error", "manifest-id-format", `Invalid plugin ID "${id}"`, "Use a namespaced identifier such as io.github.yourname.plugin-name.");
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
    for (const [key, ep] of Object.entries(manifest.entryPoints)) {
      if (!isSafeRelativePath(ep)) {
        add("error", "manifest-entrypoint-path", `Unsafe entry point path for "${key}"`, "Entry points must be safe relative paths without leading slashes or '..'.");
      } else if (filePaths.size > 0 && !filePaths.has(ep.replace(/^\.\//, ""))) {
        add("error", "manifest-entrypoint-missing", `Entry point file not found: ${ep}`, `entryPoints.${key} points to "${ep}", which does not exist in the repository.`);
      }
    }
  }

  if (manifest.barWidget && typeof manifest.barWidget === "object" && Object.hasOwn(manifest.barWidget, "defaultSection")) {
    const section = manifest.barWidget.defaultSection;
    if (typeof section !== "string" || !validBarSections.has(section)) {
      add(
        "error",
        "manifest-bar-section",
        `Invalid barWidget.defaultSection "${section}"`,
        "Allowed sections in Omarchy 4.5+ are left, centerBegin, center, centerEnd, tray, and right.",
      );
    } else if (section === "center") {
      add(
        "warning",
        "bar-widget-center-section-note",
        'barWidget.defaultSection is "center"',
        'In Omarchy 4.5+, "center" places widgets in centerEnd beside the clock so the clock stays centered. Use centerEnd explicitly if that is what you intend.',
      );
    }
  }

  if (typeof manifest.author !== "string" || !manifest.author.trim()) {
    add("warning", "manifest-author", 'Missing "author" field', "Add manifest.author so the marketplace can display the plugin author.");
  }
  if (typeof manifest.description !== "string" || !manifest.description.trim()) {
    add("warning", "manifest-description", 'Missing "description" field', "Add a concise manifest.description for marketplace cards and search.");
  }

  return checks;
}

export function checkQmlCompatibility(qmlFiles = [], manifest = null) {
  const checks = [];
  const add = (severity, id, title, detail, file) => {
    checks.push({ severity, id, title, detail, file });
  };

  const kinds = Array.isArray(manifest?.kinds) ? manifest.kinds : [];
  const isBarWidget = kinds.includes("bar-widget");
  const isFullBar = kinds.includes("bar");
  const barWidgetEntry = typeof manifest?.entryPoints?.barWidget === "string"
    ? manifest.entryPoints.barWidget.replace(/^\.\//, "")
    : "";

  let barWidgetChecksVertical = false;

  for (const { path, content } of qmlFiles) {
    if (typeof content !== "string" || !content) continue;
    const stripped = stripQmlCommentsAndStrings(content);
    const importsCommons = /\bimport\s+qs\.Commons\b/.test(stripped);
    const definesOwnColorProp = /\bproperty\s+\w+\s+Color\b/.test(stripped);

    // 1. Qt 6.12 unqualified Color.* shadowing (#14553)
    if (!definesOwnColorProp) {
      const bareColorMatch = /(?<![.\w$])Color\.(?:background|foreground|accent|selection|muted|urgent|bar|popups|menu|osd|lock|border|surface|text|bg|fg|dark|light|bright|red|green|yellow|blue|magenta|cyan|white|black|alpha)\b/.exec(stripped)
        || (importsCommons ? /\btarget\s*:\s*Color\b/.exec(stripped) : null);
      if (bareColorMatch) {
        const line = lineNumberAt(stripped, bareColorMatch.index);
        add(
          "error",
          "qt612-unqualified-color",
          `Unqualified Color reference in ${path}:${line}`,
          'Qt 6.12 in Omarchy 4.5+ introduces its own QtQuick.Color type that shadows bare "Color". Add "import qs.Commons as Commons" and use "Commons.Color.*".',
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

    // 3. Restricted third-party shell/registry capabilities (1702cf0bee)
    const crossServiceMatch = /\b(?:serviceFor|firstPartyServiceFor)\s*\(\s*["'](omarchy\.[a-z0-9._-]+)["']\s*\)/i.exec(content);
    if (crossServiceMatch) {
      const targetId = crossServiceMatch[1];
      const blocked = restrictedAuthServices.has(targetId) || !isFullBar;
      if (blocked) {
        const line = lineNumberAt(content, crossServiceMatch.index);
        add(
          "error",
          "third-party-service-restricted",
          `Restricted service lookup "${targetId}" in ${path}:${line}`,
          "Omarchy 4.5+ restricts third-party plugins to their own service via PluginShellApi and blocks authentication services (omarchy.lock, omarchy.polkit, omarchy.fingerprint).",
          path,
        );
      }
    }

    const hostRegistryMatch = /\bpluginRegistry\.(?:firstPartyPlugins|services|loadPlugin|unloadPlugin)\b/.exec(stripped);
    if (hostRegistryMatch) {
      const line = lineNumberAt(stripped, hostRegistryMatch.index);
      add(
        "error",
        "third-party-registry-restricted",
        `Host pluginRegistry internal "${hostRegistryMatch[0]}" in ${path}:${line}`,
        "Omarchy 4.5+ injects a self-scoped PluginRegistryApi facade instead of the raw host PluginRegistry.",
        path,
      );
    }

    // 4. Spawning a second Quickshell instance
    const secondQsMatch = /(?:execDetached\s*\(\s*\[?|command\s*:\s*\[)\s*["'](?:quickshell|qs)["']/i.exec(content);
    if (secondQsMatch && !/\bqs\s+log\b/i.test(content.slice(secondQsMatch.index, secondQsMatch.index + 80))) {
      const line = lineNumberAt(content, secondQsMatch.index);
      add(
        "error",
        "second-quickshell-process",
        `Spawns a second Quickshell process in ${path}:${line}`,
        "Omarchy plugins share the single omarchy-shell Quickshell process and must not launch a separate Quickshell instance.",
        path,
      );
    }

    // 5. Vertical bar awareness check for bar widgets
    if (isBarWidget && (!barWidgetEntry || path === barWidgetEntry || /BarWidget/i.test(path))) {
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
      'Omarchy 4.5+ supports vertical bars. Consider checking "root.vertical" (and "root.barSize" / "root.fixedEdge") in your bar widget so it renders cleanly on left/right bars.',
      barWidgetEntry || qmlFiles[0].path,
    );
  }

  return checks;
}

export function checkRepositoryReadiness({
  treeEntries = [],
  manifest = null,
  manifestError = "",
  qmlFiles = [],
  textFiles = [],
  catalogIds = null,
} = {}) {
  const checks = [];
  const add = (severity, id, title, detail, file = "") => {
    checks.push({ severity, id, title, detail, file });
  };

  const filePaths = new Set();
  const symlinks = [];
  for (const entry of treeEntries) {
    if (!entry || !entry.path) continue;
    if (entry.mode === "120000") {
      symlinks.push(entry.path);
    } else if (entry.type === "blob" || !entry.type) {
      filePaths.add(entry.path);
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

  const hasRootManifest = filePaths.has("manifest.json");
  if (!hasRootManifest) {
    add("error", "repo-manifest-missing", "Missing root manifest.json", "Place manifest.json at the root of the public GitHub repository.", "manifest.json");
  } else if (manifestError) {
    add("error", "manifest-parse-error", "Invalid manifest.json JSON", manifestError, "manifest.json");
  } else if (manifest) {
    checks.push(...validatePluginManifest(manifest, filePaths));
  }

  const hasReadme = [...filePaths].some((path) => /^readme(?:\.[a-z0-9]+)?$/i.test(path));
  if (!hasReadme) {
    add("error", "repo-readme-missing", "Missing root README", "Add a root README.md with installation, usage, dependencies, and removal instructions.");
  }

  const hasLicense = [...filePaths].some((path) => /^(?:license|licence|copying)(?:\.[a-z0-9]+)?$/i.test(path));
  if (!hasLicense) {
    add("error", "repo-license-missing", "Missing root LICENSE file", "Add a root LICENSE file so users and the marketplace know the plugin terms.");
  }

  const hasPreview = [...filePaths].some((path) => /^preview\.(?:png|jpe?g|webp|avif)$/i.test(path));
  if (!hasPreview) {
    add("warning", "repo-preview-optional", "No root preview image found (optional)", "Adding preview.png (or .webp / .jpg / .avif) gives your plugin a screenshot card in the marketplace.");
  }

  if (manifest?.id && catalogIds && catalogIds.has(manifest.id)) {
    add(
      "warning",
      "catalog-id-exists",
      `Plugin ID "${manifest.id}" is already listed in the marketplace`,
      "If you are updating this listed plugin, use the Verify or Update form. If this is a new plugin, choose a unique ID.",
      "manifest.json",
    );
  }

  checks.push(...checkQmlCompatibility(qmlFiles, manifest));

  // Quick pre-check for blocking Automated Security Baseline patterns
  for (const { path, content } of textFiles) {
    if (typeof content !== "string" || !content) continue;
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

  const errors = checks.filter((item) => item.severity === "error");
  const warnings = checks.filter((item) => item.severity === "warning");
  const status = errors.length > 0
    ? "incompatible"
    : warnings.length > 0
      ? "compatible-with-notes"
      : "compatible";

  return {
    status,
    errors,
    warnings,
    checks,
    summary: {
      errorCount: errors.length,
      warningCount: warnings.length,
      qmlScanned: qmlFiles.length,
      hasPreview,
    },
  };
}

export function buildFixPrompt(repoUrl, report) {
  const issues = [...(report?.errors || []), ...(report?.warnings || [])]
    .filter((item) => item.id !== "repo-preview-optional" && item.id !== "catalog-id-exists");
  if (!issues.length) return "";
  const list = issues
    .map((item, index) => `${index + 1}. [${item.severity.toUpperCase()}] ${item.title}${item.file ? ` (${item.file})` : ""}: ${item.detail}`)
    .join("\n");
  return `Update my Omarchy shell plugin (${repoUrl}) so it is fully compatible with Omarchy 4.5+ (Qt 6.12) and passes Omarchy Plugin Marketplace validation.

Before editing, read $OMARCHY_PATH/docs/omarchy-shell.md and $OMARCHY_PATH/shell/Ui/PluginBarApi.qml so the code matches the installed shell contract.

Fix these issues found by the static compatibility check:
${list}

After fixing them, run and confirm zero errors from:
- omarchy plugin validate "$PLUGIN_DIR"
- qmllint -I "$OMARCHY_PATH/shell" "$PLUGIN_DIR"/*.qml
- omarchy-shell shell rescanPlugins && omarchy plugin list --json`;
}
