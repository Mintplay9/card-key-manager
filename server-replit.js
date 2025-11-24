const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Data storage file
const DATA_FILE = path.join(__dirname, 'data.json');

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ categories: [] }));
}

// Helper functions
const readData = () => {
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { categories: [] };
  }
};

const writeData = (data) => {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

// API Routes

// Get all categories
app.get('/api/categories', (req, res) => {
  const data = readData();
  res.json(data.categories);
});

// Create a new category
app.post('/api/categories', (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Category name is required' });
  }

  const data = readData();
  const newCategory = {
    id: Date.now().toString(),
    name,
    keys: [],
    createdAt: new Date().toISOString()
  };

  data.categories.push(newCategory);
  writeData(data);
  res.status(201).json(newCategory);
});

// Delete a category
app.delete('/api/categories/:id', (req, res) => {
  const { id } = req.params;
  const data = readData();
  
  data.categories = data.categories.filter(cat => cat.id !== id);
  writeData(data);
  res.json({ message: 'Category deleted successfully' });
});

// Get keys for a category
app.get('/api/categories/:id/keys', (req, res) => {
  const { id } = req.params;
  const data = readData();
  const category = data.categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  res.json(category.keys);
});

// Add keys to a category (single or multiple)
app.post('/api/categories/:id/keys', (req, res) => {
  const { id } = req.params;
  const { keys } = req.body;
  
  if (!keys || !Array.isArray(keys) || keys.length === 0) {
    return res.status(400).json({ error: 'Keys array is required' });
  }

  const data = readData();
  const category = data.categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const newKeys = keys.map(keyValue => ({
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    value: keyValue,
    createdAt: new Date().toISOString(),
    used: false
  }));

  category.keys.push(...newKeys);
  writeData(data);
  res.status(201).json(newKeys);
});

// Delete a single key
app.delete('/api/categories/:categoryId/keys/:keyId', (req, res) => {
  const { categoryId, keyId } = req.params;
  const data = readData();
  const category = data.categories.find(cat => cat.id === categoryId);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  category.keys = category.keys.filter(key => key.id !== keyId);
  writeData(data);
  res.json({ message: 'Key deleted successfully' });
});

// Batch get keys
app.post('/api/categories/:id/keys/batch-get', (req, res) => {
  const { id } = req.params;
  const { count } = req.body;
  
  if (!count || count < 1) {
    return res.status(400).json({ error: 'Valid count is required' });
  }

  const data = readData();
  const category = data.categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const unusedKeys = category.keys.filter(key => !key.used);
  const keysToReturn = unusedKeys.slice(0, count);
  
  keysToReturn.forEach(key => {
    const originalKey = category.keys.find(k => k.id === key.id);
    if (originalKey) {
      originalKey.used = true;
      originalKey.usedAt = new Date().toISOString();
    }
  });

  writeData(data);
  res.json({
    keys: keysToReturn,
    retrieved: keysToReturn.length,
    requested: count
  });
});

// Batch delete used keys
app.delete('/api/categories/:id/keys/batch-delete-used', (req, res) => {
  const { id } = req.params;
  const data = readData();
  const category = data.categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }

  const usedCount = category.keys.filter(key => key.used).length;
  category.keys = category.keys.filter(key => !key.used);
  
  writeData(data);
  res.json({ 
    message: 'Used keys deleted successfully',
    deletedCount: usedCount
  });
});

// Serve index.html for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 服务器运行在端口 ${PORT}`);
  console.log(`🌐 访问地址: http://localhost:${PORT}`);
});
