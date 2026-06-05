const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile, spawn } = require('child_process');
const { promisify } = require('util');
const dockerConfig = require('../config/docker');

const execFileAsync = promisify(execFile);

// ── Docker path helper (Windows → Linux paths) ────────────────────────────────
const toDockerPath = (inputPath) => {
  if (process.platform !== 'win32') return inputPath;
  const normalized = inputPath.replace(/\\/g, '/');
  const driveMatch = normalized.match(/^([A-Za-z]):(.*)$/);
  if (!driveMatch) return normalized;
  return `/${driveMatch[1].toLowerCase()}${driveMatch[2]}`;
};

const normalizeOutput = (output) => String(output || '').replace(/\r\n/g, '\n').trim();

// ── Language configuration ─────────────────────────────────────────────────────
const LANG_CONFIG = {
  Python:     { fileName: 'main.py',   dockerCmd: 'python main.py < input.txt',                                  nativeExe: 'python',  nativeArgs: ['main.py'] },
  JavaScript: { fileName: 'main.js',   dockerCmd: 'node main.js < input.txt',                                    nativeExe: 'node',    nativeArgs: ['main.js'] },
  C:          { fileName: 'main.c',    dockerCmd: 'gcc -O2 -std=c11 main.c -o main && ./main < input.txt',       nativeExe: null },
  'C++':      { fileName: 'main.cpp',  dockerCmd: 'g++ -O2 -std=c++17 main.cpp -o main && ./main < input.txt',   nativeExe: null },
  Java:       { fileName: 'Main.java', dockerCmd: 'javac Main.java && java Main < input.txt',                    nativeExe: null },
};

const DOCKER_IMAGES = {
  Python:     dockerConfig.images.python,
  JavaScript: dockerConfig.images.javascript,
  C:          dockerConfig.images.c,
  'C++':      dockerConfig.images.cpp,
  Java:       dockerConfig.images.java,
};

// ── Check Docker availability (cached) ────────────────────────────────────────
let dockerAvailable = null;

const checkDocker = async () => {
  if (dockerAvailable !== null) return dockerAvailable;
  try {
    await execFileAsync('docker', ['info'], { timeout: 3000 });
    dockerAvailable = true;
  } catch {
    dockerAvailable = false;
  }
  return dockerAvailable;
};

// Reset cache every 60 s so a started Docker is picked up
setInterval(() => { dockerAvailable = null; }, 60000);

// ── Docker runner ──────────────────────────────────────────────────────────────
const runDocker = async ({ workdir, image, command, timeoutMs, memoryMb, cpu, pidsLimit }) => {
  const dockerPath = toDockerPath(workdir);
  const args = [
    'run', '--rm',
    '--network', 'none',
    '--cpus', String(cpu),
    '-m', `${memoryMb}m`,
    '--pids-limit', String(pidsLimit),
    '--security-opt', 'no-new-privileges',
    '--cap-drop', 'ALL',
    '-v', `${dockerPath}:/workspace`,
    '-w', '/workspace',
    image, 'sh', '-c', command,
  ];
  try {
    const { stdout, stderr } = await execFileAsync('docker', args, {
      timeout: timeoutMs,
      maxBuffer: 1024 * 1024,
    });
    return { status: 'ok', stdout: normalizeOutput(stdout), stderr: normalizeOutput(stderr) };
  } catch (error) {
    const isTimeout = error.killed || error.signal === 'SIGTERM';
    return {
      status: isTimeout ? 'timeout' : 'error',
      stdout: normalizeOutput(error.stdout),
      stderr: normalizeOutput(error.stderr),
    };
  }
};

// ── Native runner (no Docker) ─────────────────────────────────────────────────
const runNative = ({ workdir, exe, args, input, timeoutMs }) => {
  return new Promise((resolve) => {
    const child = spawn(exe, args, {
      cwd: workdir,
      timeout: timeoutMs,
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });

    if (input) {
      child.stdin.write(input);
    }
    child.stdin.end();

    child.on('close', (code) => {
      resolve({
        status: code === 0 ? 'ok' : 'error',
        stdout: normalizeOutput(stdout),
        stderr: normalizeOutput(stderr),
      });
    });

    child.on('error', (err) => {
      resolve({ status: 'error', stdout: '', stderr: err.message });
    });
  });
};

// ── Detect native Python executable name ──────────────────────────────────────
const detectPython = async () => {
  for (const exe of ['python', 'python3']) {
    try {
      await execFileAsync(exe, ['--version'], { timeout: 2000 });
      return exe;
    } catch { /* try next */ }
  }
  return 'python'; // fallback
};

let pythonExe = null;

// ── Shared exports (interactive runner, tests) ───────────────────────────────
exports.checkDocker = checkDocker;
exports.LANG_CONFIG = LANG_CONFIG;
exports.DOCKER_IMAGES = DOCKER_IMAGES;
exports.toDockerPath = toDockerPath;

// ── Public API ────────────────────────────────────────────────────────────────
exports.runTestCase = async ({ language, code, input, timeLimitSeconds, memoryLimitMb }) => {
  const config = LANG_CONFIG[language];
  if (!config) {
    return { status: 'unsupported', stdout: '', stderr: `Language '${language}' is not supported.` };
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'thinkinlogic-'));
  try {
    fs.writeFileSync(path.join(tempDir, config.fileName), code, 'utf8');
    fs.writeFileSync(path.join(tempDir, 'input.txt'), input || '', 'utf8');

    const timeoutMs = Math.max(1000, (timeLimitSeconds || 5) * 1000);

    const useDocker = await checkDocker();

    // ── Docker path ──────────────────────────────────────────────────────────
    if (useDocker) {
      const image = DOCKER_IMAGES[language];
      if (!image) {
        return { status: 'unsupported', stdout: '', stderr: '' };
      }
      return await runDocker({
        workdir: tempDir,
        image,
        command: config.dockerCmd,
        timeoutMs,
        memoryMb: memoryLimitMb || dockerConfig.limits.memoryMb,
        cpu: dockerConfig.limits.cpu,
        pidsLimit: dockerConfig.limits.pidsLimit,
      });
    }

    // ── Native fallback path ─────────────────────────────────────────────────
    if (language === 'Python') {
      if (!pythonExe) pythonExe = await detectPython();
      return await runNative({
        workdir: tempDir,
        exe: pythonExe,
        args: [config.fileName],
        input: input || '',
        timeoutMs,
      });
    }

    if (language === 'JavaScript') {
      return await runNative({
        workdir: tempDir,
        exe: 'node',
        args: [config.fileName],
        input: input || '',
        timeoutMs,
      });
    }

    // C, C++, Java require Docker — tell the user clearly
    return {
      status: 'error',
      stdout: '',
      stderr: `Docker is required to run ${language} code. Please start Docker Desktop and try again.`,
    };
  } finally {
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch { /* ignore */ }
  }
};
