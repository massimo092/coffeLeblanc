import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const licensePath = resolve('.primeui-license');
let license;

try {
  license = readFileSync(licensePath, 'utf8').trim();
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

if (!license) {
  console.error('Falta la clave PrimeUI. Guárdala en el archivo local .primeui-license.');
  process.exit(1);
}

const ngCli = resolve('node_modules/@angular/cli/bin/ng.js');
const args = [
  ngCli,
  ...process.argv.slice(2),
  `--define=__PRIMEUI_LICENSE__=${JSON.stringify(license)}`
];
const child = spawn(process.execPath, args, { stdio: 'inherit' });

child.on('error', error => {
  console.error('No se pudo iniciar Angular CLI:', error.message);
  process.exitCode = 1;
});
child.on('exit', (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
