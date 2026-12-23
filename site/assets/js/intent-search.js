const stopWords = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
  "for", "on", "in", "of", "to", "and", "or", "not", "no", "nor",
  "what", "which", "who", "whom", "where", "when", "why", "how",
  "i", "im", "i'm", "my", "me", "we", "our", "you", "your", "they", "them", "their",
  "it", "its", "it's", "this", "that", "these", "those",
  "can", "could", "would", "should", "may", "might", "will", "shall", "must",
  "do", "does", "did", "doing", "done", "have", "has", "had", "having",
  "any", "anyone", "anybody", "someone", "somebody", "some", "all", "most", "more", "less",
  "hello", "hi", "hey", "question", "questions", "ask", "asking", "wondering",
  "after", "before", "seen", "see", "saw", "impact", "manually", "manual", "ive", "turn", "turning",
  "know", "knows", "knowing", "good", "great", "nice", "best", "cool", "awesome", "proper", "properly",
  "plugin", "plugins", "extension", "extensions", "omarchy",
  "something", "anything", "thing", "things", "stuff", "way", "ways", "one", "ones",
  "laptop", "computer", "pc", "machine", "device", "normal", "individual", "change", "configure",
  "like", "with", "without", "into", "from", "about", "around", "under", "over", "between",
  "want", "wants", "wanted", "need", "needs", "looking", "ooking", "look", "find", "get", "gets", "getting", "use", "using",
  "allow", "allows", "allowed", "allowing", "let", "lets", "letting", "enable", "enables", "enabled", "enabling",
  "go", "goes", "going", "put", "puts", "putting", "give", "gives", "giving", "exist", "exists", "possible", "able",
  "directly", "easily", "simply", "theres", "there's",
  "make", "makes", "add", "adds", "little", "bit", "space", "if", "but", "really", "only",
  "just", "very", "also", "too", "here", "there", "out", "up", "down", "so", "than", "then",
  "annoying", "please", "thanks", "thank", "help", "maybe", "kind", "sort", "actually",
]);

const synonymGroups = {
  minimize: ["minimize", "minimiz", "dock", "taskbar", "scratchpad", "tray", "restor", "hid", "window"],
  minimiz: ["minimize", "minimiz", "dock", "taskbar", "scratchpad", "tray", "restor", "hid", "window"],
  minimise: ["minimize", "minimiz", "dock", "taskbar", "scratchpad", "tray", "restor", "hid", "window"],
  minimis: ["minimize", "minimiz", "dock", "taskbar", "scratchpad", "tray", "restor", "hid", "window"],
  dock: ["dock", "taskbar", "minimize", "minimiz", "launcher", "panel", "tray"],
  taskbar: ["taskbar", "dock", "minimize", "minimiz", "window", "switcher"],
  page: ["window", "app", "tab", "workspace", "workspac"],
  pag: ["window", "app", "tab", "workspace", "workspac"],
  window: ["window", "hyprland", "tile", "float", "switcher", "dock", "minimize", "minimiz", "layout"],
  float: ["float", "floater", "unfloat"],
  click: ["click", "toggle", "button", "switch", "instant"],
  toggle: ["toggle", "switch", "click", "button", "mode"],
  switch: ["switch", "toggle", "click", "switcher", "mode"],
  workspace: ["workspace", "workspac", "tiling", "window", "hyprland", "layout"],
  workspac: ["workspace", "workspac", "tiling", "window", "hyprland", "layout"],
  icon: ["icon", "pack", "theme", "appearance", "cursor", "font"],
  pack: ["pack", "icon", "theme", "set"],
  futuristic: ["futuristic", "cyberpunk", "neon", "matrix", "hud", "sci", "theme", "visual", "glow"],
  cyberpunk: ["cyberpunk", "neon", "futuristic", "matrix", "hud", "theme"],
  hacker: ["hacker", "matrix", "terminal", "cyberpunk", "neon", "hud", "theme", "retro"],
  github: ["github", "git", "repo", "pr", "pull", "workflow", "action", "branch", "ci"],
  git: ["git", "github", "repo", "branch", "commit", "worktre", "diff"],
  repo: ["repo", "repositor", "git", "github"],
  branch: ["branch", "git", "worktre", "github"],
  branc: ["branch", "git", "worktre", "github"],
  action: ["action", "ci", "workflow", "build", "pipelin", "github"],
  pr: ["pr", "pull", "review", "github", "git"],
  agent: ["agent", "ai", "claud", "codex", "copilot", "opencod", "llm", "session", "mcp"],
  ai: ["ai", "agent", "llm", "claud", "codex", "ollama", "chat", "gpt", "gemini"],
  work: ["workspac", "session", "status", "monitor", "dashboard", "tracker", "project"],
  overview: ["overview", "dashboard", "monitor", "status", "summary", "panel"],
  visual: ["visual", "dashboard", "graph", "chart", "hud", "overlay", "visualizer"],
  music: ["music", "media", "spotify", "audio", "player", "mpris", "song", "track", "mpd"],
  spotify: ["spotify", "music", "media", "mpris", "player"],
  audio: ["audio", "volume", "sound", "pipewir", "mixer", "media", "bluetooth", "mic"],
  volume: ["volume", "audio", "sound", "mixer", "pipewir"],
  weather: ["weather", "forecast", "temperatur", "clock", "climate"],
  battery: ["battery", "power", "charg", "upower", "energy", "laptop"],
  clipboard: ["clipboard", "cliphist", "paste", "copy", "history"],
  screenshot: ["screenshot", "screen", "capture", "record", "snip", "grim", "slurp"],
  launcher: ["launcher", "menu", "search", "runner", "switcher", "app"],
  wallpaper: ["wallpaper", "background", "theme", "swww", "hyprpaper", "visual"],
  theme: ["theme", "color", "appearance", "palette", "style", "wallpaper"],
  glass: ["glass", "glassy", "frosted", "blur", "transparent", "translucent", "opacity", "liquid"],
  glassy: ["glass", "glassy", "frosted", "blur", "transparent", "translucent", "opacity", "liquid"],
  frosted: ["frosted", "glass", "glassy", "blur", "transparent", "translucent", "opacity"],
  blur: ["blur", "glass", "glassy", "frosted", "transparent", "opacity", "rounding"],
  transparent: ["transparent", "translucent", "glass", "glassy", "frosted", "blur", "opacity"],
  opacity: ["opacity", "transparent", "translucent", "glass", "blur"],
  mouse: ["mouse", "mice", "pointer", "cursor", "dpi", "peripheral"],
  mice: ["mouse", "mice", "pointer", "dpi", "peripheral"],
  lockscreen: ["lockscreen", "lock", "screen", "sddm", "greeter", "login", "hyprlock"],
  lock: ["lock", "lockscreen", "sddm", "greeter", "login", "hyprlock"],
  boot: ["boot", "login", "sddm", "greeter", "startup", "power"],
  login: ["login", "sddm", "greeter", "lock", "lockscreen", "boot"],
  greeter: ["greeter", "sddm", "login", "lock", "lockscreen"],
  sddm: ["sddm", "greeter", "login", "lock", "lockscreen"],
  pomodoro: ["pomodoro", "timer", "focus", "countdown", "stopwatch", "clock"],
  timer: ["timer", "pomodoro", "countdown", "alarm", "clock", "stopwatch"],
  vpn: ["vpn", "wireguard", "tailscal", "mullvad", "network", "proxy"],
  bluetooth: ["bluetooth", "bluez", "headphone", "device", "wireless", "audio"],
  wifi: ["wifi", "network", "internet", "nmcli", "iwd", "ssid"],
  calendar: ["calendar", "event", "schedule", "agenda", "date", "clock", "todo"],
  todo: ["todo", "task", "note", "checklist", "reminder", "kanban"],
  note: ["note", "markdown", "scratchpad", "todo", "obsidian", "memo"],
  docker: ["docker", "container", "podman", "compose", "dev"],
  cpu: ["cpu", "ram", "memory", "gpu", "temp", "monitor", "system", "stat", "usage"],
  gpu: ["gpu", "nvidia", "amd", "vram", "monitor", "temp", "system"],
  notification: ["notification", "alert", "toast", "dnd", "inbox"],
};

function tokenizeText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function stemToken(token) {
  if (token.length <= 3) return token;
  if (token.endsWith("ies") && token.length > 4) return `${token.slice(0, -3)}y`;
  if (token.endsWith("ing") && token.length > 5) return token.slice(0, -3);
  if (token.endsWith("ed") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("es") && token.length > 4) return token.slice(0, -2);
  if (token.endsWith("s") && !token.endsWith("ss") && !token.endsWith("us") && token.length > 3) return token.slice(0, -1);
  return token;
}

const prettySynonymLabel = {
  minimiz: "minimize",
  restor: "restore",
  hid: "hide",
  workspac: "workspace",
  repositor: "repository",
  worktre: "worktree",
  pipelin: "pipeline",
  claud: "claude",
  opencod: "opencode",
  pipewir: "pipewire",
  temperatur: "temperature",
  charg: "charging",
  tailscal: "tailscale",
  til: "tiling",
};

function addConceptBigrams(target, rawTokens, bridgeStopWords = false) {
  const stemmed = rawTokens.map(stemToken);
  for (let i = 0; i < stemmed.length - 1; i += 1) {
    target.add(`${stemmed[i]} ${stemmed[i + 1]}`);
  }
  if (!bridgeStopWords) return;
  const filtered = rawTokens
    .filter((token) => token.length >= 2 && !stopWords.has(token))
    .map(stemToken)
    .filter((root) => !stopWords.has(root));
  for (let i = 0; i < filtered.length - 1; i += 1) {
    target.add(`${filtered[i]} ${filtered[i + 1]}`);
  }
}

function conceptPhrase(rawTokens) {
  return rawTokens
    .filter((token) => token.length >= 2 && !stopWords.has(token))
    .map(stemToken)
    .filter((root) => !stopWords.has(root))
    .join(" ");
}

export function buildIntentIndex(plugins) {
  const df = new Map();
  const docs = plugins.map((plugin) => {
    const rawNameTokens = tokenizeText(plugin.name);
    const nameList = rawNameTokens.map(stemToken);
    const normalizedName = rawNameTokens.join(" ");
    const normalizedId = tokenizeText(plugin.id).join(" ");
    const normalizedLocalId = tokenizeText(String(plugin.id || "").split(".").at(-1)).join(" ");
    const nameConceptPhrase = conceptPhrase(rawNameTokens);
    const rawAliasLists = (plugin.aliases || [])
      .map((alias) => tokenizeText(alias))
      .filter((tokens) => tokens.length > 0);
    const aliasLists = rawAliasLists.map((tokens) => tokens.map(stemToken));
    const rawDescTokens = tokenizeText(plugin.description);
    const descList = rawDescTokens.map(stemToken);
    const nameTokens = new Set(nameList);
    const aliasTokens = new Set(aliasLists.flat());
    const descTokens = new Set(descList);
    const tagTokens = new Set((plugin.tags || []).flatMap(tokenizeText).map(stemToken));
    const kindTokens = new Set(tokenizeText(`${plugin.kind || ""} ${plugin.category || ""}`).map(stemToken));
    const bigrams = new Set();
    addConceptBigrams(bigrams, rawNameTokens, true);
    for (const rawAlias of rawAliasLists) addConceptBigrams(bigrams, rawAlias, true);
    addConceptBigrams(bigrams, rawDescTokens, false);
    const all = new Set([...nameTokens, ...aliasTokens, ...descTokens, ...tagTokens, ...kindTokens]);
    for (const term of all) df.set(term, (df.get(term) || 0) + 1);
    return {
      plugin,
      nameTokens,
      aliasTokens,
      descTokens,
      tagTokens,
      kindTokens,
      bigrams,
      normalizedName,
      normalizedId,
      normalizedLocalId,
      nameConceptPhrase,
    };
  });
  return { docs, df, total: docs.length };
}

export function parseIntentQuery(query, index) {
  const rawTokens = tokenizeText(query).filter((token) => token.length >= 2 && !stopWords.has(token));
  const seenRoots = new Set();
  const groups = [];
  const N = Math.max(1, index?.total || 1);
  const idf = (term) => Math.log(1 + N / (1 + (index?.df?.get(term) || 0)));

  for (const raw of rawTokens) {
    const root = stemToken(raw);
    if (seenRoots.has(root) || stopWords.has(root)) continue;
    seenRoots.add(root);
    const expanded = (synonymGroups[root] || []).map(stemToken);
    const terms = [...new Set([root, ...expanded])];
    const rootDf = index?.df?.get(root) || 0;
    // If the exact word is rare/typo, fall back to its best synonym's IDF
    const bestWeight = rootDf > 0
      ? idf(root)
      : Math.max(...terms.map((t) => ((index?.df?.get(t) || 0) > 0 ? idf(t) : 2.5)));
    groups.push({ raw, root, terms, weight: bestWeight });
  }
  return groups;
}

export function rankPluginsByIntent(query, index, {
  compatOnly = false,
  filter = null,
  limit = 40,
} = {}) {
  const groups = parseIntentQuery(query, index);
  if (!groups.length || !index?.docs?.length) return [];

  const N = Math.max(1, index.total);
  const idf = (term) => Math.log(1 + N / (1 + (index.df.get(term) || 0)));
  const totalWeight = groups.reduce((sum, group) => sum + group.weight, 0) || 1;
  const queryBigrams = [];
  for (let i = 0; i < groups.length - 1; i += 1) {
    queryBigrams.push([groups[i].root, groups[i + 1].root]);
  }
  const hasFloating = groups.some((g) => g.root === "float");
  const hasWorkspace = groups.some((g) => g.root === "workspac" || g.root === "workspace");
  if (hasFloating && hasWorkspace) {
    queryBigrams.push(["float", "workspac"], ["float", "workspace"]);
  }
  const wantsAppearance = /\b(look|theme|themes|icon|icons|futuristic|cyberpunk|aesthetic|wallpaper|neon|matrix|style|visual)\b/i.test(query);
  const normalizedQuery = tokenizeText(query).join(" ");
  const queryConceptPhrase = groups.map((group) => group.root).join(" ");
  const results = [];

  for (const doc of index.docs) {
    const {
      plugin,
      nameTokens,
      aliasTokens,
      descTokens,
      tagTokens,
      kindTokens,
      bigrams,
      normalizedName,
      normalizedId,
      normalizedLocalId,
      nameConceptPhrase,
    } = doc;
    if (compatOnly && plugin.omarchyCompat?.status !== "ready") continue;
    if (filter && !filter(plugin)) continue;

    let score = 0;
    let coveredWeight = 0;
    const matchedLabels = [];
    let exactHits = 0;

    for (const group of groups) {
      let best = 0;
      let hitLabel = "";
      let isHitExact = false;

      for (const term of group.terms) {
        const isExact = term === group.root;
        const mult = isExact ? 1.0 : 0.48;
        const w = isExact ? group.weight : Math.min(group.weight, idf(term));
        const displayHit = isExact ? group.raw : (prettySynonymLabel[term] || term);
        if (nameTokens.has(term)) {
          const v = 4.2 * mult * w;
          if (v > best) { best = v; hitLabel = displayHit; isHitExact = isExact; }
        }
        if (aliasTokens?.has(term)) {
          const v = 3.0 * mult * w;
          if (v > best) { best = v; hitLabel = displayHit; isHitExact = isExact; }
        }
        if (tagTokens.has(term)) {
          const v = 2.9 * mult * w;
          if (v > best) { best = v; hitLabel = displayHit; isHitExact = isExact; }
        }
        if (kindTokens.has(term)) {
          const v = 1.9 * mult * w;
          if (v > best) { best = v; hitLabel = displayHit; isHitExact = isExact; }
        }
        if (descTokens.has(term)) {
          const v = 2.1 * mult * w;
          if (v > best) { best = v; hitLabel = displayHit; isHitExact = isExact; }
        }
      }

      if (best > 0) {
        score += best;
        coveredWeight += isHitExact ? group.weight : group.weight * 0.85;
        if (isHitExact) exactHits += 1;
        if (hitLabel && !matchedLabels.includes(hitLabel)) matchedLabels.push(hitLabel);
      }
    }

    if (!matchedLabels.length) continue;
    const coverage = coveredWeight / totalWeight;
    // Require meaningful overlap for multi-concept questions
    if (groups.length >= 3 && matchedLabels.length < 2 && exactHits === 0) continue;

    // Strong boost when consecutive query concepts appear right next to each other (e.g. "icon pack", "floating workspace")
    for (const [left, right] of queryBigrams) {
      if (bigrams?.has(`${left} ${right}`) || bigrams?.has(`${right} ${left}`)) score += 14;
    }
    if (wantsAppearance && (plugin.category === "Appearance" || plugin.category === "Desktop")) {
      score *= 1.35;
    }

    score *= 0.5 + coverage * 1.5;
    if (plugin.omarchyCompat?.status === "ready") score *= 1.12;
    if (plugin.previewImage || plugin.previewThumbnail) score *= 1.06;
    score += Math.min(2.5, Math.log10(1 + (plugin.stars || 0)));

    const exactNameMatch = Boolean(
      (normalizedQuery && (
        normalizedName === normalizedQuery
        || normalizedId === normalizedQuery
        || normalizedLocalId === normalizedQuery
      ))
      || (queryConceptPhrase && nameConceptPhrase && nameConceptPhrase === queryConceptPhrase)
    );

    results.push({
      plugin,
      score,
      matched: matchedLabels.slice(0, 5),
      coverage,
      exactNameMatch,
    });
  }

  results.sort((a, b) => (
    Number(b.exactNameMatch) - Number(a.exactNameMatch)
    || b.score - a.score
    || (b.plugin.stars || 0) - (a.plugin.stars || 0)
    || String(a.plugin.name || "").localeCompare(String(b.plugin.name || ""))
  ));
  return results.slice(0, limit);
}

export function isNaturalLanguageQuery(query) {
  const words = tokenizeText(query);
  if (words.length >= 3) return true;
  if (words.length >= 2 && /[?]/u.test(query)) return true;
  return false;
}
