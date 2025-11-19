const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_USERS = 'https://fakerestapi.azurewebsites.net/api/v1/Users';

function usage() {
  console.log('Usage: node task6.js <username> <password>');
  console.log('Example: node task6.js "newuser" "P@ssw0rd"');
}

async function registerRemote(user, pass) {
  try {
    const res = await axios.post(API_USERS, { userName: user, password: pass }, { timeout: 10000 });
    return { success: true, data: res.data };
  } catch (err) {
    return { success: false, error: err };
  }
}

function saveLocal(out) {
  const outPath = path.resolve(__dirname, '6-register.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
  return outPath;
}

async function main() {
  const [ , , username, password ] = process.argv;
  if (!username || !password) {
    usage();
    process.exit(1);
  }

  console.log(`Registering user '${username}'...`);
  const result = await registerRemote(username, password);
  if (result.success) {
    console.log('Registration succeeded. Server response:');
    console.log(result.data);
    const outPath = saveLocal({ source: 'api', response: result.data });
    console.log(`Saved response to ${outPath}`);
  } else {
    console.error('Registration failed (will save attempted payload locally).');
    console.error(result.error.message || result.error);
    const outPath = saveLocal({ source: 'failed', attempted: { userName: username, password: password }, error: String(result.error) });
    console.log(`Saved attempt and error to ${outPath}`);
    process.exitCode = 1;
  }
}

main();
