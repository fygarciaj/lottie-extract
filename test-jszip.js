global.self = {};
try {
  require('./lib/jszip-fixed.js');
  if (global.self.JSZip) {
    console.log('JSZip loaded successfully into self.JSZip');
  } else {
    console.error('JSZip NOT loaded into self.JSZip');
    process.exit(1);
  }
} catch (e) {
  console.error('Syntax error or runtime error:', e);
  process.exit(1);
}
