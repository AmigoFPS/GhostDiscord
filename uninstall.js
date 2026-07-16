const fs = require('fs');
const path = require('path');
const os = require('os');

function candidateRoots() {
  const home = os.homedir();
  const platform = process.platform;
  const roots = [];

  if (platform === 'win32') {
    const local = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    roots.push(path.join(local, 'Discord'));
    roots.push(path.join(local, 'DiscordPTB'));
    roots.push(path.join(local, 'DiscordCanary'));
  } else if (platform === 'darwin') {
    roots.push('/Applications/Discord.app/Contents/Resources');
    roots.push('/Applications/Discord PTB.app/Contents/Resources');
    roots.push('/Applications/Discord Canary.app/Contents/Resources');
  } else {
    roots.push('/usr/share/discord');
    roots.push('/opt/discord');
    roots.push(path.join(home, '.var/app/com.discordapp.Discord/config'));
  }
  return roots.filter((r) => r && fs.existsSync(r));
}

function findBackups(root) {
  const results = [];
  function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(full, depth + 1);
      } else if (e.name === 'index.js.bak' && dir.includes('discord_desktop_core')) {
        results.push(full);
      }
    }
  }
  walk(root, 0);
  return results;
}

const roots = candidateRoots();
let backups = [];
for (const r of roots) backups = backups.concat(findBackups(r));

if (backups.length === 0) {
  console.log('No backups (.bak) found — nothing to restore.');
  process.exit(0);
}

for (const bak of backups) {
  const target = bak.replace(/\.bak$/, '');
  fs.copyFileSync(bak, target);
  fs.unlinkSync(bak);
  console.log(`Restored: ${target}`);
}

console.log('\nDone. Close Discord completely and restart it.');
