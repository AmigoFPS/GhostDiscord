# Hide Discord tray icon

This patches Discord so it never creates a tray icon.

No `app.asar` unpacking needed.

## Install

Put these files in the same folder:

* `install.js`
* `uninstall.js`
* `find-discord-entry.js`
* `tray-killer-patch.js`

Run:

```bash
node install.js --kill
```

The script will:

* find every installed Discord client (Stable/PTB/Canary)
* create `index.js.bak` if it doesn't exist
* patch `discord_desktop_core/index.js`
* close Discord (`--kill`), so you can just open it again

Without `--kill`, restart Discord manually (fully exit it, not just close the window).

## Uninstall

```bash
node uninstall.js
```

Restores the original files from the backup.

## Manual install

```bash
node find-discord-entry.js
```

Find the `discord_desktop_core/index.js` file, make a backup, then paste the contents of `tray-killer-patch.js` at the very top of the file.

Restart Discord.

## Updates

Discord updates replace the patched file.

Just run:

```bash
node install.js --kill
```

again after updating. Already patched files are skipped.

## Notes

This modifies the official Discord client. Use it at your own risk.
