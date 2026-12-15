// Run the two independent apps in parallel without a package publishing toolchain.
const {spawn} = require('child_process')
const path = require('path')
const task = process.argv[2]
const posix = process.platform !== 'win32'
const children = new Set()

function stop (code, signal = 'SIGTERM') {
  process.exitCode = code
  for (const child of children) {
    if (!child.pid) continue
    try {
      // Include the shell and dev server that npm starts in its process group.
      if (posix) process.kill(-child.pid, signal)
      else child.kill(signal)
    } catch (error) {
      if (error.code !== 'ESRCH') throw error
    }
  }
}

for (const app of ['web', 'studio']) {
  const child = spawn(process.execPath, [process.env.npm_execpath, 'run', task], {
    cwd: path.join(__dirname, '..', app),
    detached: posix,
    stdio: 'inherit'
  })
  children.add(child)
  child.on('error', error => {
    console.error(app, error.message)
    children.delete(child)
    stop(1)
  })
  child.on('exit', code => {
    children.delete(child)
    if (code !== 0 && !process.exitCode) stop(code || 1)
  })
}

process.on('SIGINT', () => stop(130, 'SIGINT'))
process.on('SIGTERM', () => stop(143))
