/**
 * Interactive code execution: keeps stdin open so input() / readline works.
 * Uses docker run -i (no -t) + piped stdio, or native child_process.spawn.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { promisify } = require('util');
const { execFile } = require('child_process');
const dockerRunner = require('./dockerRunner');
const dockerConfig = require('../config/docker');

const execFileAsync = promisify(execFile);

const INTERACTIVE_DOCKER_CMD = {
  Python: 'python -u main.py',
  JavaScript: 'node main.js',
  C: 'gcc -O2 -std=c11 main.c -o main && ./main',
  'C++': 'g++ -O2 -std=c++17 main.cpp -o main && ./main',
  Java: 'javac Main.java && java Main',
};

let pythonExeCache = null;

async function detectPython() {
  if (pythonExeCache) return pythonExeCache;
  for (const exe of ['python', 'python3']) {
    try {
      await execFileAsync(exe, ['--version'], { timeout: 2000 });
      pythonExeCache = exe;
      return exe;
    } catch { /* next */ }
  }
  pythonExeCache = 'python';
  return pythonExeCache;
}

/**
 * @param {object} opts
 * @param {string} opts.language
 * @param {string} opts.code
 * @param {function(Buffer|string)} opts.onStdout
 * @param {function(Buffer|string)} opts.onStderr
 * @param {function(number)} opts.onExit
 * @param {function(Error)} opts.onSpawnError
 * @param {'interactive'|'batch'} opts.mode — batch: write initialStdin then end stdin
 * @param {string} [opts.initialStdin]
 */
exports.createInteractiveSession = async (opts) => {
  const {
    language,
    code,
    onStdout,
    onStderr,
    onExit,
    onSpawnError,
    mode = 'interactive',
    initialStdin = '',
  } = opts;

  const config = dockerRunner.LANG_CONFIG[language];
  if (!config) {
    onSpawnError(new Error(`Language '${language}' is not supported.`));
    return null;
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thinkinlogic-i-'));
  const filePath = path.join(tempDir, config.fileName);
  fs.writeFileSync(filePath, code, 'utf8');

  const timeoutMs = Math.max(5000, (opts.timeLimitSeconds || 60) * 1000);
  const memoryMb = opts.memoryLimitMb || dockerConfig.limits.memoryMb;
  const cpu = dockerConfig.limits.cpu;
  const pidsLimit = dockerConfig.limits.pidsLimit;

  let child = null;
  let exitHandled = false;
  let outputBytes = 0;
  const maxOutputBytes = 2 * 1024 * 1024;

  const cleanupFs = () => {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch { /* ignore */ }
  };

  const handleExit = (code) => {
    if (exitHandled) return;
    exitHandled = true;
    clearTimeout(timer);
    cleanupFs();
    try {
      onExit(typeof code === 'number' ? code : 0);
    } catch { /* ignore */ }
  };

  const timer = setTimeout(() => {
    try {
      onStderr('\r\n[Process stopped: time limit exceeded]\r\n');
    } catch { /* ignore */ }
    try {
      if (child) child.kill('SIGKILL');
    } catch { /* ignore */ }
  }, timeoutMs);

  const kill = (reason) => {
    if (exitHandled || !child) return;
    if (reason) {
      try {
        onStderr(`\r\n[Process stopped: ${reason}]\r\n`);
      } catch { /* ignore */ }
    }
    try {
      child.kill('SIGKILL');
    } catch { /* ignore */ }
  };

  const useDocker = await dockerRunner.checkDocker();
  const image = dockerRunner.DOCKER_IMAGES[language];
  const dockerCmd = INTERACTIVE_DOCKER_CMD[language];

  try {
    if (useDocker && image && dockerCmd) {
      const dockerPath = dockerRunner.toDockerPath(tempDir);
      const args = [
        'run', '-i', '--rm',
        '--network', 'none',
        '--cpus', String(cpu),
        '-m', `${memoryMb}m`,
        '--pids-limit', String(pidsLimit),
        '--security-opt', 'no-new-privileges',
        '--cap-drop', 'ALL',
        '-v', `${dockerPath}:/workspace`,
        '-w', '/workspace',
        image,
        'sh', '-c', dockerCmd,
      ];
      child = spawn('docker', args, {
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });
    } else if (language === 'Python') {
      const py = await detectPython();
      child = spawn(py, ['-u', config.fileName], {
        cwd: tempDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, PYTHONUNBUFFERED: '1' },
        windowsHide: true,
      });
    } else if (language === 'JavaScript') {
      child = spawn('node', [config.fileName], {
        cwd: tempDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
      });
    } else {
      clearTimeout(timer);
      cleanupFs();
      onSpawnError(
        new Error(
          `Docker is required for ${language} interactive runs. Start Docker Desktop or use Python/JavaScript.`
        )
      );
      return null;
    }
  } catch (err) {
    clearTimeout(timer);
    cleanupFs();
    onSpawnError(err);
    return null;
  }

  child.stdout.on('data', (chunk) => {
    outputBytes += chunk.length;
    if (outputBytes > maxOutputBytes) {
      try {
        onStderr('\r\n[Process stopped: output limit exceeded]\r\n');
      } catch { /* ignore */ }
      kill();
      return;
    }
    onStdout(chunk);
  });

  child.stderr.on('data', (chunk) => {
    outputBytes += chunk.length;
    if (outputBytes > maxOutputBytes) {
      try {
        onStderr('\r\n[Process stopped: output limit exceeded]\r\n');
      } catch { /* ignore */ }
      kill();
      return;
    }
    onStderr(chunk);
  });

  child.on('error', (err) => {
    if (exitHandled) return;
    try {
      onStderr(`\r\n[Process error] ${err.message}\r\n`);
    } catch { /* ignore */ }
    handleExit(1);
  });

  child.on('close', (code, signal) => {
    if (typeof code === 'number') handleExit(code);
    else handleExit(signal ? 1 : 0);
  });

  if (mode === 'batch') {
    if (initialStdin != null && initialStdin !== '') {
      child.stdin.write(initialStdin, 'utf8');
    }
    child.stdin.end();
  }

  return {
    writeStdin(data) {
      if (!child || exitHandled || !child.stdin.writable) return;
      child.stdin.write(data, 'utf8');
    },
    endStdin() {
      if (!child || exitHandled || !child.stdin.writable) return;
      try {
        child.stdin.end();
      } catch { /* ignore */ }
    },
    kill: () => kill('user stopped'),
    dispose: () => {
      if (exitHandled) return;
      try {
        onStderr('\r\n[Session ended]\r\n');
      } catch { /* ignore */ }
      kill();
    },
  };
};
