# Restart app

Adds a **Restart** button at the bottom of the sidebar next to Settings; in the narrow rail it shows only the icon.

Clicking it opens a confirmation dialog. Once confirmed, a background PowerShell helper waits briefly, ends the current DeepSeek Harness processes and launches the desktop app again; the app and Host then reopen.

- Requires the desktop app (Windows Electron).
- Restarting interrupts any answer or task in progress — save what you need first.
- The helper script is `restart-helper.ps1` in the plugin directory; its log defaults to `%TEMP%\dsh-self-restart-helper.log`.
