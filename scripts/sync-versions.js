// Writes the version of each package from its package.json into src/version.ts.
//
// The published packages contain only lib/, so their code cannot import their
// own package.json at runtime. `yarn changeset:version` runs this script after
// it bumped the versions, and a test in each package fails when the two differ.
const fs = require('fs');
const path = require('path');

const PACKAGES = ['react-native-contentpass', 'react-native-contentpass-ui'];

for (const name of PACKAGES) {
  const packageDir = path.join(__dirname, '..', 'packages', name);
  const { version } = JSON.parse(
    fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8')
  );

  fs.writeFileSync(
    path.join(packageDir, 'src', 'version.ts'),
    `// Written by scripts/sync-versions.js from package.json. Do not edit.\nexport const VERSION = '${version}';\n`
  );
}
