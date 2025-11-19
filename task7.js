const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task7.js <username> <password>');
  console.log('Example: node task7.js NewUser NewPass123');
}

async function tryPost(url, payload) {
  try {
    const res = await axios.post(url, payload, { timeout: 8000 });
    return { url, data: res.data };
  } catch (e) {
    return null;
  }
}

async function attemptApiLogin(username, password) {
  const endpoints = [
    `${API_BASE}/Authenticate`,
    `${API_BASE}/authenticate`,
    `${API_BASE}/Auth`,
    `${API_BASE}/auth`,
    `${API_BASE}/Login`,
    `${API_BASE}/login`,
    `${API_BASE}/Users/authenticate`,
    `${API_BASE}/Users/login`
  ];

  for (const url of endpoints) {
    const result = await tryPost(url, { userName: username, password });
    if (result) return result;
  }
  return null;
}

function checkLocalRegister(username, password) {
  const p = path.resolve(__dirname, '6-register.json');
  if (fs.existsSync(p)) {
    try {
      const j = JSON.parse(fs.readFileSync(p, 'utf8'));
      const resp = j.response || j;
      if (resp && resp.userName === username && resp.password === password) {
        return { source: '6-register.json', user: resp };
      }
    } catch (e) {
      // ignore parse errors
    }
  }
  return null;
}

function makeFakeToken(username) {
  const payload = `${username}:${Date.now()}`;
  return Buffer.from(payload).toString('base64');
}

async function main() {
  const [ , , username, password ] = process.argv;
  if (!username || !password) {
    usage();
    process.exit(1);
  }

  console.log(`Attempting login for user '${username}'...`);

  // Try API login endpoints first
  const apiResult = await attemptApiLogin(username, password);
  if (apiResult) {
    console.log('Login succeeded via API endpoint:', apiResult.url);
    console.log('Response:', apiResult.data);
    const out = { source: apiResult.url, result: apiResult.data };
    const outPath = path.resolve(__dirname, '7-login.json');
    fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
    console.log(`Saved login result to ${outPath}`);
    return;
  }

  // Fallback: check local saved registration
  const local = checkLocalRegister(username, password);
  if (local) {
    console.log('Login verified against local saved registration:', local.source);
    const token = makeFakeToken(username);
    const out = { source: local.source, user: local.user, token };
    const outPath = path.resolve(__dirname, '7-login.json');
    fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
    console.log('Login successful (simulated). Token generated.');
    console.log(`Saved login result to ${outPath}`);
    return;
  }

  // Last resort: query /Users list and match credentials
  try {
    const res = await axios.get(`${API_BASE}/Users`, { timeout: 8000 });
    const users = res.data && (res.data.value || res.data);
    if (Array.isArray(users)) {
      const found = users.find(u => u.userName === username && u.password === password);
      if (found) {
        const token = makeFakeToken(username);
        const out = { source: 'api:/Users', user: found, token };
        const outPath = path.resolve(__dirname, '7-login.json');
        fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
        console.log('Login successful via /Users lookup. Token generated.');
        console.log(`Saved login result to ${outPath}`);
        return;
      }
    }
  } catch (e) {
    // ignore
  }

  console.error('Login failed: no matching credentials found.');
  const outPath = path.resolve(__dirname, '7-login.json');
  fs.writeFileSync(outPath, JSON.stringify({ source: 'failed', attempted: { username } }, null, 2), 'utf8');
  console.log(`Saved failed attempt to ${outPath}`);
  process.exitCode = 1;
}

main();
