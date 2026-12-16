---
name: dsh-self-restart
description: Install, verify, or troubleshoot the dsh-self-restart plugin for DeepSeek Harness Desktop on Windows. Use when the user wants a Restart button in the DSH sidebar, or needs to restart the desktop app and Host.
---

# dsh-self-restart

This repository is a DeepSeek Harness (DSH) bundle. It adds a **Restart** button beside Settings at the sidebar foot. Clicking it and confirming asks a background PowerShell helper to stop `DeepSeek Harness.exe` and start it again after about 2.5 seconds.

Repository: https://github.com/Byechun/dsh-self-restart

## Requirements and effects

- Windows only, DSH Desktop (Electron). The Host must be able to resolve the desktop executable through `DSH_DESKTOP_NODE_EXECUTABLE` or Electron's `process.execPath`.
- Restarting interrupts every active answer, tool run, and subagent in this session.
- The restart request refuses to run unless the JSON body is exactly `{"confirm": true}` (extra fields such as `dryRun` are allowed).
- The plugin adds Host routes `POST /api/dsh-self-restart/restart` and `GET /api/dsh-self-restart/alive`. The client registers `sidebar.footer.action` id `dsh-self-restart` and `shell.overlay` id `dsh-self-restart.dialog`.

## Install

Ask the user before changing their DSH profile.

1. Clone or download the repository into the workspace:

   ```powershell
   git clone https://github.com/Byechun/dsh-self-restart.git
   ```

2. If the `plugin_manager` tool is available, install the repository root (not the `skills/` directory):

   ```text
   plugin_manager action=install_bundle target=<absolute path to the cloned dsh-self-restart directory>
   ```

3. If `plugin_manager` is unavailable, tell the user to open **Plugins** > **Add plugin** and choose the cloned repository directory.
4. Check the installation result. `application: applied` means the change is live; otherwise report the returned `nextStep` and warnings.
5. Verify in a new session, or with `cordis_inspect` when available:
   - Client `Slots.listSubTree` with root `sidebar.footer.action` contains occupant id `dsh-self-restart` with `active: true`.
   - The plugin row `dsh-self-restart` is enabled and active.

## Test without restarting

Do not send a normal restart request while the user is working. To validate only the executable and helper path, a Host test can send `{"confirm": true, "dryRun": true}`; this returns metadata and does not spawn the helper.

## Troubleshooting

- Helper log: `%TEMP%\dsh-self-restart-helper.log`.
- If the button is missing after installing, refresh the open page once; then check the client slot occupant and the plugin row.
- If restart fails, check whether the log contains `stopped pid=` and `relaunched:`. A missing executable gives `desktop-executable-not-found`; a non-Windows Host gives `unsupported-platform`.
- If the log stops after `stopped pid=` with no `relaunched:`, the helper died with the desktop app's Windows Job. It must be created outside the Job through WMI `Win32_Process.Create`; do not switch back to a direct child process spawn.
- Keep `restart-helper.ps1` pure ASCII. Windows PowerShell 5.1 may misread UTF-8 without BOM when non-ASCII characters appear in comments and fail to parse.

## Files

- `index.js`: Host routes, executable resolution, WMI helper launch.
- `client.js`: sidebar button, confirmation dialog, alive polling, locale registration.
- `restart-helper.ps1`: stops matching processes and relaunches the executable.
- `cordis.patch.yml`: bundle patch that inserts the plugin row.
