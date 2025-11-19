const axios = require('axios');
const fs = require('fs');
const path = require('path');

function findBooksByTitle(title) {
  // Try to use local cache first
  const cachePath = path.resolve(__dirname, '1-getallbooks.json');
  let books = [];
  if (fs.existsSync(cachePath)) {
    try {
      books = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    } catch (e) {
      books = [];
    }
  }
  if (books.length === 0) {
    // Fallback to API
    return axios.get('https://fakerestapi.azurewebsites.net/api/v1/Books')
      .then(res => res.data)
      .then(allBooks => allBooks.filter(b =>
        b.title && b.title.toLowerCase().includes(title.toLowerCase())
      ));
  } else {
    return Promise.resolve(
      books.filter(b =>
        b.title && b.title.toLowerCase().includes(title.toLowerCase())
      )
    );
  }
}

// Usage example
const title = process.argv.slice(2).join(' ');
if (!title) {
  console.log('Usage: node task13.js <title>');
  process.exit(1);
}

console.log(`Searching for books with title: ${title}`);
findBooksByTitle(title)
  .then(books => {
    if (books && books.length > 0) {
      console.log(`Found ${books.length} book(s) with title containing '${title}':`);
      books.forEach((book, idx) => {
        console.log(`${idx + 1}. ${book.title} (ID: ${book.id})`);
      });
      // Optionally save result
      const outPath = path.resolve(__dirname, '13-searchbytitle.json');
      fs.writeFileSync(outPath, JSON.stringify(books, null, 2), 'utf8');
      console.log('Saved result to', outPath);
    } else {
      console.log(`No books found with title containing '${title}'.`);
    }
  })
  .catch(err => {
    console.error('Error searching for books by title:', err.message || err);
  });