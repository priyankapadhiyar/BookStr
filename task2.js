const axios = require('axios');
const fs = require('fs');
const path = require('path');

const DEFAULT_URL = 'https://fakerestapi.azurewebsites.net/api/v1/Books';

function usage() {
  console.log('Usage: node task2.js <ISBN-or-ID>');
  console.log('If argument is numeric it will be treated as an ID and fetched from the API.');
  console.log('If argument is non-numeric it will attempt to find a matching ISBN inside 1-getallbooks.json');
}

async function fetchById(id) {
  try {
    const url = `${DEFAULT_URL}/${id}`;
    const res = await axios.get(url, { timeout: 10000 });
    const book = res.data;
    console.log('Book found (by ID):');
    console.log(`ID: ${book.id}`);
    console.log(`Title: ${book.title}`);
    console.log(`Page count: ${book.pageCount}`);
    console.log(`Publish date: ${book.publishDate}`);

    const outPath = path.resolve(__dirname, '2-gedetailsISBN.json');
    fs.writeFileSync(outPath, JSON.stringify(book, null, 2), 'utf8');
    console.log(`\nSaved output to ${outPath}`);
  } catch (err) {
    console.error('Error fetching book by ID:', err.message);
    if (err.response) console.error('Status:', err.response.status);
    process.exitCode = 1;
  }
}

function searchByISBN(isbn) {
  const jsonPath = path.resolve(__dirname, '1-getallbooks.json');
  if (!fs.existsSync(jsonPath)) {
    console.error('Local file 1-getallbooks.json not found. Run task1 first to generate it.');
    process.exitCode = 1;
    return;
  }

  const content = fs.readFileSync(jsonPath, 'utf8');
  let books;
  try {
    books = JSON.parse(content);
  } catch (e) {
    console.error('Invalid JSON in 1-getallbooks.json');
    process.exitCode = 1;
    return;
  }

  // Try common isbn property names
  const found = books.filter(b => {
    if (!b || typeof b !== 'object') return false;
    const keys = Object.keys(b).map(k => k.toLowerCase());
    if (keys.includes('isbn') && (b.isbn == isbn)) return true;
    if (keys.includes('isbn13') && (b.isbn13 == isbn)) return true;
    if (keys.includes('isbn10') && (b.isbn10 == isbn)) return true;
    if (keys.includes('identifier') && (b.identifier == isbn)) return true;
    return false;
  });

  if (found.length === 0) {
    console.log('No books with an ISBN matching that value were found in 1-getallbooks.json.');
    console.log('Note: the current dataset produced by the mock API does not include ISBN fields.');
    console.log('You can instead query by numeric ID: e.g. `node task2.js 5`');
    return;
  }

  console.log(`Found ${found.length} matching book(s):`);
  found.forEach((b, i) => {
    console.log(`${i + 1}. ${b.title} (ID: ${b.id})`);
  });

  const outPath = path.resolve(__dirname, '2-gedetailsISBN.json');
  fs.writeFileSync(outPath, JSON.stringify(found, null, 2), 'utf8');
  console.log(`\nSaved output to ${outPath}`);
}

// Main
const arg = process.argv[2];
if (!arg) {
  usage();
  process.exit(1);
}

// Treat purely numeric arguments as ID
if (/^\d+$/.test(arg)) {
  fetchById(arg);
} else {
  searchByISBN(arg);
}
