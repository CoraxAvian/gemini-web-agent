#!/usr/bin/env node
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const extId = process.argv[2];
if (!extId || !/^[a-p]{32}$/.test(extId)) { console.error('Usage: node install.js <32-char-chrome-extension-id>'); process.exit(1); }
const nodePath = execSync('which node').toString().trim();
const hostFile = path.resolve(__dirname, 'host/agent_host.js');
let hostCode = fs.readFileSync(hostFile, 'utf8');
hostCode = hostCode.replace(/^#!.*\n/, `#!${nodePath}\n`);
fs.writeFileSync(hostFile, hostCode, { mode: 0o755 });
const nmDir = os.platform() === 'darwin'
  ? path.join(os.homedir(), 'Library/Application Support/Google/Chrome/NativeMessagingHosts')
  : path.join(os.homedir(), '.config/google-chrome/NativeMessagingHosts');
fs.mkdirSync(nmDir, { recursive: true });
const manifest = { name: 'com.local.ai_agent', description: 'Local Web AI Code Agent', path: hostFile, type: 'stdio', allowed_origins: [`chrome-extension://${extId}/`] };
fs.writeFileSync(path.join(nmDir, 'com.local.ai_agent.json'), JSON.stringify(manifest, null, 2));
console.log('Installed com.local.ai_agent for extension:', extId);
