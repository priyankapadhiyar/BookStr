const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task5.js <bookId>');
  console.log('Example: node task5.js 5');
}

async function tryFetch(url) {
  try {
    const res = await axios.get(url, { timeout: 8000 });
    return res.data;
  } catch (e) {
    return null;
  }
}

async function getReviewsForBook(id) {
  // Try a few plausible endpoints in order
  const endpoints = [
    `${API_BASE}/Books/${id}/reviews`,
    `${API_BASE}/Books/${id}/Reviews`,
    `${API_BASE}/books/${id}/reviews`,
    `${API_BASE}/Reviews?bookId=${id}`,
    `${API_BASE}/Reviews/${id}`
  ];

  for (const url of endpoints) {
    const data = await tryFetch(url);
    if (data) return { source: url, data };
  }

  // No API-provided reviews found — return null to indicate fallback
  return null;
}

function makeSampleReview(bookId) {
  const sample = {
    bookId: Number(bookId),
    reviewer: 'Sample Reviewer',
    rating: 4,
    comment: 'This is a generated sample review because the mock API does not expose reviews. Replace with a real reviews endpoint to fetch live reviews.',
    date: new Date().toISOString()
  };
  return sample;
}

async function main() {
  const arg = process.argv[2];
  if (!arg || !/^\d+$/.test(arg)) {
    usage();
    process.exit(1);
  }

  const bookId = Number(arg);

  try {
    const found = await getReviewsForBook(bookId);
    let outObj;
    if (found) {
      console.log('Reviews fetched from API endpoint:', found.source);
      console.log(JSON.stringify(found.data, null, 2));
      outObj = { source: found.source, reviews: found.data };
    } else {
      console.log('No reviews endpoint available from the mock API. Returning a generated sample review.');
      const sample = makeSampleReview(bookId);
      console.log(sample);
      outObj = { source: 'generated', reviews: [sample] };
    }

    const outPath = path.resolve(__dirname, '5-getbookreview.json');
    fs.writeFileSync(outPath, JSON.stringify(outObj, null, 2), 'utf8');
    console.log(`\nSaved output to ${outPath}`);
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  }
}

main();
