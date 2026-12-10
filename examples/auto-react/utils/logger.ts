const colors = {
  blue: '\u001B[34m',
  green: '\u001B[32m',
  red: '\u001B[31m',
  reset: '\u001B[0m',
  yellow: '\u001B[33m',
};

export const logger = {
  error: (...args: unknown[]) =>
    console.log(`${colors.red}[ERROR]${colors.reset}`, ...args),
  info: (...args: unknown[]) =>
    console.log(`${colors.blue}[INFO]${colors.reset}`, ...args),
  success: (...args: unknown[]) =>
    console.log(`${colors.green}[SUCCESS]${colors.reset}`, ...args),
  warn: (...args: unknown[]) =>
    console.log(`${colors.yellow}[WARN]${colors.reset}`, ...args),
};
