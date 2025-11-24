const fs = require('fs-extra');
const path = require('path');
const archiver = require('archiver');

const rootDir = path.join(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const zipFile = path.join(rootDir, 'extension.zip');

async function build() {
  console.log('🏗️  Starting build...');

  // 1. Clean dist folder
  if (fs.existsSync(distDir)) {
    await fs.remove(distDir);
  }
  await fs.ensureDir(distDir);

  // 2. Copy files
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

  for (const file of filesToCopy) {
    const src = path.join(rootDir, file);
    const dest = path.join(distDir, file);
    if (fs.existsSync(src)) {
      await fs.copy(src, dest);
    } else {
      console.warn(`⚠️  Warning: ${file} not found.`);
    }
  }

  console.log('✅ Files copied to dist/');

  // 3. Create Zip
  const output = fs.createWriteStream(zipFile);
  const archive = archiver('zip', {
    zlib: { level: 9 }, // Sets the compression level.
  });

  output.on('close', function () {
    console.log(
      `📦 Extension packaged: ${zipFile} (${archive.pointer()} bytes)`
    );
  });

  archive.on('warning', function (err) {
    if (err.code === 'ENOENT') {
      console.warn(err);
    } else {
      throw err;
    }
  });

  archive.on('error', function (err) {
    throw err;
  });

  archive.pipe(output);
  archive.directory(distDir, false);
  await archive.finalize();
}

build().catch(console.error);
