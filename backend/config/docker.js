const dockerConfig = {
  images: {
    javascript: process.env.DOCKER_NODE_IMAGE || 'node:18-alpine',
    python: process.env.DOCKER_PYTHON_IMAGE || 'python:3.11-alpine',
    c: process.env.DOCKER_C_IMAGE || 'gcc:12.2.0',
    cpp: process.env.DOCKER_CPP_IMAGE || 'gcc:12.2.0',
    java: process.env.DOCKER_JAVA_IMAGE || 'openjdk:17-alpine'
  },
  limits: {
    memoryMb: Number(process.env.DOCKER_MEMORY_MB) || 256,
    cpu: Number(process.env.DOCKER_CPU) || 0.5,
    pidsLimit: Number(process.env.DOCKER_PIDS_LIMIT) || 64,
    timeoutMs: Number(process.env.DOCKER_TIMEOUT_MS) || 6000
  }
};

module.exports = dockerConfig;
