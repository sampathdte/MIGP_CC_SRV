import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'config', 'local-config.json');
if (!fs.existsSync(configPath)) {
  console.log('No config/local-config.json found. Using config/default-config.json template. (OK)');
  process.exit(0);
}

const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
if (!cfg.soap?.endpoints?.contractProvisioning || !cfg.soap?.endpoints?.catalog) {
  console.error('Invalid config: soap.endpoints.contractProvisioning and soap.endpoints.catalog are required.');
  process.exit(1);
}
if (!cfg.soap?.wsse?.username || !cfg.soap?.wsse?.password) {
  console.error('Invalid config: soap.wsse.username and soap.wsse.password are required.');
  process.exit(1);
}
console.log('Config looks good.');
