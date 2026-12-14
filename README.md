<p align="center">
  <img src="assets/verbatim-archive.png" alt="Verbatim Archive for Codex and Magpie">
</p>

Verbatim Archive stores the Codex records it receives locally and packs older history to reduce the number of native assistant runs sent to Xingchi or OmniRouter. The standalone proxy also creates and recalls local checkpoints.

[Website](https://minhtrii31.github.io/verbatim-archive/) · [Changelog](CHANGELOG.md) · [Release ZIP](https://github.com/minhtrii31/verbatim-archive/archive/refs/tags/v1.5.1.zip) · [MIT license](LICENSE)

## Install in Magpie

In **Plugins → Discover**, install this package.

```text
github:minhtrii31/verbatim-archive#v1.5.1
```

Turn archiving is configured automatically for direct Responses models with provider IDs `xingchi`, `xingchiapi`, `omnirouter`, `omniai`, and `omni-gpt`. Short probes such as Fingerprint work without a session ID. Route groups, bare model IDs, and providers selected only after failover are outside the default turn-packing policy.

Fresh installs leave **Compaction model** alone. For strict local-only Codex compaction, put the proxy in front of your provider or Magpie as shown below. If you prefer Magpie-managed compaction and accept that Magpie may fall back to the original provider, run `node runtime/manage.mjs setup --allow-magpie-fallback` and use **Magpie** as the provider's compaction mode. A custom Compaction model choice is kept and can be changed manually. If the setup command cannot locate Magpie, set `MAGPIE_BINARY` to its executable.

## Standalone Codex proxy

Extract the [release ZIP](https://github.com/minhtrii31/verbatim-archive/archive/refs/tags/v1.5.1.zip). Install Node.js 20 or newer. JSON and gzip are supported on Node 20. For incoming zstd requests, use a supported LTS release of Node.js 22.15 or newer.

Set `VERBATIM_PROXY_TOKEN` to a random local token, for example one generated with `openssl rand -hex 32`. Set `VERBATIM_UPSTREAM_API_KEY` to the provider API key on the proxy process.

```sh
node runtime/codex-proxy.mjs --provider xingchi --upstream https://api.xingchiapi.com/v1
```

For OmniRouter, select `--provider omnirouter` and your account's Responses base URL. Alternatively, use the same proxy in front of your local Magpie instance to keep its existing keys and routing. Set `VERBATIM_UPSTREAM_API_KEY` to your Magpie gateway credential. On a default local-only Magpie gateway the local bearer value `magpie` is accepted. Leave the Verbatim Archive plugin enabled for turn packing in this mode.

```sh
node runtime/codex-proxy.mjs --provider magpie --upstream http://127.0.0.1:3425/v1 --pack-at-gateway
```

Point Codex at the proxy in `~/.codex/config.toml` or in a Codex profile. With Magpie as the upstream, use its qualified model name such as `xingchi/gpt-6.1-sol` instead of the bare name.

```toml
model = "gpt-6.1-sol"
model_provider = "verbatim_xingchi"

[model_providers.verbatim_xingchi]
name = "Verbatim Archive (Xingchi)"
base_url = "http://127.0.0.1:7389/v1"
env_key = "VERBATIM_PROXY_TOKEN"
wire_api = "responses"
supports_websockets = false
```

Launch Codex with the same `VERBATIM_PROXY_TOKEN`. Keep the proxy scope and archive location stable when resuming a thread. Requests to `/responses/compact` and supported Codex compaction requests over `/responses` are handled locally, including when Magpie is the ordinary chat upstream. A failure to save the checkpoint is returned to Codex. The proxy requires full input history for compaction.

## Storage and removal

Both modes default to **`~/.config/magpie/verbatim-archive/`**. When `XDG_CONFIG_HOME` is set, it replaces `~/.config`. Checkpoints live under `checkpoints/`. Turn-packing state and checkpoints are JSON files and can include prompts, tool output, and attachments. Keep the archive folder private.

The proxy and Magpie plugin save the records they receive. Magpie or Codex may already have transformed or trimmed input. After compact, selective recall sends relevant recent or matching text records to the ordinary chat provider within a bounded payload. Turn packing targets assistant-run count. The model's context window still applies.

```sh
node runtime/manage.mjs status --verify
node runtime/manage.mjs status --directory /absolute/path/to/archive --verify
node runtime/manage.mjs uninstall
```

The managed uninstall removes the Magpie plugin, releases its Compaction model setting, and restores competing plugins it previously disabled through the source installer. Use it for settings cleanup when removing Verbatim Archive. It keeps archive data by default. Finish pending requests and stop any proxy before explicitly adding `--purge` to delete the shared default data folder. Add `--proxy-only` for a standalone-only installation. Remove custom or legacy archive directories separately after finishing threads that depend on them. Remove the standalone proxy entry from Codex if you added it.

## Upgrading from 1.5.0

Version 1.5.1 fixes a sudden jump in prompt size when older turns contain encrypted reasoning. Packed text keeps reasoning summaries and leaves the encrypted bytes in the original local snapshot. Recent native reasoning stays intact.

Update the [Magpie plugin](#install-in-magpie) or restart the [standalone proxy](#standalone-codex-proxy) with the new bundle. If you use `--pack-at-gateway`, update the plugin in Magpie. Keep your archive, credentials and settings. Existing snapshots and checkpoints work without migration.

If Codex reported a full context window during packing, check the last completed tool results and retry in the same thread. If the remaining history still exceeds the model's limit, run `/compact` and continue. See the [changelog](CHANGELOG.md) for the scope of the fix.

## Upgrading from 1.4.1

Version 1.5.0 chooses recall capacity from the active model instead of a fixed byte limit. It reads model context metadata from the local Codex catalog or an ordinary provider `/models` response. You can set an explicit override in Magpie plugin options with `"modelContextWindows": {"provider/model": 400000}` or pass `--model-window provider/model=400000` to the standalone proxy. Existing v2 checkpoints remain compatible. Update the plugin or proxy and retry in the same thread.

Each recall checks overrides first, then model lists already received by the standalone proxy, then `magpie-desktop-models.json` and `models_cache.json` in `CODEX_HOME` (default `~/.codex`). Within a source, the provider-qualified ID takes priority. The fallback window is 128,000 tokens. Set an override if your actual limit differs.

The plugin estimates serialized input locally using `o200k_base`. It leaves at least 5% free and reserves `max_output_tokens` or 10% of the window for output. Current input, tools and required instructions take priority. Selected history can use up to 10% of the remaining space. Large models can recall more history and increase input costs. Provider tokenization, attachments and routing changes can affect the actual count.

If the estimated required input exceeds the budget, recall stops locally with `checkpoint_context`. Select a model with a larger context or shorten the live input. The checkpoint remains available.

## Upgrading from 1.4.0

If compact failed with `checkpoint_authority`, update the plugin or proxy and retry in the same thread. Keep the existing archive and settings. Version 1.5.0 replaces the fixed 128 KiB and 32 KiB recall limits with a model-aware token budget.

## Upgrading from 1.3

Existing v1 checkpoint files are retained. If you need to resume a thread that uses one, enable legacy adoption only against the archive you own. Use `--legacy-checkpoints` on the standalone proxy or `"legacyCheckpoints": true` in the Magpie plugin options. The first adoption claims that legacy thread for the current owner scope. Run compact again after resuming to create a v2 reference. An existing selection of Magpie's local checkpoint model stays available on upgrade. Use the proxy if your policy requires zero upstream compaction even when that model is unavailable.

Version 1.2 used `~/.config/verbatim-archive/proxy/` for standalone data. Use `--data-directory` to continue working from that location. Current turn-packing snapshots can be moved together with their state directory.

## Verification

All 42 tests passed on Node.js 20.20.2 and 26.15.0. The release bundle was checked on macOS with Magpie 0.1.6464 and Codex CLI 0.177.4. Tests use temporary data roots, synthetic histories and a local Responses server. They cover turn packing, encrypted reasoning, archive recovery, stream forwarding, local compaction, model budgets, checkpoint recall and cleanup.

[Report a bug](https://github.com/minhtrii31/verbatim-archive/issues/new/choose)
