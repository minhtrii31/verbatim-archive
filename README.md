<p align="center">
  <img src="assets/verbatim-archive.png" alt="Verbatim Archive for Codex and Magpie">
</p>

Verbatim Archive saves Codex history verbatim on this machine. It packs older Responses items to reduce the number of native assistant runs on Xingchi and OmniRouter. During Codex compaction, it creates a local checkpoint without a model call. Later chat turns can recover relevant original records from that checkpoint.

## Install in Magpie

In **Plugins → Discover**, install this package.

```text
github:minhtrii31/verbatim-archive#v1.3.0
```

With a provider already configured, the plugin enables archiving and selects **Verbatim Archive (on this machine) / Local checkpoint** for Codex compaction if the setting is at its default. There is no separate proxy or provider sign-in. If you previously set a Compaction model, Magpie keeps that choice. Use the Verbatim Archive checkpoint model for local compaction and set **Compaction** to **Magpie** for the provider. The **Native** setting asks the upstream provider to compact. This integration uses Magpie-managed Codex compaction and was tested on Magpie 0.1.6305. Magpie's separate ChatGPT and native-provider compaction routes require their own configuration.

If automatic setup cannot find the Magpie CLI, set `MAGPIE_BINARY` to its executable and run `node runtime/manage.mjs setup` from the [release ZIP](https://github.com/minhtrii31/verbatim-archive/archive/refs/tags/v1.3.0.zip). For local compaction to stay on this machine, the local checkpoint model must remain available to Codex. In a shared Magpie gateway, callers excluded from that model can fall back to their usual provider.

## Standalone proxy for Codex

Extract the [release ZIP](https://github.com/minhtrii31/verbatim-archive/archive/refs/tags/v1.3.0.zip) and use Node.js 20 or newer. Set these environment variables in the proxy's shell.

| Variable | Value |
| --- | --- |
| `VERBATIM_UPSTREAM_API_KEY` | Your Xingchi or OmniRouter key |
| `VERBATIM_PROXY_TOKEN` | A random local token, generated with a command such as `openssl rand -hex 32` |

Start the proxy. For OmniRouter, use its Responses base URL and `--provider omnirouter`.

```sh
node runtime/codex-proxy.mjs --provider xingchi --upstream https://api.xingchiapi.com/v1
```

Point Codex at the proxy in `~/.codex/config.toml` or in a Codex profile.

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

Launch Codex with the same `VERBATIM_PROXY_TOKEN`. Keep the same provider ID and archive path when resuming a thread. The proxy handles `/responses/compact`, Responses compaction triggers and Codex's summary requests locally. Ordinary chat still goes to your configured provider. Requests with only server-side history references cannot be archived.

## Storage and removal

Both modes use **`~/.config/magpie/verbatim-archive/`** by default. When `XDG_CONFIG_HOME` is set, it replaces `~/.config`. Checkpoint files are under `checkpoints/`, grouped by thread. Archives can contain prompts, tool inputs, tool outputs and attachments. Keep the folder private. Use the same folder for both modes if you override the default.

After compaction, the checkpoint points to original records on this machine. Subsequent requests recall up to 32 KiB of recent or relevant text records. The complete available history stays on disk, including original attachments. Recalled text travels with ordinary chat and can be read by the configured provider. The archive does not extend a model's context window.

Finish any requests and stop the standalone proxy before removing archive data. From the extracted release, run the following to remove the Magpie plugin, restore the managed Compaction model setting and retain the archive. Use this command in place of Magpie's generic Remove action when you want settings cleanup too.

```sh
node runtime/manage.mjs uninstall
```

Add `--purge` to permanently delete the shared default data folder. Add `--proxy-only` for a proxy-only setup. Threads that use a local checkpoint need the saved archive to restore it. Keep a copy of the folder if you might resume those threads. Delete the extracted release folder and remove the standalone proxy provider from your Codex config if you added it.

Version 1.2 stored standalone proxy data under `~/.config/verbatim-archive/proxy/`. If you still use an archive there, start 1.3 with `--data-directory` pointing at that path until you finish those threads. The uninstall command purges the default directory. Remove a custom or legacy archive separately when you are ready to delete its history.

## Verification

Magpie 0.1.6305 and Codex CLI 0.177.3 were tested with isolated configuration and a loopback fixture. The checks covered installation, compact with zero upstream inference calls, recall on the next turn in the same thread and Magpie cleanup.

[Report a bug](https://github.com/minhtrii31/verbatim-archive/issues/new/choose) · [MIT license](LICENSE)
