const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const app = express();
app.use(express.json());
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'books.json');
async function readBooksFile() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    if (!data.trim()) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) throw new Error('books.json does not contain an array');
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}
async function writeBooksFile(books) {
  const text = JSON.stringify(books, null, 2);
  await fs.writeFile(DATA_FILE, text, 'utf8');
}
app.get('/books', async (req, res) => {
  try {
    const books = await readBooksFile();
    res.json(books);
  } catch (err) {
    console.error('Error reading books file:', err);
    res.status(500).json({ error: 'Failed to read books file' });
  }
});
app.get('/books/available', async (req, res) => {
  try {
    const books = await readBooksFile();
    const availableBooks = books.filter(b => b.available === true);
    res.json(availableBooks);
  } catch (err) {
    console.error('Error reading books file:', err);
    res.status(500).json({ error: 'Failed to read books file' });
  }
});
app.post('/books', async (req, res) => {
  try {
    const { title, author, available } = req.body;
    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title is required and must be a non-empty string' });
    }
    if (typeof author !== 'string' || author.trim() === '') {
      return res.status(400).json({ error: 'author is required and must be a non-empty string' });
    }
    if (typeof available !== 'boolean') {
      return res.status(400).json({ error: 'available is required and must be boolean' });
    }

    const books = await readBooksFile();
    const maxId = books.reduce((acc, b) => (typeof b.id === 'number' && b.id > acc ? b.id : acc), 0);
    const newId = maxId + 1;
    const newBook = {
      id: newId,
      title: title.trim(),
      author: author.trim(),
      available
    };
    books.push(newBook);
    await writeBooksFile(books);
    res.status(201).json(newBook);
  } catch (err) {
    console.error('Error adding book:', err);
    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: 'books.json is malformed JSON' });
    }
    res.status(500).json({ error: 'Failed to add book' });
  }
});
app.put('/books/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid id parameter' });
    }
    const { title, author, available } = req.body;
    if (title === undefined && author === undefined && available === undefined) {
      return res.status(400).json({ error: 'Provide at least one field to update: title, author, or available' });
    }
    const books = await readBooksFile();
    const idx = books.findIndex(b => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const book = books[idx];
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'title must be a non-empty string' });
      }
      book.title = title.trim();
    }
    if (author !== undefined) {
      if (typeof author !== 'string' || author.trim() === '') {
        return res.status(400).json({ error: 'author must be a non-empty string' });
      }
      book.author = author.trim();
    }
    if (available !== undefined) {
      if (typeof available !== 'boolean') {
        return res.status(400).json({ error: 'available must be boolean' });
      }
      book.available = available;
    }
    books[idx] = book;
    await writeBooksFile(books);
    res.json(book);
  } catch (err) {
    console.error('Error updating book:', err);
    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: 'books.json is malformed JSON' });
    }
    res.status(500).json({ error: 'Failed to update book' });
  }
});
app.delete('/books/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid id parameter' });
    }
    const books = await readBooksFile();
    const idx = books.findIndex(b => b.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const [deleted] = books.splice(idx, 1);
    await writeBooksFile(books);
    res.json({ message: 'Book deleted', book: deleted });
  } catch (err) {
    console.error('Error deleting book:', err);
    if (err instanceof SyntaxError) {
      return res.status(500).json({ error: 'books.json is malformed JSON' });
    }
    res.status(500).json({ error: 'Failed to delete book' });
  }
});
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
  console.log(Books API listening on http://localhost:${PORT});
});