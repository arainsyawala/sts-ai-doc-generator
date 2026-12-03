require('dotenv').config({ path: '.env.local' });
const fs = require('fs');
const { generateText } = require('d:\\Source Code\\sts\\sts-ai-doc-generator\\node_modules\\ai');
const { groq } = require('d:\\Source Code\\sts\\sts-ai-doc-generator\\node_modules\\@ai-sdk\\groq');

async function testVision() {
  const imgPath = 'C:\\Users\\Ragil\\.gemini\\antigravity\\brain\\937be5a6-30b0-45f6-ac14-f42e80164fa1\\.user_uploaded\\media_1795992233586_253bb2fc.jpg';
  const imgBuffer = fs.readFileSync(imgPath);

  const prompt = `You are a precision OCR expert for Indonesian industrial engineering documents and handwritten workshop job sheets.
Transcribe all text, numbers, specifications, prices, notes, and tables verbatim from this handwritten sheet.
Detail:
- Contact person (Bp. ...)
- Company name (PT. ...)
- Date
- Title / Judul
- Table columns and each item with all sub-specifications, quantities, unit prices, and totals.
- Notes at the bottom.
Format as structured JSON or clean text.`;

  const result = await generateText({
    model: groq('qwen/qwen3.8-27b'),
    maxOutputTokens: 1000,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image', image: imgBuffer },
        ],
      },
    ],
  });

  console.log('Vision OCR Result:\n', result.text);
}

testVision().catch(console.error);
