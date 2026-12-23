import fs from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertCompleteGitHistory,
  assertGrowthContinuity,
  readCommittedExplorerData,
} from "./explorer-growth-history.mjs";
import { matchesKidsAndEducationTaxonomy } from "../site/assets/js/taxonomy.js";

const catalogUrl = process.env.MARKETPLACE_EXPLORER_CATALOG_PATH
  ? resolve(process.env.MARKETPLACE_EXPLORER_CATALOG_PATH)
  : new URL("../site/catalog.json", import.meta.url);
const outputUrl = process.env.MARKETPLACE_EXPLORER_OUTPUT_PATH
  ? resolve(process.env.MARKETPLACE_EXPLORER_OUTPUT_PATH)
  : new URL("../site/explorer-data.json", import.meta.url);
const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const catalog = JSON.parse(fs.readFileSync(catalogUrl, "utf8"));
const plugins = catalog.plugins.filter((plugin) => plugin.sourceType === "community");

assertCompleteGitHistory(projectRoot);

const clusterDefinitions = [
  ["ai", "AI & Automation", "#a78bfa", [" ai ", "llm", "gpt", "claude", "ollama", "agent", "assistant", "openai", "automation"]],
  ["games", "Games", "#f4bd62", ["game", "chess", "snake", "minesweeper", "solitaire", "quake", "doom", "arcade", "steam", "gaming"]],
  ["kids", "Kids & Education", "#ff9fcf", []],
  ["network", "Network & VPN", "#68d6e8", ["vpn", "wireguard", "network", "wifi", "tailscale", "openvpn", "proxy", "firewall", "ssh", "connectivity"]],
  ["media", "Media & Audio", "#e896ba", ["music", "audio", "media", "spotify", "youtube", "radio", "podcast", "volume", "mpris", "album", "sound"]],
  ["productivity", "Productivity", "#b7ef51", ["todo", "task", "calendar", "agenda", "timer", "pomodoro", "notes", "mail", "gmail", "clipboard", "productivity", "reminder"]],
  ["system", "System & Monitoring", "#74a7f7", ["system", "cpu", "gpu", "memory", "battery", "temperature", "process", "disk", "monitoring", "performance", "resource"]],
  ["hardware", "Hardware & Devices", "#f18c75", ["hardware", "display", "printer", "bluetooth", "airpods", "tesla", "camera", "webcam", "keyboard", "mouse", "device", "screen"]],
  ["files", "Files & Storage", "#69d4a7", ["file", "download", "backup", "storage", "drive", "snapshot", "archive", "folder", "sync"]],
  ["communication", "Communication", "#ff8f70", ["chat", "discord", "whatsapp", "telegram", "slack", "matrix", "notification", "message", "inbox"]],
  ["appearance", "Appearance & Themes", "#caa7ff", ["theme", "wallpaper", "colour", "color", "style", "visual", "animation", "blur", "scanline", "appearance"]],
  ["developer", "Developer Tools", "#80c7ff", ["github", " git ", "coder", "terminal", "docker", "kubernetes", "developer", " api ", "code", "repository"]],
  ["home", "Home & IoT", "#77d9b3", ["home assistant", "smart home", "weather", "radar", "energy", "iot", "unifi", "house", "climate"]],
  ["security", "Security & Privacy", "#ff6b5f", ["security", "password", "passkey", "vault", "secret", "privacy", "lock screen", "authentication", "credential"]],
  ["navigation", "Shell & Navigation", "#d7d7dc", ["launcher", "workspace", "workspaces", "dock", "navbar", "menu", "window switcher", "app switcher"]],
  ["other", "Other", "#8c8c93", []],
].map(([id, label, color, keywords]) => ({ id, label, color, keywords }));

const stopWords = new Set(`a an and are as at be been by can for from has have in into is it its of on or that the their this to with your you plugin plugins omarchy community bar widget widgets shows show lets using use`.split(" "));

function normalizedText(plugin) {
  return ` ${[plugin.name, plugin.id, ...(plugin.aliases || []), plugin.category, plugin.description, ...(plugin.tags || [])].filter(Boolean).join(" ").toLowerCase()} `;
}

function tokens(plugin) {
  return normalizedText(plugin)
    .replaceAll(/[^a-z0-9+#.-]+/g, " ")
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((word) => word.length > 2 && !stopWords.has(word));
}

function assignCluster(plugin) {
  const sourceTags = plugin.tags || [];
  if (matchesKidsAndEducationTaxonomy(plugin)) return "kids";
  const normalizedTags = sourceTags.map((tag) => String(tag).toLowerCase());
  const text = normalizedText(plugin);
  const name = ` ${plugin.name.toLowerCase()} `;
  const tags = ` ${normalizedTags.join(" ")} `;
  let best = clusterDefinitions.at(-1);
  let bestScore = 0;
  for (const cluster of clusterDefinitions.slice(0, -1)) {
    let score = 0;
    for (const keyword of cluster.keywords) {
      if (text.includes(keyword)) score += 1;
      if (name.includes(keyword)) score += 2.5;
      if (tags.includes(keyword)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = cluster;
    }
  }
  return best.id;
}

const documents = plugins.map(tokens);
const documentFrequency = new Map();
for (const document of documents) {
  for (const token of new Set(document)) documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1);
}

const vectors = documents.map((document) => {
  const counts = new Map();
  for (const token of document) counts.set(token, (counts.get(token) || 0) + 1);
  const vector = new Map();
  let norm = 0;
  for (const [token, count] of counts) {
    const weight = (1 + Math.log(count)) * Math.log((plugins.length + 1) / ((documentFrequency.get(token) || 0) + 1));
    vector.set(token, weight);
    norm += weight * weight;
  }
  norm = Math.sqrt(norm) || 1;
  for (const [token, weight] of vector) vector.set(token, weight / norm);
  return vector;
});

const clusterMembers = new Map(clusterDefinitions.map((cluster) => [cluster.id, []]));
const assigned = plugins.map((plugin, index) => {
  const cluster = assignCluster(plugin);
  clusterMembers.get(cluster).push(index);
  return cluster;
});

const nearest = plugins.map(() => []);
function remember(index, candidate, similarity) {
  const list = nearest[index];
  if (list.length === 4 && similarity <= list[3].similarity) return;
  const entry = { index: candidate, similarity };
  let insertAt = list.length;
  while (insertAt > 0 && similarity > list[insertAt - 1].similarity) insertAt -= 1;
  list.splice(insertAt, 0, entry);
  if (list.length > 4) list.length = 4;
}

// Pairs that share zero tokens have cosine === 0, so their total score is at
// most 0.035 (< 0.075). An inverted index evaluates only token-sharing pairs.
const postings = new Map();
for (let index = 0; index < vectors.length; index++) {
  for (const [token, weight] of vectors[index]) {
    if (weight <= 0) continue;
    let list = postings.get(token);
    if (!list) {
      list = [];
      postings.set(token, list);
    }
    list.push(index, weight);
  }
}
const postingCursors = new Map();
for (const token of postings.keys()) postingCursors.set(token, 0);

const dotScores = new Float64Array(plugins.length);
const touched = new Int32Array(plugins.length);
for (let first = 0; first < plugins.length; first++) {
  let touchedCount = 0;
  for (const [token, weight] of vectors[first]) {
    if (weight <= 0) continue;
    const list = postings.get(token);
    let offset = postingCursors.get(token);
    while (offset < list.length && list[offset] <= first) offset += 2;
    postingCursors.set(token, offset);
    for (let cursor = offset; cursor < list.length; cursor += 2) {
      const second = list[cursor];
      if (dotScores[second] === 0) touched[touchedCount++] = second;
      dotScores[second] += weight * list[cursor + 1];
    }
  }
  const candidates = touched.subarray(0, touchedCount);
  candidates.sort();
  const firstCluster = assigned[first];
  for (let index = 0; index < touchedCount; index++) {
    const second = candidates[index];
    const dot = dotScores[second];
    dotScores[second] = 0;
    const similarity = dot + (firstCluster === assigned[second] ? 0.035 : 0);
    if (similarity < 0.075) continue;
    remember(first, second, similarity);
    remember(second, first, similarity);
  }
}

const edgeKeys = new Set();
const edges = [];
nearest.forEach((neighbors, source) => {
  for (const neighbor of neighbors) {
    const first = Math.min(source, neighbor.index);
    const second = Math.max(source, neighbor.index);
    const key = `${first}:${second}`;
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    edges.push({ source: first, target: second, similarity: Number(neighbor.similarity.toFixed(4)) });
  }
});

const weightedDegree = plugins.map(() => 0);
for (const edge of edges) {
  weightedDegree[edge.source] += edge.similarity;
  weightedDegree[edge.target] += edge.similarity;
}
const influence = plugins.map((plugin, index) => weightedDegree[index] * 4 + Math.log2((plugin.stars || 0) + 1) * 2.4);

const world = { width: 3400, height: 2300 };
const targetByCluster = {
  ai: [1120, 840], games: [760, 1280], kids: [700, 650], network: [1260, 1710], media: [2220, 770],
  productivity: [1750, 650], system: [1740, 1210], hardware: [2260, 1430], files: [1950, 1700],
  communication: [2260, 490], appearance: [2600, 1090], developer: [1160, 1390], home: [2580, 1660],
  security: [1570, 1840], navigation: [1370, 1030], other: [1760, 880],
};
const positions = plugins.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));

for (const definition of clusterDefinitions) {
  const members = clusterMembers.get(definition.id).sort((first, second) => influence[second] - influence[first]);
  const [targetX, targetY] = targetByCluster[definition.id];
  members.forEach((pluginIndex, localIndex) => {
    const seed = [...plugins[pluginIndex].id].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 7);
    const theta = localIndex * 2.399963 + (seed % 100) / 100;
    const radius = 17 * Math.sqrt(localIndex) + (seed % 13);
    positions[pluginIndex].x = targetX + Math.cos(theta) * radius;
    positions[pluginIndex].y = targetY + Math.sin(theta) * radius;
  });
}

const cellSize = 68;
const cellXs = new Int32Array(plugins.length);
const cellYs = new Int32Array(plugins.length);
const gridStride = 65536;
const gridOffset = 32768;

for (let iteration = 0; iteration < 260; iteration++) {
  const cooling = 1 - iteration / 260;
  for (const edge of edges) {
    const source = positions[edge.source];
    const target = positions[edge.target];
    const deltaX = target.x - source.x;
    const deltaY = target.y - source.y;
    const distance = Math.hypot(deltaX, deltaY) || 1;
    const desired = 56 + (1 - edge.similarity) * 90;
    const force = (distance - desired) * (.004 + edge.similarity * .006);
    source.vx += deltaX / distance * force;
    source.vy += deltaY / distance * force;
    target.vx -= deltaX / distance * force;
    target.vy -= deltaY / distance * force;
  }

  const grid = new Map();
  for (let index = 0; index < positions.length; index++) {
    const position = positions[index];
    const cellX = Math.floor(position.x / cellSize);
    const cellY = Math.floor(position.y / cellSize);
    cellXs[index] = cellX;
    cellYs[index] = cellY;
    const key = (cellX + gridOffset) * gridStride + (cellY + gridOffset);
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(index);
  }
  for (let index = 0; index < positions.length; index++) {
    const position = positions[index];
    const cellX = cellXs[index];
    const cellY = cellYs[index];
    for (let offsetX = -1; offsetX <= 1; offsetX++) {
      const rowKey = (cellX + offsetX + gridOffset) * gridStride + gridOffset;
      for (let offsetY = -1; offsetY <= 1; offsetY++) {
        const bucket = grid.get(rowKey + cellY + offsetY);
        if (!bucket) continue;
        for (let b = 0; b < bucket.length; b++) {
          const otherIndex = bucket[b];
          if (otherIndex <= index) continue;
          const other = positions[otherIndex];
          let deltaX = other.x - position.x;
          if (deltaX >= 54 || deltaX <= -54) continue;
          let deltaY = other.y - position.y;
          if (deltaY >= 54 || deltaY <= -54) continue;
          if (deltaX * deltaX + deltaY * deltaY >= 2916.0001) continue;
          let distance = Math.hypot(deltaX, deltaY);
          if (!distance) { deltaX = .5; deltaY = .5; distance = Math.SQRT1_2; }
          if (distance >= 54) continue;
          const force = (54 - distance) * .055;
          position.vx -= deltaX / distance * force;
          position.vy -= deltaY / distance * force;
          other.vx += deltaX / distance * force;
          other.vy += deltaY / distance * force;
        }
      }
    }
  }

  for (let index = 0; index < positions.length; index++) {
    const position = positions[index];
    const [targetX, targetY] = targetByCluster[assigned[index]];
    const clusterForce = .0012 + cooling * .0018;
    position.vx += (targetX - position.x) * clusterForce;
    position.vy += (targetY - position.y) * clusterForce;
    position.vx *= .82;
    position.vy *= .82;
    position.x += position.vx;
    position.y += position.vy;
  }
}

const bounds = positions.reduce((result, position) => ({
  minX: Math.min(result.minX, position.x), maxX: Math.max(result.maxX, position.x),
  minY: Math.min(result.minY, position.y), maxY: Math.max(result.maxY, position.y),
}), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
const layoutScale = Math.min((world.width - 300) / (bounds.maxX - bounds.minX), (world.height - 300) / (bounds.maxY - bounds.minY));
positions.forEach((position) => {
  position.x = 150 + (position.x - bounds.minX) * layoutScale;
  position.y = 150 + (position.y - bounds.minY) * layoutScale;
});

const clusters = clusterDefinitions.map((definition) => {
  const members = clusterMembers.get(definition.id);
  const center = members.reduce((sum, index) => ({ x: sum.x + positions[index].x, y: sum.y + positions[index].y }), { x: 0, y: 0 });
  center.x /= members.length || 1;
  center.y /= members.length || 1;
  return { id: definition.id, label: definition.label, color: definition.color, count: members.length, center };
}).filter((cluster) => cluster.count > 0);

const nodes = plugins.map((plugin, index) => ({
  index,
  id: plugin.id,
  name: plugin.name,
  ...(Array.isArray(plugin.aliases) && plugin.aliases.length ? { aliases: plugin.aliases } : {}),
  author: plugin.author,
  description: plugin.description,
  category: plugin.category,
  kind: plugin.kind,
  repo: plugin.repo,
  accent: plugin.accent,
  initials: plugin.initials,
  previewThumbnail: plugin.previewThumbnail,
  previewThumbnailWidth: plugin.previewThumbnailWidth,
  previewThumbnailHeight: plugin.previewThumbnailHeight,
  tags: plugin.tags || [],
  stars: plugin.stars || 0,
  listedAt: plugin.listedAt || plugin.addedAt,
  cluster: assigned[index],
  influence: Number(influence[index].toFixed(3)),
  x: Number(positions[index].x.toFixed(2)),
  y: Number(positions[index].y.toFixed(2)),
  neighbors: nearest[index].map(({ index: neighbor, similarity }) => ({ index: neighbor, similarity: Number(similarity.toFixed(3)) })),
}));

function utcDay(value) {
  return new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
}

function communityCount(snapshot) {
  return snapshot.plugins.filter((plugin) => !plugin.builtIn && (plugin.sourceType || "community") === "community").length;
}

function dailySeries(snapshots) {
  const totals = new Map(snapshots.map(({ date, total }) => [date, total]));
  const dates = [...totals.keys()].sort();
  const firstDay = utcDay(dates[0]);
  const lastDay = utcDay(dates.at(-1));
  const growth = [];
  let total = totals.get(dates[0]);
  let previous = total;
  for (let day = new Date(firstDay); day <= lastDay; day.setUTCDate(day.getUTCDate() + 1)) {
    const date = day.toISOString().slice(0, 10);
    if (totals.has(date)) total = totals.get(date);
    growth.push({ date, total, added: growth.length ? total - previous : total });
    previous = total;
  }
  return growth;
}

function gitConfigValue(args) {
  try {
    return execFileSync("git", ["config", ...args], {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function promisorRemote() {
  const legacy = gitConfigValue(["--get", "extensions.partialclone"]);
  if (legacy) return legacy;
  const promisor = gitConfigValue(["--bool", "--get-regexp", "^remote\\..*\\.promisor$"])
    .split("\n")
    .map((line) => line.split(" "))
    .find(([key, value]) => key && value === "true");
  return promisor ? promisor[0].slice("remote.".length, -".promisor".length) : "";
}

const snapshotCachePath = process.env.MARKETPLACE_EXPLORER_SNAPSHOT_CACHE
  ? resolve(process.env.MARKETPLACE_EXPLORER_SNAPSHOT_CACHE)
  : "";

function readSnapshotCountCache() {
  const counts = new Map();
  if (!snapshotCachePath) return counts;
  try {
    const parsed = JSON.parse(fs.readFileSync(snapshotCachePath, "utf8"));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return counts;
    for (const [blobOid, total] of Object.entries(parsed)) {
      if (/^[a-f0-9]{40}$/.test(blobOid) && Number.isInteger(total) && total >= 0) {
        counts.set(blobOid, total);
      }
    }
  } catch {
    // Missing or malformed cache files fall back to reading blobs from Git.
  }
  return counts;
}

function writeSnapshotCountCache(counts) {
  if (!snapshotCachePath || !counts.size) return;
  const serialized = `${JSON.stringify(Object.fromEntries([...counts.entries()].sort()))}\n`;
  const tempPath = `${snapshotCachePath}.tmp-${process.pid}`;
  try {
    fs.mkdirSync(dirname(snapshotCachePath), { recursive: true });
    fs.writeFileSync(tempPath, serialized);
    fs.renameSync(tempPath, snapshotCachePath);
  } catch (error) {
    try {
      fs.rmSync(tempPath, { force: true });
    } catch {
      // Ignore cleanup failures for optional cache files.
    }
    console.warn(`Warning: unable to write Explorer snapshot cache: ${error.message}`);
  }
}

function resolveSnapshotBlobOids(entries) {
  if (!entries.length) return [];
  const output = execFileSync(
    "git",
    ["rev-parse", ...entries.map(({ commit }) => `${commit}:site/catalog.json`)],
    { cwd: projectRoot, encoding: "utf8" },
  ).trim();
  const oids = output ? output.split("\n") : [];
  if (oids.length !== entries.length) {
    throw new Error("Catalog snapshot blob identities are incomplete");
  }
  return entries.map((entry, index) => ({ ...entry, blobOid: oids[index].trim().toLowerCase() }));
}

function prefetchPartialCloneSnapshots(entries) {
  const remote = promisorRemote();
  if (!remote || !entries.length) return;
  const blobs = entries.map(({ blobOid }) => blobOid).join("\n");
  execFileSync(
    "git",
    [
      "-c", "fetch.negotiationAlgorithm=noop",
      "fetch", remote,
      "--no-tags", "--no-write-fetch-head", "--recurse-submodules=no",
      "--filter=blob:none", "--stdin",
    ],
    { cwd: projectRoot, input: `${blobs}\n`, stdio: ["pipe", "ignore", "inherit"] },
  );
}

async function readBlobCommunityCounts(entries) {
  if (!entries.length) return new Map();
  const results = new Map();
  await new Promise((resolvePromise, rejectPromise) => {
    const child = spawn("git", ["cat-file", "--batch"], {
      cwd: projectRoot,
      stdio: ["pipe", "pipe", "pipe"],
    });
    let stderr = "";
    const chunks = [];
    let bufferedBytes = 0;
    let expectedSize = -1;
    let currentIndex = 0;
    let failed = false;

    const fail = (error) => {
      if (failed) return;
      failed = true;
      child.kill();
      rejectPromise(error);
    };

    const coalesce = () => {
      if (chunks.length === 0) return Buffer.alloc(0);
      if (chunks.length === 1) return chunks[0];
      const merged = Buffer.concat(chunks, bufferedBytes);
      chunks.length = 1;
      chunks[0] = merged;
      return merged;
    };

    const setRemainder = (buffer) => {
      chunks.length = 0;
      bufferedBytes = buffer.length;
      if (buffer.length) chunks.push(buffer);
    };

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", fail);
    child.stdout.on("data", (chunk) => {
      if (failed) return;
      chunks.push(chunk);
      bufferedBytes += chunk.length;
      while (!failed && currentIndex < entries.length) {
        if (expectedSize < 0) {
          const merged = coalesce();
          const newline = merged.indexOf(10);
          if (newline < 0) break;
          const header = merged.subarray(0, newline).toString("utf8").trim();
          setRemainder(merged.subarray(newline + 1));
          const parts = header.split(" ");
          if (parts.length !== 3 || parts[1] !== "blob") {
            fail(new Error(`Unexpected git cat-file header: ${header}`));
            return;
          }
          expectedSize = Number(parts[2]);
          if (!Number.isSafeInteger(expectedSize) || expectedSize < 0) {
            fail(new Error(`Invalid git blob size: ${header}`));
            return;
          }
        }
        if (bufferedBytes < expectedSize + 1) break;
        const merged = coalesce();
        const payload = merged.subarray(0, expectedSize).toString("utf8");
        setRemainder(merged.subarray(expectedSize + 1));
        expectedSize = -1;
        try {
          const snapshot = JSON.parse(payload);
          results.set(entries[currentIndex].blobOid, communityCount(snapshot));
        } catch (error) {
          fail(error);
          return;
        }
        currentIndex += 1;
      }
    });
    child.on("close", (code) => {
      if (failed) return;
      if (code !== 0) {
        rejectPromise(new Error(stderr.trim() || `git cat-file exited with status ${code}`));
        return;
      }
      if (currentIndex !== entries.length) {
        rejectPromise(new Error("git cat-file returned fewer catalog snapshots than requested"));
        return;
      }
      resolvePromise();
    });
    child.stdin.end(`${entries.map(({ blobOid }) => blobOid).join("\n")}\n`);
  });
  return results;
}

async function historicalCatalogGrowth() {
  const log = execFileSync(
    "git",
    ["log", "--reverse", "--format=%H%x09%cI", "--", "site/catalog.json"],
    { cwd: projectRoot, encoding: "utf8" },
  ).trim();
  if (!log) throw new Error("Catalog history is unavailable");

  const latestCommitByDay = new Map();
  const commits = log.split("\n").map((line) => {
    const [commit, timestamp] = line.split("\t");
    return { commit, timestamp, date: new Date(timestamp).toISOString().slice(0, 10) };
  }).sort((first, second) => Date.parse(first.timestamp) - Date.parse(second.timestamp));
  for (const entry of commits) latestCommitByDay.set(entry.date, entry);

  // generatedAt is the logical horizon, even on standalone/no-op rebuilds.
  // A cross-midnight commit must not create a day beyond that catalog's day.
  // Later snapshots become eligible when a later-day catalog is supplied.
  const currentDate = String(catalog.generatedAt).slice(0, 10);
  const previousDate = typeof committedExplorer?.generatedAt === "string"
    ? committedExplorer.generatedAt.slice(0, 10)
    : "";
  const snapshotEntries = resolveSnapshotBlobOids(
    [...latestCommitByDay.values()].filter(({ date }) => date <= currentDate),
  );
  const cachedCounts = readSnapshotCountCache();
  // Only completed UTC days strictly before the previously provisional day may
  // reuse cached blob counts; assertGrowthContinuity still checks them against
  // HEAD:site/explorer-data.json. Current and provisional boundary days always
  // read their exact Git blob directly.
  const uncachedEntries = [];
  const seenUncachedOids = new Set();
  for (const entry of snapshotEntries) {
    if (entry.date === currentDate) continue;
    const cacheEligible = Boolean(previousDate && entry.date < previousDate && cachedCounts.has(entry.blobOid));
    if (!cacheEligible && !seenUncachedOids.has(entry.blobOid)) {
      seenUncachedOids.add(entry.blobOid);
      uncachedEntries.push(entry);
    }
  }
  prefetchPartialCloneSnapshots(uncachedEntries);
  const freshCounts = await readBlobCommunityCounts(uncachedEntries);
  for (const [blobOid, total] of freshCounts) cachedCounts.set(blobOid, total);

  const snapshots = snapshotEntries.map(({ date, blobOid }) => {
    if (date === currentDate) return { date, total: communityCount(catalog) };
    const total = freshCounts.has(blobOid) ? freshCounts.get(blobOid) : cachedCounts.get(blobOid);
    if (!Number.isInteger(total)) {
      throw new Error(`Missing catalog snapshot total for ${date}`);
    }
    return { date, total };
  });
  const current = { date: currentDate, total: communityCount(catalog) };
  const currentIndex = snapshots.findIndex((snapshot) => snapshot.date === currentDate);
  if (currentIndex >= 0) snapshots[currentIndex] = current;
  else snapshots.push(current);

  return {
    growth: dailySeries(snapshots),
    cachedCounts,
    meta: {
      method: "git-catalog-snapshots",
      label: "End-of-day Git catalog snapshots",
      detail: "Earlier UTC days use the final committed catalog state. The latest UTC day is provisional until a successful later-day build finalizes it.",
      timezone: "UTC",
      historical: true,
    },
  };
}

const committedExplorer = readCommittedExplorerData(projectRoot);
const growthResult = await historicalCatalogGrowth();
assertGrowthContinuity(committedExplorer, growthResult.growth, catalog.generatedAt);

const output = {
  generatedAt: catalog.generatedAt,
  method: "Local TF-IDF similarity",
  scope: "community",
  release: { date: "2026-08-14", label: "Omarchy Quattro v4.0.0 release" },
  milestones: [
    { date: "2026-12-16", title: "QA & LIFECYCLE POLICY", subtitle: "CLEANUP" },
  ],
  world,
  clusters,
  nodes,
  edges,
  growth: growthResult.growth,
  growthMeta: growthResult.meta,
};

fs.writeFileSync(outputUrl, JSON.stringify(output));
writeSnapshotCountCache(growthResult.cachedCounts);
console.log(JSON.stringify({
  plugins: nodes.length,
  edges: edges.length,
  clusters: clusters.length,
  growthDays: growthResult.growth.length,
  growthMethod: growthResult.meta.method,
}, null, 2));
