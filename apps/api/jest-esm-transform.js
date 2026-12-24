const crypto = require('node:crypto');
const ts = require('typescript');

const TRANSFORM_VERSION = '3';

module.exports = {
  getCacheKey(sourceText, sourcePath) {
    return crypto
      .createHash('sha1')
      .update(TRANSFORM_VERSION)
      .update(sourcePath)
      .update(sourceText)
      .digest('hex');
  },
  process(sourceText, sourcePath) {
    const patched = sourceText
      .replace(/\bconst\s+require\s*=\s*createRequire\s*\(\s*import\.meta\.url\s*\)\s*;/g, '')
      .replace(/\bimport\.meta\.url\b/g, "require('node:url').pathToFileURL(__filename).href");
    const result = ts.transpileModule(patched, {
      fileName: sourcePath,
      compilerOptions: {
        allowJs: true,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        sourceMap: false,
      },
    });
    return { code: result.outputText };
  },
};
