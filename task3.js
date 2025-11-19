const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_BASE = 'https://fakerestapi.azurewebsites.net/api/v1';

function usage() {
  console.log('Usage: node task3.js "Author Name"');
  console.log('Example: node task3.js "First Name 5"');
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

async function fetchAuthors() {
  const url = `${API_BASE}/Authors`;
  const res = await axios.get(url, { timeout: 10000 });
  return res.data;
}

async function fetchBookById(id) {
  const url = `${API_BASE}/Books/${id}`;
  const res = await axios.get(url, { timeout: 10000 });
  return res.data;
}

async function getBooksByAuthorName(name) {
  // Try to find authors via API
  const authors = await fetchAuthors();
  const q = name.trim().toLowerCase();
  const matches = authors.filter(a => {
    const full = `${a.firstName} ${a.lastName}`.toLowerCase();
    return a.firstName.toLowerCase().includes(q) || a.lastName.toLowerCase().includes(q) || full.includes(q);
  });

  if (matches.length === 0) return { matches: [], books: [] };

  // collect unique book ids
  const bookIds = Array.from(new Set(matches.map(m => m.idBook).filter(Boolean)));

  // Try local cache first
  const localBooks = await loadLocalBooks();
  const books = [];
  for (const id of bookIds) {
    let book = null;
    if (localBooks) book = localBooks.find(b => Number(b.id) === Number(id));
    if (!book) {
      try {
        book = await fetchBookById(id);
      } catch (e) {
        console.error(`Warning: failed to fetch book id ${id}:`, e.message);
        continue;
      }
    }
    if (book) books.push(book);
  }

  return { matches, books };
}

async function main() {
  const arg = process.argv.slice(2).join(' ').trim();
  if (!arg) {
    usage();
    process.exit(1);
  }

  try {
    const { matches, books } = await getBooksByAuthorName(arg);
    if (matches.length === 0) {
      console.log(`No author matching '${arg}' found.`);
      process.exit(0);
    }

    console.log(`Found ${matches.length} author record(s) matching '${arg}':`);
    matches.forEach(m => console.log(`- ${m.firstName} ${m.lastName} (author id ${m.id}) -> book id ${m.idBook}`));

    if (books.length === 0) {
      console.log('\nNo books were retrieved for the matched author(s).');
    } else {
      console.log(`\nBooks by '${arg}':`);
      books.forEach((b, i) => console.log(`${i + 1}. ${b.title} (ID: ${b.id}) - pages: ${b.pageCount}`));

      const out = path.resolve(__dirname, '3-getbooksbyauthor.json');
      fs.writeFileSync(out, JSON.stringify({ query: arg, authors: matches, books }, null, 2), 'utf8');
      console.log(`\nSaved results to ${out}`);
    }
  } catch (err) {
    console.error('Error:', err.message);
    process.exitCode = 1;
  }
}

main();
