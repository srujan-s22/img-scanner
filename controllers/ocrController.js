const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');
const axios = require('axios');
const sharp = require('sharp');

const MAX_TEXT_LENGTH = 5000; // Limit input to prevent extremely long AI processing times

/**
 * Helper function to parse text using local Ollama model
 * @param {string} text 
 */
const processWithOllama = async (text) => {
  const truncatedText = text.length > MAX_TEXT_LENGTH 
    ? text.substring(0, MAX_TEXT_LENGTH) + '...'
    : text;

  const prompt = `Clean the following OCR text, fix grammar, and return ONLY a valid JSON object with exactly these three keys:
  "bulletPoints" (a string formatted with bullet points),
  "summary" (a short summary string),
  "questions" (3 important questions formatted as a single string).
  
  Text:
  ${truncatedText}`;

  console.log(`[Ollama Start] Sending OCR text to Llama 3 model...`);

  try {
    const response = await axios.post('http://localhost:11434/api/generate', {
      model: 'llama3',
      prompt: prompt,
      stream: false,
      format: 'json'
    });

    console.log(`[Ollama Success] Received response from model`);
    
    const parsedData = JSON.parse(response.data.response);
    
    return {
      bulletPoints: parsedData.bulletPoints || "N/A",
      summary: parsedData.summary || "N/A",
      questions: parsedData.questions || "N/A"
    };
  } catch (error) {
    console.error(`[Ollama Error] Failed to process text with local Llama 3 model:`, error.message);
    return null;
  }
};

const processImage = async (req, res) => {
  const filePath = req.file.path;
  const processedFilePath = path.join(path.dirname(filePath), `processed-${path.basename(filePath)}`);
  
  try {
    console.log(`[OCR Start] Received file: ${req.file.filename}`);

    // Preprocess image using Sharp (Grayscale, Contrast via normalize, 2x Resize)
    console.log(`[Sharp] Preprocessing image (Grayscale, Increase Contrast, 2x Resize)...`);
    const metadata = await sharp(filePath).metadata();
    
    await sharp(filePath)
      .resize({ width: Math.round(metadata.width * 2) }) // Resize 2x
      .grayscale() // Convert to grayscale
      .normalize() // Increase contrast dynamically
      .toFile(processedFilePath);

    console.log(`[Sharp Success] Image preprocessed securely.`);

    // Initialize Tesseract Worker with specific options
    console.log(`[Tesseract] Initializing worker with options: { lang: "eng", oem: 1, psm: 6 }`);
    const worker = await Tesseract.createWorker("eng", 1, {
      logger: m => {
        if (m.status === 'recognizing text' && m.progress === 1) {
          console.log(`[OCR Progress] 100%`);
        }
      }
    });

    // psm: 6 => Assume a single uniform block of text
    await worker.setParameters({
      tessedit_pageseg_mode: "6" 
    });

    // Pass the preprocessed image to Tesseract
    const { data: { text } } = await worker.recognize(processedFilePath);
    await worker.terminate();

    const extractedText = text.trim();
    
    // Log the Extracted Text as requested
    console.log(`\n--- [EXTRACTED OCR TEXT] ---\n${extractedText}\n----------------------------\n`);
    console.log(`[OCR Success] Extracted Length: ${extractedText.length} chars.`);

    // Cleanup: Remove both the original and processed files
    deleteFile(filePath);
    deleteFile(processedFilePath);

    // Initial check: if no text was found, skip AI completely
    if (!extractedText) {
       return res.status(200).json({
         success: true,
         rawText: "",
         bulletPoints: "",
         summary: "No text was detected in the image.",
         questions: ""
       });
    }

    // Process with Llama 3 via Ollama
    const aiResult = await processWithOllama(extractedText);

    if (aiResult) {
      return res.status(200).json({
        success: true,
        rawText: extractedText,
        bulletPoints: aiResult.bulletPoints,
        summary: aiResult.summary,
        questions: aiResult.questions
      });
    } else {
      return res.status(200).json({
        success: true,
        rawText: extractedText,
        bulletPoints: "AI unavailable.",
        summary: "OCR text extracted successfully, but local AI processing failed.",
        questions: "AI unavailable."
      });
    }

  } catch (error) {
    console.error(`[System Error] Failed to process image:`, error);
    
    // Cleanup securely in case of failures
    if (fs.existsSync(filePath)) deleteFile(filePath);
    if (fs.existsSync(processedFilePath)) deleteFile(processedFilePath);

    return res.status(500).json({ 
      success: false,
      error: 'An error occurred during image preprocessing or text extraction.',
      details: error.message 
    });
  }
};

const deleteFile = (filePath) => {
  fs.unlink(filePath, (err) => {
    if (err) {
      console.error(`[Cleanup Error] Failed to delete file at ${filePath}:`, err);
    } else {
      console.log(`[Cleanup Success] Deleted file: ${path.basename(filePath)}`);
    }
  });
};

module.exports = {
  processImage
};
