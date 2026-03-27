const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const uploadRoute = require('./routes/upload');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
  console.log('Created uploads directory.');
}

// Routes
app.use('/api', uploadRoute);

// Basic health check route
app.get('/', (req, res) => {
  res.json({ message: 'OCR Service is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
