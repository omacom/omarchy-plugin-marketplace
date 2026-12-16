import {
  copyText,
  escapeHtml,
  loadCatalog,
  setupCopyButtons,
  setupSectionNavigation,
  setupThemeToggle,
  showToast,
} from "./shared.js?v=20261216-03";
import {
  buildFixPrompt,
  checkRepositoryReadiness,
  isExcludedCompatQmlPath,
  normalizeManifestPath,
  parseGitHubRepoInput,
} from "./compat-check.js?v=20261216-03";

setupThemeToggle();
setupCopyButtons();

setupSectionNavigation({
  sectionSelector: "#overview, .docs-section",
  linkSelector: ".right-aside .aside-link[href^='#'], .mobile-bottom a[href^='#']",
  markerRatio: 0.25,
  markerMax: 160,
  activateLastAtPageEnd: true,
});

const maxQmlFiles = 20;
const maxNestedManifestFiles = 40;
const maxScriptFiles = 4;
const maxFetchedBytes = 256 * 1024;
let cachedCatalogIds = null;

async function getCatalogIds() {
  if (cachedCatalogIds) return cachedCatalogIds;
  try {
    const catalog = await loadCatalog();
    const plugins = Array.isArray(catalog?.plugins) ? catalog.plugins : [];
    cachedCatalogIds = new Set(plugins.map((plugin) => plugin.id).filter(Boolean));
  } catch {
    cachedCatalogIds = new Set();
  }
  return cachedCatalogIds;
}

function rawFileUrl(owner, repo, ref, filePath) {
  const encodedPath = filePath.split("/").map((segment) => encodeURIComponent(segment)).join("/");
  return `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(ref)}/${encodedPath}`;
}

async function fetchRawText(owner, repo, ref, filePath) {
  const response = await fetch(rawFileUrl(owner, repo, ref, filePath));
  if (!response.ok) return null;
  const text = await response.text();
  return text.length <= maxFetchedBytes ? text : text.slice(0, maxFetchedBytes);
}

function selectFilesToScan(treeEntries, manifest, manifestPath = "manifest.json") {
  const targetManifestPath = normalizeManifestPath(manifestPath);
  const dirPrefix = targetManifestPath.includes("/")
    ? targetManifestPath.slice(0, targetManifestPath.lastIndexOf("/") + 1)
    : "";
  const allBlobs = treeEntries.filter((entry) => entry && entry.type === "blob" && entry.path);
  const inPluginScope = (path) => !dirPrefix || path.startsWith(dirPrefix);
  const relativeEntryPointPaths = new Set(
    Object.values(manifest?.entryPoints || {})
      .filter((value) => typeof value === "string")
      .map((value) => value.replace(/^\.\//, "")),
  );
  const entryPointPaths = new Set([...relativeEntryPointPaths].map((value) => `${dirPrefix}${value}`));
  const isCandidateQml = (path) => {
    if (!inPluginScope(path) || !/\.qml$/i.test(path)) return false;
    const relativePath = dirPrefix ? path.slice(dirPrefix.length) : path;
    return !isExcludedCompatQmlPath(relativePath, relativeEntryPointPaths);
  };
  const isCandidateScript = (path) => inPluginScope(path) && /(?:^|\/)(?:install|setup|uninstall|build)[^/]*\.sh$|\.sh$/i.test(path) && !/(?:^|\/)(?:test|tests|fixtures)\//i.test(path);
  const isRootReadme = (path) => /^readme(?:\.[a-z0-9]+)?$/i.test(path);

  const oversizedFiles = allBlobs
    .filter((entry) => entry.size > maxFetchedBytes && (isCandidateQml(entry.path) || isCandidateScript(entry.path) || isRootReadme(entry.path)))
    .map((entry) => entry.path);

  const blobs = allBlobs.filter((entry) => !entry.size || entry.size <= maxFetchedBytes);

  const allQmlCandidates = blobs
    .filter((entry) => isCandidateQml(entry.path))
    .sort((a, b) => Number(entryPointPaths.has(b.path)) - Number(entryPointPaths.has(a.path)) || a.path.localeCompare(b.path))
    .map((entry) => entry.path);
  const qmlCandidates = allQmlCandidates.slice(0, maxQmlFiles);
  const omittedQmlCount = Math.max(0, allQmlCandidates.length - qmlCandidates.length);

  const textCandidates = [];
  const rootReadme = blobs.find((entry) => isRootReadme(entry.path));
  if (rootReadme) textCandidates.push(rootReadme.path);
  const allScripts = blobs
    .filter((entry) => isCandidateScript(entry.path))
    .map((entry) => entry.path);
  const scripts = allScripts.slice(0, maxScriptFiles);
  const omittedScriptCount = Math.max(0, allScripts.length - scripts.length);
  for (const script of scripts) {
    if (!textCandidates.includes(script)) textCandidates.push(script);
  }

  const isCandidateNestedManifest = (path) => {
    if (!inPluginScope(path) || path === targetManifestPath || !/\/manifest\.json$/i.test(path)) return false;
    const relativePath = dirPrefix ? path.slice(dirPrefix.length) : path;
    return !isExcludedCompatQmlPath(relativePath);
  };
  const nestedManifestPaths = blobs
    .filter((entry) => isCandidateNestedManifest(entry.path))
    .map((entry) => entry.path)
    .sort()
    .slice(0, maxNestedManifestFiles);

  return {
    qmlPaths: qmlCandidates,
    nestedManifestPaths,
    textPaths: textCandidates,
    omittedQmlCount,
    omittedScriptCount,
    oversizedFiles,
  };
}

function renderCheckResult(container, { repo, branch, manifest, report, fixPrompt }) {
  const badgeMap = {
    compatible: { tone: "is-pass", label: "Static checks passed" },
    "compatible-with-notes": { tone: "is-warn", label: "Passed with notes" },
    incomplete: { tone: "is-warn", label: "Incomplete static check" },
    incompatible: { tone: "is-fail", label: "Needs fixes for Omarchy 4.5 / 4.6+" },
  };
  const badge = badgeMap[report.status] || badgeMap.incompatible;
  const metaBits = [
    `${repo.slug}@${branch}`,
    manifest?.id ? `ID: ${manifest.id}` : "",
    `${report.summary.qmlScanned} QML file${report.summary.qmlScanned === 1 ? "" : "s"} scanned`,
    report.summary.unreadCount ? `${report.summary.unreadCount} unread` : "",
  ].filter(Boolean);

  const itemsHtml = report.checks.length
    ? `<ul class="plugin-check-list">${report.checks.map((item) => `
      <li class="plugin-check-item is-${escapeHtml(item.severity)}">
        <span class="plugin-check-mark" aria-hidden="true">${item.severity === "error" ? "✕" : "!"}</span>
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.detail)}</p>
        </div>
      </li>`).join("")}</ul>`
    : `<p class="plugin-check-clean">No manifest, repository, or Omarchy 4.5 / 4.6+ static compatibility issues detected.</p>`;

  const fixActionHtml = fixPrompt
    ? `<div class="plugin-check-actions">
        <button id="plugin-check-copy-fix" class="button publish-primary" type="button">Copy fix prompt for AI agent</button>
      </div>`
    : "";

  container.innerHTML = `
    <div class="plugin-check-head">
      <span class="plugin-check-badge ${badge.tone}">${escapeHtml(badge.label)}</span>
      <span class="plugin-check-meta">${escapeHtml(metaBits.join(" · "))}</span>
    </div>
    ${itemsHtml}
    ${fixActionHtml}
    <p class="plugin-check-note">Static check only — not a runtime test or security audit. Run <code class="inline-code" translate="no">omarchy plugin validate</code> and <code class="inline-code" translate="no">qmllint -I "$OMARCHY_PATH/shell"</code> locally on Omarchy 4.5 / 4.6+.</p>
  `;
  container.hidden = false;

  const copyFixButton = container.querySelector("#plugin-check-copy-fix");
  if (copyFixButton && fixPrompt) {
    copyFixButton.addEventListener("click", async () => {
      const ok = await copyText(fixPrompt);
      showToast(ok ? "Fix prompt copied" : "Copy failed. Select and copy manually.");
    });
  }
}

function setupPluginChecker() {
  const form = document.querySelector("#plugin-check-form");
  const input = document.querySelector("#plugin-check-url");
  const submit = document.querySelector("#plugin-check-submit");
  const status = document.querySelector("#plugin-check-status");
  const result = document.querySelector("#plugin-check-result");
  if (!form || !input || !submit || !status || !result) return;

  const setBusy = (busy) => {
    submit.disabled = busy;
    submit.textContent = busy ? "Checking…" : "Check plugin";
    result.setAttribute("aria-busy", String(busy));
  };

  const renderError = (message) => {
    result.hidden = false;
    result.innerHTML = `<div class="plugin-check-head"><span class="plugin-check-badge is-fail">Check failed</span></div><p class="plugin-check-error">${escapeHtml(message)}</p>`;
    status.textContent = message;
  };

  const runCheck = async (parsed, manifestPath = "manifest.json") => {
    const targetManifestPath = normalizeManifestPath(manifestPath);
    setBusy(true);
    status.textContent = `Checking ${parsed.slug}…`;
    result.hidden = false;
    result.innerHTML = `<p class="plugin-check-loading">Inspecting repository tree, ${escapeHtml(targetManifestPath)}, and QML files for ${escapeHtml(parsed.slug)}…</p>`;

    try {
      const repoResponse = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
        { headers: { Accept: "application/vnd.github+json" } },
      );
      if (repoResponse.status === 404) {
        renderError(`Repository ${parsed.slug} was not found or is private.`);
        return;
      }
      if (repoResponse.status === 403 || repoResponse.status === 429) {
        renderError("GitHub API rate limit reached for this browser IP. Try again later or run omarchy plugin validate locally.");
        return;
      }
      if (!repoResponse.ok) {
        renderError(`Could not read repository metadata from GitHub (HTTP ${repoResponse.status}).`);
        return;
      }

      const repoData = await repoResponse.json();
      const branch = repoData.default_branch || "main";
      const treeResponse = await fetch(
        `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        { headers: { Accept: "application/vnd.github+json" } },
      );
      if (treeResponse.status === 403 || treeResponse.status === 429) {
        renderError("GitHub API rate limit reached while reading the repository tree. Try again later.");
        return;
      }
      if (!treeResponse.ok) {
        renderError(`Could not read repository file tree on branch "${branch}" (HTTP ${treeResponse.status}).`);
        return;
      }

      const treeData = await treeResponse.json();
      const treeEntries = Array.isArray(treeData.tree) ? treeData.tree : [];
      const hasTargetManifest = treeEntries.some((entry) => entry?.path === targetManifestPath && entry?.type === "blob");

      let manifest = null;
      let manifestError = "";
      if (hasTargetManifest) {
        const rawManifest = await fetchRawText(parsed.owner, parsed.repo, branch, targetManifestPath);
        if (rawManifest === null) {
          manifestError = `Could not fetch raw ${targetManifestPath} from GitHub.`;
        } else {
          try {
            manifest = JSON.parse(rawManifest);
          } catch (parseError) {
            manifestError = `${targetManifestPath} is not valid JSON (${parseError.message}).`;
          }
        }
      }

      const {
        qmlPaths,
        nestedManifestPaths,
        textPaths,
        omittedQmlCount,
        omittedScriptCount,
        oversizedFiles,
      } = selectFilesToScan(treeEntries, manifest, targetManifestPath);
      const [qmlDownloads, textDownloads, catalogIds] = await Promise.all([
        Promise.all(qmlPaths.map(async (path) => ({ path, content: await fetchRawText(parsed.owner, parsed.repo, branch, path) }))),
        Promise.all(textPaths.map(async (path) => ({ path, content: await fetchRawText(parsed.owner, parsed.repo, branch, path) }))),
        getCatalogIds(),
      ]);
      const unreadFiles = [
        ...qmlDownloads.filter((file) => file.content === null).map((file) => file.path),
        ...textDownloads.filter((file) => file.content === null).map((file) => file.path),
      ];
      const qmlContents = qmlDownloads.filter((file) => file.content !== null);
      const textContents = textDownloads.filter((file) => file.content !== null);

      let nestedManifests = [];
      if (
        nestedManifestPaths.length > 0
        && qmlContents.some((file) => /\b(?:serviceFor|firstPartyServiceFor)\b/i.test(file.content))
      ) {
        const manifestDownloads = await Promise.all(
          nestedManifestPaths.map(async (path) => {
            const raw = await fetchRawText(parsed.owner, parsed.repo, branch, path);
            if (!raw) return null;
            try {
              const parsedNested = JSON.parse(raw);
              if (!parsedNested || typeof parsedNested !== "object" || Array.isArray(parsedNested)) return null;
              return { path, manifest: parsedNested };
            } catch {
              return null;
            }
          }),
        );
        nestedManifests = manifestDownloads.filter(Boolean);
      }

      const report = checkRepositoryReadiness({
        treeEntries,
        manifest,
        manifestPath: targetManifestPath,
        manifestError,
        nestedManifests,
        qmlFiles: qmlContents,
        textFiles: textContents,
        catalogIds,
        scanMeta: {
          unreadFiles,
          omittedQmlCount,
          omittedScriptCount,
          oversizedFiles,
          treeTruncated: Boolean(treeData.truncated),
        },
      });
      const fixPrompt = buildFixPrompt(parsed.url, report);

      renderCheckResult(result, { repo: parsed, branch, manifest, report, fixPrompt });
      status.textContent = report.status === "incompatible"
        ? `Check finished for ${parsed.slug}: ${report.summary.errorCount} error(s) found.`
        : report.status === "incomplete"
          ? `Check finished for ${parsed.slug}: incomplete scan (${report.summary.warningCount} note(s)).`
          : `Check finished for ${parsed.slug}: static checks passed with ${report.summary.warningCount} note(s).`;
    } catch (error) {
      console.error(error);
      renderError("Could not reach GitHub from your browser. Check your connection or validate locally.");
    } finally {
      setBusy(false);
    }
  };

  const urlParams = new URLSearchParams(location.search);
  const requestedRepo = urlParams.get("repo");
  const parsedRequested = requestedRepo ? parseGitHubRepoInput(requestedRepo) : null;
  const requestedManifestPath = parsedRequested
    ? normalizeManifestPath(urlParams.get("manifest"))
    : "manifest.json";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const parsed = parseGitHubRepoInput(input.value);
    if (!parsed) {
      renderError("Enter a public GitHub repository URL such as https://github.com/username/my-plugin.");
      input.focus();
      return;
    }
    const scopedManifest = parsedRequested && parsed.slug.toLowerCase() === parsedRequested.slug.toLowerCase()
      ? requestedManifestPath
      : "manifest.json";
    await runCheck(parsed, scopedManifest);
  });

  if (parsedRequested) {
    input.value = parsedRequested.url;
    const section = document.querySelector("#check-plugin");
    if (section && (!location.hash || location.hash === "#check-plugin")) {
      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      section.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    }
    runCheck(parsedRequested, requestedManifestPath);
  }
}

setupPluginChecker();
