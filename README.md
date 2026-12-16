<div align="center">

# Omarchy Plugin Marketplace

Browse, inspect, and install community plugins for Omarchy at **[omarchyplugins.com](https://omarchyplugins.com/)**.

**[Browse Catalog](https://omarchyplugins.com/)** · **[Explore](https://omarchyplugins.com/explore.html)** · **[Develop](https://omarchyplugins.com/develop.html)** · **[Compatibility Check](https://omarchyplugins.com/publish.html#check-plugin)** · **[Submit a Plugin](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=submit-plugin.yml)** · **[Verify / Update](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=verify-plugin.yml)**

</div>

<p align="center">
  <a href="https://omarchyplugins.com/">
    <img src="preview.png" alt="Omarchy Plugin Marketplace" width="960">
  </a>
</p>

## Quick Links

| Action | Where |
| --- | --- |
| **Browse & search plugins** | [omarchyplugins.com](https://omarchyplugins.com/) |
| **Check Omarchy 4.5 / 4.6+ compatibility** | [Browser compatibility checker](https://omarchyplugins.com/publish.html#check-plugin) |
| **Build a plugin** | [Developer guide](https://omarchyplugins.com/develop.html) |
| **Submit a new plugin** | [Plugin submission form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=submit-plugin.yml) · [CLI & AI guide](SUBMISSION.md) |
| **Verify or update a listed plugin** | [Plugin verification form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=verify-plugin.yml) · [Verification guide](VERIFICATION.md) |
| **Report a security issue** | [Private security advisory](https://github.com/omacom/omarchy-plugin-marketplace/security/advisories/new) · [Security policy](SECURITY.md) |

## Submit a Plugin

Submit one public GitHub repository containing the required manifest, README, license, and root preview image (`preview.png`, `.webp`, `.jpg`, `.jpeg`, `.avif`, or `.gif`) through the [plugin submission form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=submit-plugin.yml). Choose a category and one to three tags, then review the [CLI and AI submission guide](SUBMISSION.md) and [security policy and baseline](SECURITY.md#automated-security-baseline). New listings require a fresh exact-commit scan and an explicit `approved-and-verified` maintainer decision before publication.

## Verify or Update a Listed Plugin

Use the single [plugin verification form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=verify-plugin.yml) and choose whether to verify the currently listed snapshot or publish a newer upstream commit. A listed-snapshot request accepts only the exact recorded SHA. A newer-commit request keeps the current snapshot unchanged until the target SHA passes compatibility validation, the Automated Security Baseline, explicit maintainer approval, testing, and deployment. The [verification guide](VERIFICATION.md) explains both paths, display states, required values, and limits.

## QA & Lifecycle Policy

Community plugins are reviewed on objective health rather than popularity — **GitHub stars are never a delisting criterion**, and working plugins stay listed indefinitely. Built-in plugins and shell suites are excluded from automated plugin delisting rules.

1. **Stage 1 (immediate):** Deleted/private (`404`) repositories, archived (read-only) community repositories, or `SECURITY.md` violations are delisted immediately.
2. **Stage 2 (grace period):** Plugins failing catalog validation (`Compatibility failed`) with no upstream commits for **≥ 30 days**, or never-verified broken plugins with no upstream commits for **≥ 90 days**, are delisted.
3. **Stage 3 (incompatible & unmaintained):** Plugins with confirmed Omarchy 4.5 / 4.6+ compatibility errors (`needs-fixes`) and no upstream commits for **≥ 90 days** are delisted (listings with open verification requests are skipped).
4. **Stage 4 (repair instead of delist):** Renamed or transferred repositories that keep an active GitHub redirect, unchanged immutable GitHub identity (`nodeId` / `databaseId`), and a valid matching manifest are migrated to their canonical repository URL via `scripts/migrate-repositories.mjs` instead of being delisted.

Delisted plugin IDs are permanently retired. Authors who later update a delisted plugin for current Omarchy releases can submit it fresh under a new plugin ID.

## Engagement Metrics

The marketplace shows anonymous aggregate detail views, successful command copies, and hearts. These are marketplace interactions—not downloads, installations, unique people, verified votes, rankings, or security signals. Direct clients can inflate them; browser guards, origin checks, and rate limits only raise the cost of abuse.

Event bodies contain only the catalog plugin ID and fixed action type. The marketplace stores no accounts, cookies, IP addresses, user-agent strings, command text, or repository URLs in D1. Cloudflare uses the request address only for ephemeral abuse controls, including burst limits and sliding-window quotas keyed on IPv4 or IPv6 /64 and /56 prefixes. Those controls are not identity, and rotating addresses can still move the counters.

## Security Notice

> Community plugins are developed and maintained by independent third parties. They execute as unsandboxed code and may access or modify files,
> settings, credentials, network resources, or other parts of your system according to their implementation and permissions.

> The Marketplace performs limited automated checks on the identified plugin commit and may conduct manual review. These checks are not a security
> audit, certification, endorsement, or guarantee that a plugin is safe, secure, error-free, or suitable for a particular purpose. Upstream code may
> change after review unless the installed version is explicitly pinned to the reviewed commit. Current Omarchy marketplace install and update commands clone mutable upstream HEAD and are not verification-bound.

> Before installation, review the plugin’s source code, requested capabilities, dependencies, and installation and removal instructions. Report
> suspected malicious or compromised plugins immediately through the [private security report form](https://github.com/omacom/omarchy-plugin-marketplace/security/advisories/new). The Marketplace may suspend or remove listings while concerns are investigated.

> Nothing in this notice excludes or limits liability where exclusion or limitation is prohibited by applicable law.

## Credits

Interface design inspired by [bjarneo](https://github.com/bjarneo)'s [ContextOwl developer documentation](https://developer.contextowl.co/docs/platform/cli).

Marketplace structure and submission workflow inspired by [limehawk's Omarchy Theme Website](https://github.com/limehawk/omarchy-theme-website).

## License

[MIT License](LICENSE) · [Marketplace and third-party rights notice](NOTICE.md)
