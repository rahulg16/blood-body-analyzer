const express = require('express');
const multer = require('multer');
const router = express.Router();
const pdfService = require('../services/pdfService');

// Multer setup - memory storage so req.file.buffer is available
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// POST /api/parse-pdf
router.post('/parse-pdf', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'No PDF file provided',
      });
    }

    // Use the uploaded file buffer directly
    const pdfBuffer = file.buffer;

    // Check size
    const MAX_SIZE = 50 * 1024 * 1024; // 50MB
    if (pdfBuffer.length > MAX_SIZE) {
      return res.status(400).json({
        success: false,
        error: 'File too large (max 50MB)',
      });
    }

    // Parse PDF using same logic as frontend
    try {
      const result = await pdfService.extractPdfBuffer(pdfBuffer, {
        onProgress: () => {},
        onWarning: () => {},
      });
      res.json({
        success: result.ok,
        report: result.ok ? result.report : undefined,
        error: !result.ok ? result.error : null,
        source: 'backend',
      });
    } catch (parseError) {
      console.error('PDF parsing error:', parseError);
      return res.status(500).json({
        success: false,
        error: 'PDF parsing failed',
      });
    }
  } catch (error) {
    console.error('Error in PDF parse route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

module.exports = router;
