const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const MARKER_START = '/* === TRAY KILLER PATCH START ===';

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

function findCoreEntries(root) {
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

function loadPatchSource() {
  const patchPath = path.join(__dirname, 'tray-killer-patch.js');
  if (!fs.existsSync(patchPath)) {
    console.error('File not found: tray-killer-patch.js next to install.js. Please place it in the same folder.');
    process.exit(1);
  }
  return fs.readFileSync(patchPath, 'utf8');
}

function patchFile(entryPath, patchSource) {
  const original = fs.readFileSync(entryPath, 'utf8');

  if (original.includes(MARKER_START)) {
    console.log(`  Already patched, skipping: ${entryPath}`);
    return false;
  }

  const backupPath = entryPath + '.bak';
  if (!fs.existsSync(backupPath)) {
    fs.writeFileSync(backupPath, original, 'utf8');
    console.log(`  Backup created: ${backupPath}`);
  } else {
    console.log(`  Backup already exists (not overwriting): ${backupPath}`);
  }

  const patched = patchSource + '\n' + original;
  fs.writeFileSync(entryPath, patched, 'utf8');
  console.log(`  Patch inserted: ${entryPath}`);
  return true;
}

function killDiscordProcesses() {
  const platform = process.platform;
  try {
    if (platform === 'win32') {
      execSync('taskkill /F /IM Discord.exe /T', { stdio: 'ignore' });
      execSync('taskkill /F /IM DiscordPTB.exe /T', { stdio: 'ignore' });
      execSync('taskkill /F /IM DiscordCanary.exe /T', { stdio: 'ignore' });
    } else if (platform === 'darwin' || platform === 'linux') {
      execSync('pkill -f Discord', { stdio: 'ignore' });
    }
    console.log('Discord processes stopped. Please restart the client.');
  } catch {
    console.log('Failed to automatically stop Discord (it might not be running). Please close it manually and reopen.');
  }
}

function main() {
  const args = process.argv.slice(2);
  const shouldKill = args.includes('--kill');

  const roots = candidateRoots();
  if (roots.length === 0) {
    console.log('Discord installation not found automatically. Please specify the path manually.');
    process.exit(1);
  }

  let entries = [];
  for (const r of roots) entries = entries.concat(findCoreEntries(r));

  if (entries.length === 0) {
    console.log('Core index.js not found. If you are using Flatpak/AppImage — the directory structure might be different,');
    console.log('please search manually for discord_desktop_core/index.js inside the unpacked application.');
    process.exit(1);
  }

  console.log(`Found entry points: ${entries.length}`);
  const patchSource = loadPatchSource();

  let anyPatched = false;
  for (const entry of entries) {
    console.log(`\n${entry}`);
    if (patchFile(entry, patchSource)) anyPatched = true;
  }

  if (anyPatched && shouldKill) {
    console.log('\nStopping Discord...');
    killDiscordProcesses();
  } else if (anyPatched) {
    console.log('\nDone. Close Discord completely (including any background processes) and restart it.');
    console.log('Alternatively, run this script with the --kill flag to do this automatically.');
  } else {
    console.log('\nAll found copies have already been patched.');
  }
}

main();
