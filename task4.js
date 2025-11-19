const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task4.js "title substring"');
  console.log('Example: node task4.js "Book 5"');
}

async function loadLocalBooks() {
  const p = path.resolve(__dirname, '1-getallbooks.json');
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    return null;
  }
}

async function fetchAllBooks() {
  const url = `${API_BASE}/Books`;
  const res = await axios.get(url, { timeout: 10000 });
  return res.data;
}

async function searchByTitle(query) {
  const q = query.trim().toLowerCase();
  let books = await loadLocalBooks();
  if (!books) {
    console.log('Local cache not found or invalid, fetching all books from API...');
    books = await fetchAllBooks();
  }

  const matches = books.filter(b => {
    if (!b || !b.title) return false;
    return b.title.toLowerCase().includes(q);
  });

  return matches;
}

async function main() {
  const arg = process.argv.slice(2).join(' ').trim();
  if (!arg) {
    usage();
    process.exit(1);
  }

  try {
    const matches = await searchByTitle(arg);
    if (matches.length === 0) {
      console.log(`No books found with title containing '${arg}'.`);
      process.exit(0);
    }

    console.log(`Found ${matches.length} book(s) with title containing '${arg}':`);
    matches.forEach((b, i) => console.log(`${i + 1}. ${b.title} (ID: ${b.id}) - pages: ${b.pageCount}`));

    const out = path.resolve(__dirname, '4-getbooksbytitle.json');
    fs.writeFileSync(out, JSON.stringify({ query: arg, results: matches }, null, 2), 'utf8');
    console.log(`\nSaved results to ${out}`);
  } catch (err) {
    console.error('Error searching books by title:', err.message);
    process.exitCode = 1;
  }
}

main();
