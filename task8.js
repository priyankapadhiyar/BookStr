const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task8.js <bookId> <reviewer> <rating> <comment> [--update]');
  console.log('Example: node task8.js 5 "AutomatedUser" 5 "Great book!"');
  console.log('Add --update to replace an existing review by the same reviewer for the book.');
}

async function tryPost(url, payload) {
  try {
    const res = await axios.post(url, payload, { timeout: 8000 });
    return { ok: true, data: res.data, url };
  } catch (e) {
    return { ok: false, error: e };
  }
}

async function tryPut(url, payload) {
  try {
    const res = await axios.put(url, payload, { timeout: 8000 });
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
  if (args.length < 4) {
    usage();
    process.exit(1);
  }

  const bookId = Number(args[0]);
  const reviewer = args[1];
  const rating = Number(args[2]);
  const comment = args[3];
  const updateFlag = args.includes('--update');

  const review = {
    bookId,
    reviewer,
    rating,
    comment,
    date: new Date().toISOString()
  };

  console.log(`Adding review for book ${bookId} by ${reviewer} (rating ${rating})`);

  // Try API endpoints to add review
  const endpointsToTry = [
    `${API_BASE}/Books/${bookId}/reviews`,
    `${API_BASE}/Books/${bookId}/Reviews`,
    `${API_BASE}/Reviews`,
    `${API_BASE}/reviews`
  ];

  for (const url of endpointsToTry) {
    // Try POST
    const post = await tryPost(url, review);
    if (post.ok) {
      console.log('Review successfully posted to API at', url);
      const outPath = path.resolve(__dirname, '8-reviewadded.json');
      fs.writeFileSync(outPath, JSON.stringify({ source: url, result: post.data }, null, 2), 'utf8');
      console.log('Saved API response to', outPath);
      return;
    }
  }

  // No API endpoint worked — fallback to local reviews.json
  const reviews = loadLocalReviews();

  if (updateFlag) {
    const idx = reviews.findIndex(r => Number(r.bookId) === bookId && r.reviewer === reviewer);
    if (idx >= 0) {
      reviews[idx] = review;
      console.log('Updated existing local review for this reviewer and book.');
    } else {
      reviews.push(review);
      console.log('No existing review found; added new review to local storage.');
    }
  } else {
    // append
    reviews.push(review);
    console.log('Added new review to local storage.');
  }

  const savedPath = saveLocalReviews(reviews);
  const outPath = path.resolve(__dirname, '8-reviewadded.json');
  fs.writeFileSync(outPath, JSON.stringify({ source: 'local', path: savedPath, review }, null, 2), 'utf8');
  console.log('Saved local reviews to', savedPath);
  console.log('Saved summary to', outPath);
}

main();
