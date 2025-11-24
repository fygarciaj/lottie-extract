const fs = require('fs-extra');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const filesToCopy = [
  'manifest.json',
  'background.js',
  'content.js',
  'injected.js',
  'sidebar',
  'popup',
  'lib',
  'icons',
];

async function copyFile(file) {
  const src = path.join(rootDir, file);
  const dest = path.join(distDir, file);
  try {
    if (fs.existsSync(src)) {
      await fs.copy(src, dest);
      console.log(`🔄 Updated: ${file}`);
    }
  } catch (err) {
    console.error(`❌ Error copying ${file}:`, err);
  }
}

async function build() {
  console.log('🏗️  Initial build...');
  await fs.ensureDir(distDir);
  for (const file of filesToCopy) {
    await copyFile(file);
  }
  console.log('✅ Initial build complete. Watching for changes...');
}

function watch() {
  filesToCopy.forEach((file) => {
    const src = path.join(rootDir, file);
    if (!fs.existsSync(src)) return;

    // fs.watch is recursive for directories on macOS and Windows usually,
    // but node documentation says recursive option is only supported on macOS and Windows.
    // Since the user is on macOS, we can try recursive: true.

    fs.watch(src, { recursive: true }, (eventType, filename) => {
      if (filename) {
        // If it's a directory, we might want to copy the whole directory or just the changed file.
        // For simplicity, we copy the top-level item (folder or file) again.
        // Or we could try to be more granular.
        // Given the project size, copying the folder is probably fine.
        copyFile(file);
      }
    });
  });
}

(async () => {
  await build();
  watch();
})();
