<p align="center">
  <img src="assets/verbatim-archive.png" alt="Verbatim Archive for Codex and Magpie">
</p>

Verbatim Archive stores the Codex records it receives locally and packs older history to reduce the number of native assistant runs sent to Xingchi or OmniRouter. The standalone proxy also creates and recalls local checkpoints.

**Version 1.6.1** · [Website](https://minhtrii31.github.io/verbatim-archive/) · [Release notes](https://github.com/minhtrii31/verbatim-archive/releases/tag/v1.6.1) · [Tag ZIP](https://github.com/minhtrii31/verbatim-archive/archive/refs/tags/v1.6.1.zip) · [Changelog](CHANGELOG.md) · [MIT license](LICENSE)

## Verify a download

If you have the packaged `verbatim-archive-v1.6.1.zip` and its separate `SHA256SUMS.txt`, put them in the same directory and run the check below there before extracting. GitHub generates its own ZIP for each tag. For that download, extract first. In either case, run the check in the extracted folder containing `package.json` to verify the individual files when a checksum list is present.

```sh
shasum -a 256 -c SHA256SUMS.txt
```

On Linux you can also use `sha256sum -c SHA256SUMS.txt`. In PowerShell, compare `Get-FileHash .\verbatim-archive-v1.6.1.zip -Algorithm SHA256` with the separate ZIP checksum. Stop if the check fails. Checksums detect corruption. Authenticity depends on obtaining the expected digest from a trusted source. The `status --verify` command below checks your saved conversations separately.

## Install in Magpie

In **Plugins → Discover**, paste this package reference and install it.

```text
github:minhtrii31/verbatim-archive#v1.6.1
```

For a local installation, extract the package to a stable directory. From the extracted folder containing `package.json`, the following command registers this directory in the active Magpie configuration.

```sh
magpie plugin add "$PWD"
```

Enable the plugin and check its status on the plugin page. Keep the directory in place. Avoid enabling two versions at once. The plugin checks requests on managed routes. Magpie controls its own fallback and the response stream.

Turn archiving is configured automatically for direct Responses models with provider IDs `xingchi`, `xingchiapi`, `omnirouter`, `omniai`, and `omni-gpt`. Short probes such as Fingerprint work without a session ID. Route groups, bare model IDs, and providers selected only after failover are outside the default turn-packing policy.

Fresh installs leave **Compaction model** alone. For strict local-only Codex compaction, put the proxy in front of your provider or Magpie as shown below. If you prefer Magpie-managed compaction and accept that Magpie may fall back to the original provider, run `node runtime/manage.mjs setup --allow-magpie-fallback` and use **Magpie** as the provider's compaction mode. A custom Compaction model choice is kept and can be changed manually. If the setup command cannot locate Magpie, set `MAGPIE_BINARY` to its executable.

## Standalone Codex proxy

Extract the ZIP. Run these commands from the directory containing `package.json` with Node.js 20 or newer. The runtime includes both tokenizers and needs no npm install. JSON and gzip are supported on Node 20. For incoming zstd requests, use a supported LTS release of Node.js 22.15 or newer.

Set `VERBATIM_PROXY_TOKEN` to a random local token, for example one generated with `openssl rand -hex 32`. Set `VERBATIM_UPSTREAM_API_KEY` to the provider API key on the proxy process.

```sh
node runtime/codex-proxy.mjs --provider xingchi --upstream https://api.xingchiapi.com/v1
```

For OmniRouter, select `--provider omnirouter` and your account's Responses base URL. Alternatively, use the same proxy in front of your local Magpie instance to keep its existing keys and routing. Set `VERBATIM_UPSTREAM_API_KEY` to your Magpie gateway credential. Leave the Verbatim Archive plugin enabled for turn packing in this mode.

```sh
node runtime/codex-proxy.mjs --provider magpie --upstream http://127.0.0.1:3425/v1 --pack-at-gateway
```

Print a Codex configuration for your chosen model, provider and proxy port. Choose the command that matches your setup. This preview needs no keys, starts no server and leaves your files untouched.

```sh
node runtime/codex-proxy.mjs --print-codex-config gpt-6.1-sol --provider xingchi
node runtime/codex-proxy.mjs --print-codex-config xingchi/gpt-6.1-sol --provider magpie --port 7389
```

In `~/.codex/config.toml` or your chosen Codex configuration, update the top-level `model` and `model_provider` before the first table. Add or update the printed provider table once. Use a qualified model name with Magpie. If you use a different port, pass it to both the preview and the running proxy.

Launch Codex with the same `VERBATIM_PROXY_TOKEN`. Keep the proxy scope and archive location stable when resuming a thread. Requests to `/responses/compact` and supported Codex compaction requests over `/responses` are handled locally, including when Magpie is the ordinary chat upstream. A failure to save the checkpoint is returned to Codex. The proxy requires full input history for compaction.

## Upgrading from 1.6.0

Stop the proxy, finish pending requests and back up the archive. Update the [Magpie plugin](#install-in-magpie) to `github:minhtrii31/verbatim-archive#v1.6.1` or restart the standalone proxy with the new bundle. Keep your archive directory, settings and credentials. No data migration is needed.

For a local Magpie install, update the files in the registered folder. With the plugin enabled, run `node runtime/manage.mjs setup` from the updated folder to record its location before moving it. To [uninstall](#uninstall) an older version, you can run the new management command from a separate extracted copy using the same Magpie configuration.

## Upgrading from 1.5.1

Stop writers and take a verified backup before changing versions. Continue with the same provider ID, URL, upstream key, local token and data directory. Changing these can prevent checkpoint access. Existing v1 snapshots and v2 checkpoints work in place. To roll back, restart 1.5.1 with the pre-upgrade copy. Older software lacks the new model checks and original request store.

**Strict verification is the CLI default.** A missing model, undeclared mismatch or Luna blocks the request or response. A metadata match establishes only the reported ID. The proxy never switches keys, models, providers or protocols automatically. A gateway can make independent choices. A late conflict stops an already started stream and cannot retract earlier bytes.

For a gateway that reports an unqualified ID, explicitly allow only the mapping you have verified. The following settings file applies to the qualified model above. Load it with `--settings policy.json`.

```json
{
  "integrity": {
    "mode": "strict",
    "expectedModel": "xingchi/gpt-6.1-sol",
    "aliases": { "xingchi/gpt-6.1-sol": ["gpt-6.1-sol"] }
  },
  "reliability": { "retries": 0, "concurrency": 4 },
  "privacy": "off",
  "retention": 500,
  "persist": false
}
```

Verification waits up to 10 seconds and buffers up to 256 KiB after headers until a matching model appears. JSON responses without a model header must fit the pre-verification limit. Check gateway metadata first if you see `model_unverified` or `verification_overflow`. Setting `--mode warn` allows missing metadata and labels it UNVERIFIED. Observe also allows mismatches. All modes block Luna.

The default run thresholds are 80 to trigger, 15 recent and a hard bound below 100. Packing may increase tokens. Oversized requests fail locally. Check the window override, shorten live input or use explicit compact. Provider-managed history via `previous_response_id` or `conversation` requires the client to supply complete input history instead.

## Dashboard and offline diagnostics

Add `--dashboard` to the running proxy command and open `http://127.0.0.1:7389/dashboard/` or the printed address. Sign in with the local proxy token only. Anyone with it can also use the proxy and update its settings. Use unique, separate credentials. The UI polls every three seconds and retains up to 500 recent records by default. Persistence is off. Dashboard settings are saved per proxy scope and reloaded only with `--dashboard`. Explicit settings file values and CLI flags take precedence on restart. Review the mode printed on startup.

```sh
node runtime/manage.mjs doctor --model gpt-6.1-sol --provider xingchi
node runtime/manage.mjs status --verify
```

Doctor checks the local runtime and archive. It makes no inference requests. Pass `--settings policy.json` to validate a settings file. Optional `--port 7389` briefly tests port availability before startup. Proxy retries default to zero. Preserve this default when the client already retries. In the Settings tab, outbound privacy can detect, warn about or redact recognized secrets in user and assistant text. Instructions, tools, attachments and original archive files remain unchanged.

## Storage and removal

Both modes default to **`~/.config/magpie/verbatim-archive/`**. When `XDG_CONFIG_HOME` is set, it replaces `~/.config`. Checkpoints live under `checkpoints/`. Turn-packing state and checkpoints are JSON files and can include prompts, tool output, and attachments. Keep the archive folder private.

For identified threads the standalone proxy also saves the decoded original request before packing or redaction. A response is archived only if included in a later input. Unidentified requests do not get a separate original. Host and proxy storage is unencrypted and can grow over time. Magpie or Codex may already have transformed or trimmed input. After compact, selective recall sends relevant recent or matching text records to the ordinary chat provider within a bounded payload. Turn packing targets assistant-run count. The model's context window still applies.

```sh
node runtime/manage.mjs status --verify
node runtime/manage.mjs status --directory /absolute/path/to/archive --verify
```

To copy an archive, stop writers and use absolute paths to new destinations. A backup includes request documents, snapshots, checkpoint data and ownership records. Keep settings and credentials separately. The commands never replace files in an existing nonempty destination.

```sh
node runtime/manage.mjs backup --directory /absolute/path/to/archive --to /absolute/path/to/new-backup
node runtime/manage.mjs restore --directory /absolute/path/to/new-backup --to /absolute/path/to/new-restore
node runtime/manage.mjs status --verify --directory /absolute/path/to/new-restore
```

For individual request recovery, take a session scope and an original ID from the verified status report. Run `node runtime/manage.mjs recover --session /absolute/path/to/archive/SCOPE --id DIGEST --to /absolute/path/to/new-file.json`. Protect this file as you would the archive itself.

### Uninstall

To remove the Magpie plugin and keep your archive, run this command from the extracted package before moving or deleting its folder.

```sh
node runtime/manage.mjs uninstall
```

The command checks that Magpie removed the registration, releases the local Compaction model and restores competing plugins disabled by the source installer. Magpie may retain preferences for a future install. You can check the result with `magpie plugin list`.

Setup records the registered folder so a moved installation can still be identified. If an older installation has no record, restore its original folder or remove the stale entry in Magpie and rerun the command. Resolve duplicate registrations in Magpie first. If Magpie cannot sign out the local checkpoint provider, restore the plugin files and enable the plugin before retrying. When removal cannot be verified, the command stops with an error and keeps the archive.

**Adding `--purge` deletes the default archive shared by Magpie and the proxy.** Back up the archive, finish pending requests and stop the proxy first. For a standalone installation, `--proxy-only` leaves Magpie unchanged. Combining it with `--purge` refuses deletion while the plugin is registered. Remove any standalone proxy entry from Codex yourself. Remove custom or legacy archive directories separately after finishing threads that depend on them.

## Upgrading from 1.5.0

Version 1.5.1 fixes a sudden jump in prompt size when older turns contain encrypted reasoning. Packed text keeps reasoning summaries and leaves the encrypted bytes in the original local snapshot. Recent native reasoning stays intact.

Update the [Magpie plugin](#install-in-magpie) or restart the [standalone proxy](#standalone-codex-proxy) with the new bundle. If you use `--pack-at-gateway`, update the plugin in Magpie. Keep your archive, credentials and settings. Existing snapshots and checkpoints work without migration.

If Codex reported a full context window during packing, check the last completed tool results and retry in the same thread. If the remaining history still exceeds the model's limit, run `/compact` and continue. See the [changelog](CHANGELOG.md) for the scope of the fix.

## Upgrading from 1.4.1

Version 1.5.0 chooses recall capacity from the active model instead of a fixed byte limit. It reads model context metadata from the local Codex catalog or an ordinary provider `/models` response. You can set an explicit override in Magpie plugin options with `"modelContextWindows": {"provider/model": 400000}` or pass `--model-window provider/model=400000` to the standalone proxy. Existing v2 checkpoints remain compatible. Update the plugin or proxy and retry in the same thread.

Each recall checks overrides first, then model lists already received by the standalone proxy, then `magpie-desktop-models.json` and `models_cache.json` in `CODEX_HOME` (default `~/.codex`). Within a source, the provider-qualified ID takes priority. The fallback window is 128,000 tokens. Set an override if your actual limit differs.

The plugin estimates serialized input locally using `o200k_base` or `cl100k_base` for matching legacy models. It leaves at least 5% free and reserves `max_output_tokens` or 10% of the window for output. Current input, tools and required instructions take priority. Selected history can use up to 10% of the remaining space. Large models can recall more history and increase input costs. Provider tokenization, attachments and routing changes can affect the actual count.

If the estimated required input exceeds the budget, recall stops locally with `checkpoint_context`. Select a model with a larger context or shorten the live input. The checkpoint remains available.

## Upgrading from 1.4.0

If compact failed with `checkpoint_authority`, update the plugin or proxy and retry in the same thread. Keep the existing archive and settings. Version 1.5.0 replaces the fixed 128 KiB and 32 KiB recall limits with a model-aware token budget.

## Upgrading from 1.3

Existing v1 checkpoint files are retained. If you need to resume a thread that uses one, enable legacy adoption only against the archive you own. Use `--legacy-checkpoints` on the standalone proxy or `"legacyCheckpoints": true` in the Magpie plugin options. The first adoption claims that legacy thread for the current owner scope. Run compact again after resuming to create a v2 reference. An existing selection of Magpie's local checkpoint model stays available on upgrade. Use the proxy if your policy requires zero upstream compaction even when that model is unavailable.

Version 1.2 used `~/.config/verbatim-archive/proxy/` for standalone data. Use `--data-directory` to continue working from that location. Current turn-packing snapshots can be moved together with their state directory.

## Verification

Tests use temporary data roots, synthetic histories and a local Responses server. They cover turn packing, encrypted reasoning, archive recovery, stream forwarding, local compaction, model budgets, checkpoint recall, cleanup, the Codex configuration preview and reproducible packaging. See the [changelog](CHANGELOG.md) for checks on previous releases.

[Report a bug](https://github.com/minhtrii31/verbatim-archive/issues/new/choose)
