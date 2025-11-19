const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Default public books API (public mock API)
const DEFAULT_URL = 'https://fakerestapi.azurewebsites.net/api/v1/Books';

// Async function to get all books
async function getAllBooks(url = DEFAULT_URL) {
    try {
        const response = await axios.get(url, { timeout: 10000 });
        const books = response.data;

        console.log('Book List Available in the Shop:');
        if (Array.isArray(books)) {
            console.log(`Total books: ${books.length}`);
            console.log('---');
            books.forEach((b, i) => {
                // The mock API uses `title` and `id` fields
                console.log(`${i + 1}. ${b.title} (ID: ${b.id})`);
            });
        } else {
            console.log(books);
        }

        // Save full JSON response to file so it can be attached or screenshot
        const outPath = path.resolve(__dirname, '1-getallbooks.json');
        fs.writeFileSync(outPath, JSON.stringify(books, null, 2), 'utf8');
        console.log(`\nSaved full output to ${outPath}`);
    } catch (error) {
        console.error('Error fetching book list:', error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response body:', error.response.data);
        }
        process.exitCode = 1;
    }
}

// Allow overriding the API URL via a CLI argument: `node task1.js <url>`
const apiUrl = process.argv[2];
getAllBooks(apiUrl);