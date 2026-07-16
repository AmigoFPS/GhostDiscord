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

function findCoreEntry(root) {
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
        if (e.name.includes('discord_desktop_core')) {
          const idx = path.join(full, 'discord_desktop_core', 'index.js');
          if (fs.existsSync(idx)) results.push(idx);
        }
        walk(full, depth + 1);
      }
    }
  }
  walk(root, 0);
  return results;
}

const roots = candidateRoots();
if (roots.length === 0) {
  console.log('Discord was not found automatically. Specify the path manually and look for discord_desktop_core inside it.');
  process.exit(1);
}

console.log('Checking directories:', roots);

let found = [];
for (const r of roots) {
  found = found.concat(findCoreEntry(r));
}

if (found.length === 0) {
  console.log('\nCore index.js not found. If you are using Flatpak/AppImage — the directory structure might be different,');
  console.log('please search manually for discord_desktop_core/index.js inside the unpacked application.');
} else {
  console.log('\nFound entry points (edited directly, WITHOUT unpacking app.asar):');
  found.forEach((f) => console.log(' -', f));
}
