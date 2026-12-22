# Changelog

## v1.6.1 · 2026-12-23

- Recognize official GitHub installs even if Magpie's dependency metadata changes or disappears. Remember local registrations during setup so a moved directory can still be uninstalled.
- Sign out the local checkpoint provider before disabling the plugin. If sign-out fails, keep the registration and explain how to retry.
- Verify plugin removal before deleting the archive. Ambiguous registrations and failed removals preserve data. A proxy-only purge now stops when the Magpie plugin is still registered.

## v1.6.0 · 2026-12-23

### Upgrade from 1.5.1

- Keep the archive directory, provider ID, upstream URL and both credentials stable. Back up the store while writers are stopped. Existing v1 packing snapshots and v2 checkpoints remain readable. No destructive migration runs at startup.
- The standalone CLI now starts in Strict mode by default. Providers must return a matching model ID or an explicitly configured alias. A missing ID fails verification. The embedded API retains Warn as its compatibility default. Review the active mode when reusing saved dashboard settings.
- The proxy blocks Luna and explicit fallback directives. The Magpie plugin can check outgoing requests on managed routes. The host or a separate gateway can still route internally. Use the standalone proxy directly for response verification.
- Identified standalone requests are saved locally before context preparation. These unencrypted files can include prompts, tools, attachments and secrets. Plan disk space for growing history and preserve backups. There is no automatic archive deletion.

### Context, transport and management

- Measure model-specific input budgets before and after packing, retain safe tool boundaries, and reject oversized requests locally. Preserve explicit top-level instructions across v2 compact and recall. Select checkpoint history by paths, identifiers, corrections and task state.
- Validate model metadata in JSON, headers and SSE. Bound verification buffers, reject inconsistent streams and hold completion until the stream ends. Apply concurrency limits, shared cooldown and circuit breakers. Retry is off by default. Ambiguous POST failures are never automatically replayed.
- Add an opt-in loopback dashboard with model, archive, usage, context and traffic views. Usage persistence and outbound redaction are disabled by default. Usage prices are user-supplied estimates.
- Add offline doctor, verified backup and restore, and exclusive recovery of saved original requests. Check for corrupt or linked archive files and broken dependencies.
- Extra storage, verification and token counting increase processing time on synthetic workloads. Packing can increase estimated token counts. No claim of provider cache or billing savings is made.

### Packaging

- Preview Codex settings with `--print-codex-config <model>` on the proxy CLI. The preview uses the selected provider and port without reading credentials, starting a server or writing a config file.
- Include per-file SHA-256 checksums in new bundles. Source builds can also produce a deterministic ZIP and compare a downloaded package with a fresh build.

## v1.5.1 · 2026-12-15

### Fix for sudden context overflow during turn packing

Codex could report “ran out of room in the model's context window” immediately after the first packed turn or when reusing a packed history. Older versions copied encrypted reasoning into a user message as JSON. The provider could then count a large block of ciphertext as ordinary prompt text, even when the previous request had ample room.

- The Magpie plugin and standalone Codex proxy now omit the `encrypted_content` string from historical `reasoning` items when converting them to text. This applies to new archives and previously saved packing boundaries, including after a restart.
- Reasoning summaries, conversation text, tool calls and results, media attachments and native checkpoint items retain their existing handling. Recent reasoning items keep their encrypted content in the native request format.
- The local snapshot retains the complete source input and original request. Round-trip validation restores omitted strings from the corresponding source positions before comparing SHA-256 digests. Full recovery of those strings requires the local snapshot.

### Upgrading and recovery

- Update the Magpie plugin to `github:minhtrii31/verbatim-archive#v1.5.1` or restart the standalone proxy with the v1.5.1 bundle. When using `--pack-at-gateway`, update the plugin at the gateway. Keep the existing archive directory, credentials and settings. No migration or reindexing is required.
- Retry the failed turn in the same thread. If the remaining history still exceeds the model's context window, use `/compact` before retrying. Check the latest tool results first to avoid repeating completed work.
- The default packing threshold remains 80 assistant runs, with a target of 15 recent native runs and a hard limit of 100. Turn packing still has no general input token cap. The model's context limit and the v1.5.0 checkpoint recall budget still apply.

### Verification

All 42 tests passed on Node.js 20.20.2 and 26.15.0. The new regression tests cover historical and recent reasoning, records without IDs, original snapshot recovery, mixed tool output, native checkpoints and reuse across a proxy restart. The release bundle passed isolated checks with Magpie 0.1.6464 and Codex CLI 0.177.4 against a local Responses server. Token savings depend on the conversation and provider.

## v1.5.0 · 2026-12-14

- Replace fixed checkpoint recall byte limits with a per-model token budget. The active model's context window comes from explicit plugin or proxy overrides, the provider's `/models` response, or the local Codex model catalog.
- Reserve the requested output allowance, use the provider's effective context percentage when available, and keep headroom for the next request. Unknown models use a conservative 128,000-token fallback.
- Keep complete system and developer records required by the live input. Deduplicate exact instruction copies and supersede only complete command-session status records. History selection is token-counted and keeps tool call groups together.
- Refresh the model catalog without probing during compaction. A model with insufficient room returns a local `checkpoint_context` error while leaving the checkpoint intact.
- Bundle the tokenizer into release runtime files so the standalone proxy works directly from the release archive.

## v1.4.1 · 2026-12-14

- Fix HTTP 409 (`checkpoint_authority`) when archived instructions exceed 32 KiB. Local compaction and recall now allow 128 KiB of system and developer records, with a separate 32 KiB for selected conversation records.
- Keep the latest copy of each instruction per role. When the same role and text are present in the current input, recall skips the archived copy.
- Errors above the instruction limit report the required minimum and the limit in bytes. Existing v2 checkpoints remain compatible. Retry compact after updating.
- Retry transient directory removal failures during explicit `uninstall --purge` when a pending Magpie setup callback creates a temporary lock.

## v1.4.0 · 2026-12-12

This release addresses the v1.3.0 audit across Magpie turn archiving, standalone Codex proxying, checkpoint recovery, storage, and installation.

### Upgrade and compatibility

- Fresh Magpie installations configure turn archiving automatically. They leave Codex's Compaction model selection alone. An existing selection of the Verbatim Archive model stays usable during migration.
- The standalone proxy owns the local-only compaction boundary. Run it directly against a Responses provider, or run it in front of a loopback Magpie gateway with `--pack-at-gateway`. The latter keeps Magpie as the ordinary chat gateway. Codex must send its requests to the proxy for this guarantee.
- Magpie-managed compaction remains available as an explicit opt-in through `manage.mjs setup --allow-magpie-fallback`. Magpie can use the conversation's original provider if the checkpoint model becomes unavailable or is disallowed. This behavior belongs to the Magpie host.
- Newly created checkpoints use the v2 format. Existing v1 files remain on disk. For a trusted single-owner archive, explicitly allow adoption with `--legacy-checkpoints` on the proxy or `legacyCheckpoints: true` in Magpie plugin options. The first successful adoption claims that legacy thread for one owner scope. Compact once more to write a v2 reference.
- The proxy continues to support JSON and gzip on Node.js 20. Use Node.js 22.15 or newer on the supported LTS lines for incoming zstd requests.
- Keep the proxy token, upstream key, provider ID, upstream URL, and archive directory stable when resuming a proxy v2 checkpoint. Magpie v2 checkpoints are scoped to the installation's guard token.

### Request handling and turn packing

- **A02 · Stateless clients.** One-shot Responses requests and Fingerprint-style probes work without a session ID. Requests that need archive state, packing, or checkpoint recall still require a stable identity.
- **A03 · Compaction detection.** The proxy prioritizes the compact endpoint, structured triggers, and Codex metadata. Prompt-only compatibility is restricted to the known Codex prompt and client identity. A user quoting ordinary compaction terms is sent to the model as chat. Text checkpoint markers are accepted only in the Codex summary envelope with a valid digest.
- **A11 · Tool and media records.** Native media extraction is limited to actual multipart content or tool output arrays. Ordinary nested tool JSON stays in the archive. Deferred tool declarations remain native. If an open tool or a reference limits how much history can be packed, the request may retain more recent native runs within the configured hard limit.
- **A12 · Input trust.** The packer treats client-supplied archive-shaped messages as literal user records. A nested role in a quoted carrier never becomes a native instruction during packing.
- **A13 · Fast path.** Short requests skip archive state and lock creation. Reused packing boundaries are read and verified without taking a write lock. Ordinary SSE remains a streaming pass-through. Provider-side blank events and upstream response latency can still appear in Codex.

### Local checkpoints

- **A01 · Local-only routing.** The proxy resolves compaction before forwarding any request and sends an error if the checkpoint cannot be saved. It never forwards a compact request to its configured upstream. The Magpie extension leaves selection unchanged by default and exposes the host's fallback behavior in setup and documentation.
- **A04 · Validation before success.** V2 checkpoints refer to verified, immutable history segments through a flat manifest. A missing or corrupt segment, incompatible native checkpoint, or exceeded capacity is rejected before Codex receives a replacement checkpoint. Tests cover more than 128 successive compactions.
- **A05 · Recall.** Historical system and developer records keep their native roles. Recall retains text alongside media, finds bounded excerpts of oversized matching records, and keeps selected tool records together. Opaque provider checkpoints and unresolved item references cause an explicit local error. Full archive history remains available on disk. The selected text sent in an ordinary chat turn is bounded and does not provide exhaustive recall.
- **A06 · Scope.** V2 checkpoint directories are separated by stable thread and installation or proxy scope. Independent proxy credentials cannot open the same v2 reference just by presenting its thread ID. Legacy adoption is explicit and single-owner.

### Storage, operations, and release

- **A07 · Lock recovery.** Publish a complete lock owner record atomically. Recover stale malformed and exited-owner locks, and retain a bounded wait for a live owner.
- **A08 · Relocation.** Resolve snapshots by verified digest inside the current state directory. Older state files with absolute paths remain readable after moving the archive and its snapshots together.
- **A09 · Verification.** The source and public tools report turn archives, checkpoint manifests and segments, and unreadable or invalid records. Verification returns a nonzero status for corruption and missing dependencies.
- **A10 · Independent features.** Disabling Magpie checkpoint integration still initializes the turn-archive guard. The plugin page reports turn archiving separately from the selected compact route.
- **A14 · Runtime support.** Document the Node.js requirement for zstd and retain explicit HTTP 415 for encodings that the runtime cannot decode.
- **A15 · Lifecycle.** The source installer and public manager share rollback logic for archive-managed compaction settings and competing plugins disabled by the source installer. Data is kept unless `--purge` is explicit. The data directory remains shared by default for Magpie and proxy.
- The public build now includes this changelog and the runtime version metadata. Regression coverage exercises the published bundle, Magpie host, Codex CLI, missing checkpoint dependencies, role separation, stateless probes, relocation, lock recovery and Node 20 proxy behavior.

## v1.3.0 · 2026-12-12

Added local checkpoint creation, selective history recall, a shared data directory, and a public manager for cleanup. The v1.4.0 notes explain the behavioral changes and migration requirements.

## v1.2.0 · 2026-12-12

Added the standalone Codex Responses proxy with a loopback listener, archive-backed turn packing, and HTTP/SSE forwarding.
