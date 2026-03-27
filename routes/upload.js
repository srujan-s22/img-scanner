const express = require('express');
const router = express.Router();
const multer = require('multer');
const { processImage } = require('../controllers/ocrController');
const path = require('path');

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Store files in the /uploads directory
    cb(null, path.join(__dirname, '../uploads/'));
  },
  filename: (req, file, cb) => {
    // Generate a unique file name
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

// File filter to only allow jpg/png
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPG and PNG are allowed.'), false);
  }
};

// Multer upload instance
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: fileFilter
});

// POST /upload endpoint
// Wrap multer call to handle errors explicitly before passing to the OCR controller
router.post('/upload', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size limit exceeded. Max limit is 5MB.' });
      }
      return res.status(400).json({ error: err.message });
    } else if (err) {
      // Unknown or file filter errors
      return res.status(400).json({ error: err.message });
    }
    
    // Check if file was provided after passing the filter
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload an image file (jpg/png).' });
    }

    // Proceed to the controller
    next();
  });
}, processImage);

module.exports = router;
