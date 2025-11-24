const fs = require('fs');
const path = require('path');

const srcPath = path.join(__dirname, 'lib/jszip.min.js');
const destPath = path.join(__dirname, 'lib/jszip-fixed.js');

try {
  const content = fs.readFileSync(srcPath, 'utf8');

  // This is the UMD wrapper start pattern in the minified file
  const headerStart =
    '!function(e){if("object"==typeof exports&&"undefined"!=typeof module)module.exports=e();else if("function"==typeof define&&define.amd)define([],e);else{("undefined"!=typeof window?window:"undefined"!=typeof global?global:"undefined"!=typeof self?self:this).JSZip=e()}}(';

  // We replace it with a simple assignment to self.JSZip
  // We keep the function(e)... structure but simplify the execution
  // The original is !function(e){...}(factory)
  // We change to self.JSZip = (function(e){return e()})(factory)
  const newHeader = 'self.JSZip = (function(e){return e()})(';

  if (content.includes(headerStart)) {
    const newContent = content.replace(headerStart, newHeader);
    fs.writeFileSync(destPath, newContent);
    console.log(
      'Successfully created lib/jszip-fixed.js with corrected header.'
    );
  } else {
    console.error('Could not find the expected UMD header in jszip.min.js');
    // Fallback: try to find a shorter unique substring if the exact match fails due to whitespace differences
    const shortHeader = '!function(e){if("object"==typeof exports';
    if (content.includes(shortHeader)) {
      console.log('Found partial match, attempting regex replacement...');
      // Regex to match the UMD wrapper start
      const regex = /!function\(e\)\{if\("object"==typeof exports.*?\}\}\(/;
      const newContent = content.replace(regex, newHeader);
      fs.writeFileSync(destPath, newContent);
      console.log('Successfully created lib/jszip-fixed.js using regex.');
    } else {
      console.log('Header really not found.');
    }
  }
} catch (err) {
  console.error('Error:', err);
}
