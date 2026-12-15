// GHSA-5qxq-cgm8-6j7r also affects copies bundled inside optional dependencies.
const fs = require('fs')

function check (packages, location, nested) {
  for (const [name, pkg] of Object.entries(packages)) {
    const path = location + '/' + name
    if (name === 'tar' || /(^|\/)node_modules\/tar$/.test(name) || pkg.name === 'tar') {
      const major = Number((pkg.version || '').split('.')[0])
      if (!Number.isInteger(major) || major < 8 || /^8\.0\.0-/.test(pkg.version)) {
        console.error(path + ' contains vulnerable tar@' + pkg.version)
        process.exitCode = 1
      }
    }
    if (nested && pkg.dependencies) check(pkg.dependencies, path, true)
  }
}

for (const file of ['package-lock.json', 'studio/package-lock.json', 'web/package-lock.json']) {
  const lock = JSON.parse(fs.readFileSync(file, 'utf8'))
  check(lock.packages || lock.dependencies, file, !lock.packages)
}
