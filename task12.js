const axios = require('axios');
const fs = require('fs');
const path = require('path');

function findBooksByAuthor(authorName) {
  // Fetch authors and books, then filter
  return axios.get('https://fakerestapi.azurewebsites.net/api/v1/Authors')
    .then(res => res.data)
    .then(authors => {
      // Find authors matching the name (case-insensitive substring)
      const matches = authors.filter(a =>
        (a.firstName && a.firstName.toLowerCase().includes(authorName.toLowerCase())) ||
        (a.lastName && a.lastName.toLowerCase().includes(authorName.toLowerCase()))
      );
      const bookIds = matches.map(a => a.idBook);
      return { bookIds, matches };
    })
    .then(({ bookIds, matches }) => {
      if (bookIds.length === 0) return [];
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
          .then(allBooks => allBooks.filter(b => bookIds.includes(b.id)));
      } else {
        return books.filter(b => bookIds.includes(b.id));
      }
    });
}

// Usage example
const author = process.argv.slice(2).join(' ');
if (!author) {
  console.log('Usage: node task12.js <author name>');
  process.exit(1);
}

console.log(`Searching for books by author: ${author}`);
findBooksByAuthor(author)
  .then(books => {
    if (books && books.length > 0) {
      console.log(`Found ${books.length} book(s) by author '${author}':`);
      books.forEach((book, idx) => {
        console.log(`${idx + 1}. ${book.title} (ID: ${book.id})`);
      });
      // Optionally save result
      const outPath = path.resolve(__dirname, '12-searchbyauthor.json');
      fs.writeFileSync(outPath, JSON.stringify(books, null, 2), 'utf8');
      console.log('Saved result to', outPath);
    } else {
      console.log(`No books found for author '${author}'.`);
    }
  })
  .catch(err => {
    console.error('Error searching for books by author:', err.message || err);
  });