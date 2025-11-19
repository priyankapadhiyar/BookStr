const axios = require('axios');

// Async callback function to get all books
function getAllBooksAsyncCallback(callback) {
  axios.get('https://fakerestapi.azurewebsites.net/api/v1/Books')
    .then(response => {
      callback(null, response.data);
    })
    .catch(error => {
      callback(error, null);
    });
}

// Usage example
console.log('Fetching all books using async callback...');
getAllBooksAsyncCallback((err, books) => {
  if (err) {
    console.error('Error fetching books:', err.message || err);
    return;
  }
  console.log('Book list (first 5 shown):');
  books.slice(0, 5).forEach((book, idx) => {
    console.log(`${idx + 1}. ${book.title} (ID: ${book.id})`);
  });
  console.log(`Total books: ${books.length}`);
});