import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { allowedTags, maximumSubmissionTags } from "../scripts/submission.mjs";
import {
  createSearchTerm,
  matchesCommittedSearchTerm,
  pluginKindKey,
} from "../site/assets/js/search.js";

const root = new URL("../", import.meta.url);
const [registry, catalog, explorer] = await Promise.all([
  readFile(new URL("registry.json", root), "utf8").then(JSON.parse),
  readFile(new URL("site/catalog.json", root), "utf8").then(JSON.parse),
  readFile(new URL("site/explorer-data.json", root), "utf8").then(JSON.parse),
]);

function registryPluginEntries(sourceRegistry) {
  const entries = [];
  for (const source of sourceRegistry?.sources || []) {
    if (source?.catalog) entries.push([source.catalog.id, source.catalog]);
    for (const [id, plugin] of Object.entries(source?.plugins || {})) {
      entries.push([id, plugin]);
    }
  }
  for (const placeholder of sourceRegistry?.placeholders || []) {
    entries.push([placeholder.id, placeholder]);
  }
  return entries;
}

test("publication explorer data covers the current community catalog", () => {
  const communityPlugins = catalog.plugins.filter((plugin) => plugin.sourceType === "community");
  assert.equal(explorer.scope, "community");
  assert.equal(explorer.nodes.length, communityPlugins.length);
  assert.deepEqual(
    new Set(explorer.nodes.map((node) => node.id)),
    new Set(communityPlugins.map((plugin) => plugin.id)),
  );
  const pluginsById = new Map(communityPlugins.map((plugin) => [plugin.id, plugin]));
  assert.ok(explorer.nodes.every((node) => node.kind === pluginsById.get(node.id)?.kind));
  assert.ok(explorer.nodes.every((node) => node.accent === pluginsById.get(node.id)?.accent));
  assert.ok(explorer.nodes.every((node) => node.initials === pluginsById.get(node.id)?.initials));
  assert.ok(explorer.nodes.every((node) => node.previewThumbnail === pluginsById.get(node.id)?.previewThumbnail));
  assert.ok(explorer.nodes.every((node) => node.previewThumbnailWidth === pluginsById.get(node.id)?.previewThumbnailWidth));
  assert.ok(explorer.nodes.every((node) => node.previewThumbnailHeight === pluginsById.get(node.id)?.previewThumbnailHeight));
  const nodeCountByCluster = new Map();
  for (const node of explorer.nodes) {
    nodeCountByCluster.set(node.cluster, (nodeCountByCluster.get(node.cluster) || 0) + 1);
  }
  const publishedClusterIds = explorer.clusters.map((cluster) => cluster.id);
  assert.equal(new Set(publishedClusterIds).size, publishedClusterIds.length);
  assert.deepEqual(new Set(publishedClusterIds), new Set(nodeCountByCluster.keys()));
  for (const cluster of explorer.clusters) {
    assert.ok(cluster.count > 0);
    assert.equal(cluster.count, nodeCountByCluster.get(cluster.id));
  }
  assert.ok(explorer.edges.length > explorer.nodes.length);
  assert.equal(explorer.method, "Local TF-IDF similarity");
});

test("publication explorer growth series stays continuous through the catalog date", () => {
  assert.ok(explorer.growth.length > 1);
  assert.equal(explorer.growthMeta.method, "git-catalog-snapshots");
  assert.equal(explorer.growthMeta.historical, true);
  assert.equal(explorer.growthMeta.timezone, "UTC");
  for (let index = 1; index < explorer.growth.length; index += 1) {
    const previous = explorer.growth[index - 1];
    const current = explorer.growth[index];
    assert.equal(Date.parse(`${current.date}T00:00:00Z`) - Date.parse(`${previous.date}T00:00:00Z`), 86_400_000);
    assert.equal(current.total, previous.total + current.added);
  }
  assert.equal(explorer.growth.at(-1).total, explorer.nodes.length);
  assert.equal(explorer.growth.at(-1).date, catalog.generatedAt.slice(0, 10));
});

test("publication registry tags and retired plugin IDs remain valid", () => {
  const entries = registryPluginEntries(registry);
  const activeIds = new Set(entries.map(([id]) => id));
  for (const retiredId of registry.retiredPluginIds || []) {
    assert.equal(activeIds.has(retiredId), false, `retired ID ${retiredId} must not be active`);
  }
  for (const [, entry] of entries) {
    assert.ok(Array.isArray(entry.tags) && entry.tags.length >= 1 && entry.tags.length <= maximumSubmissionTags);
    assert.ok(entry.tags.every((tag) => allowedTags.includes(tag)));
    assert.equal(new Set(entry.tags).size, entry.tags.length);
  }
  const registryGames = entries
    .filter(([, entry]) => entry.tags.includes("games"))
    .map(([id]) => id)
    .sort();
  const catalogGames = catalog.plugins
    .filter((plugin) => !plugin.builtIn && Array.isArray(plugin.tags) && plugin.tags.includes("games"))
    .map((plugin) => plugin.id)
    .sort();
  assert.deepEqual(catalogGames, registryGames);
});

test("publication catalog plugin kinds have unique stable query keys", () => {
  const kindsByKey = new Map();
  for (const plugin of catalog.plugins) {
    const key = pluginKindKey(plugin.kind);
    assert.ok(key, `missing kind key for ${plugin.id}`);
    const existing = kindsByKey.get(key);
    assert.ok(!existing || existing === plugin.kind, `${existing} collides with ${plugin.kind}`);
    kindsByKey.set(key, plugin.kind);
    assert.equal(
      matchesCommittedSearchTerm(
        createSearchTerm("kind", key),
        { pluginKind: plugin.kind },
      ),
      true,
      plugin.id,
    );
  }
  assert.equal(kindsByKey.size, new Set(catalog.plugins.map((plugin) => plugin.kind)).size);
});
