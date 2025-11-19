const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task9.js <bookId> <reviewer>');
  console.log('Example: node task9.js 5 "AutomatedUser"');
}

async function tryDelete(url, payload) {
  try {
    // Some APIs require DELETE with body, some with params, some just URL
    const res = await axios.delete(url, { data: payload, timeout: 8000 });
    return { ok: true, data: res.data, url };
  } catch (e) {
    return { ok: false, error: e };
  }
}

function saveLocalReviews(reviews) {
  const outPath = path.resolve(__dirname, 'reviews.json');
  fs.writeFileSync(outPath, JSON.stringify(reviews, null, 2), 'utf8');
  return outPath;
}

function loadLocalReviews() {
  const p = path.resolve(__dirname, 'reviews.json');
  if (!fs.existsSync(p)) return [];
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) || [];
  } catch (e) {
    return [];
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    usage();
    process.exit(1);
  }
  const bookId = Number(args[0]);
  const reviewer = args[1];

  console.log(`Deleting review for book ${bookId} by ${reviewer}`);

  // Try API endpoints to delete review
  const endpointsToTry = [
    `${API_BASE}/Books/${bookId}/reviews/${encodeURIComponent(reviewer)}`,
    `${API_BASE}/Books/${bookId}/Reviews/${encodeURIComponent(reviewer)}`,
    `${API_BASE}/Reviews/${bookId}/${encodeURIComponent(reviewer)}`,
    `${API_BASE}/reviews/${bookId}/${encodeURIComponent(reviewer)}`
  ];

  for (const url of endpointsToTry) {
    const del = await tryDelete(url, { bookId, reviewer });
    if (del.ok) {
      console.log('Review successfully deleted from API at', url);
      const outPath = path.resolve(__dirname, '9-deletereview.json');
      fs.writeFileSync(outPath, JSON.stringify({ source: url, result: del.data }, null, 2), 'utf8');
      console.log('Saved API response to', outPath);
      return;
    }
  }

  // No API endpoint worked — fallback to local reviews.json
  let reviews = loadLocalReviews();
  const beforeCount = reviews.length;
  reviews = reviews.filter(r => !(Number(r.bookId) === bookId && r.reviewer === reviewer));
  const afterCount = reviews.length;
  const deleted = beforeCount !== afterCount;

  const savedPath = saveLocalReviews(reviews);
  const outPath = path.resolve(__dirname, '9-deletereview.json');
  fs.writeFileSync(outPath, JSON.stringify({ source: 'local', path: savedPath, bookId, reviewer, deleted }, null, 2), 'utf8');
  if (deleted) {
    console.log('Deleted review from local storage.');
  } else {
    console.log('No matching review found in local storage.');
  }
  console.log('Saved summary to', outPath);
}

main();