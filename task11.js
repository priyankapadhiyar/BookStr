const axios = require('axios');
const fs = require('fs');
const path = require('path');

function findBookByISBN(isbn) {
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
      .then(allBooks => allBooks.find(b =>
        (b.isbn && b.isbn === isbn) ||
        (b.isbn10 && b.isbn10 === isbn) ||
        (b.isbn13 && b.isbn13 === isbn) ||
        (b.identifier && b.identifier === isbn)
      ));
  } else {
    return Promise.resolve(
      books.find(b =>
        (b.isbn && b.isbn === isbn) ||
        (b.isbn10 && b.isbn10 === isbn) ||
        (b.isbn13 && b.isbn13 === isbn) ||
        (b.identifier && b.identifier === isbn)
      )
    );
  }
}

// Usage example
const isbn = process.argv[2];
if (!isbn) {
  console.log('Usage: node task11.js <isbn>');
  process.exit(1);
}

console.log(`Searching for book with ISBN: ${isbn} (using Promises)...`);
findBookByISBN(isbn)
  .then(book => {
    if (book) {
      console.log('Book found:');
      console.log(book);
      // Optionally save result
      const outPath = path.resolve(__dirname, '11-searchbyisbn.json');
      fs.writeFileSync(outPath, JSON.stringify(book, null, 2), 'utf8');
      console.log('Saved result to', outPath);
    } else {
      console.log('No book found with that ISBN.');
    }
  })
  .catch(err => {
    console.error('Error searching for book:', err.message || err);
  });