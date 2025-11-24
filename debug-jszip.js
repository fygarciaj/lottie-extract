try {
  global.self = global;
  require('./lib/jszip-fixed.js');
  console.log('Success');
} catch (e) {
  console.error(e);
}
