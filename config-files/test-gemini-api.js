const axios = require('axios');
require('dotenv').config();

const API_KEY = process.env.GEMINI_API_KEY;

async function testGeminiAPI() {
  console.log('Testing Gemini API...');
  console.log('API Key:', API_KEY ? `${API_KEY.substring(0, 10)}...` : 'NOT FOUND');
  
  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${API_KEY}`,
      {
        contents: [{
          parts: [{ text: 'What is 2+2? Respond with just the number.' }]
        }]
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000
      }
    );
    
    console.log('\n✓ SUCCESS!');
    console.log('Response:', JSON.stringify(response.data, null, 2));
    console.log('\nAnswer:', response.data.candidates[0].content.parts[0].text);
    
  } catch (error) {
    console.log('\n✗ FAILED!');
    console.log('Error:', error.response?.status, error.response?.statusText);
    console.log('Error Data:', JSON.stringify(error.response?.data, null, 2));
    console.log('\nFull URL:', `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`);
  }
}

testGeminiAPI();
