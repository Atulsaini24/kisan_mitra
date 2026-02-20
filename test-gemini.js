// Quick test script to verify Gemini API key
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.VITE_GOOGLE_GEMINI_API_KEY;

console.log('Testing Gemini API...');
console.log('API Key present:', !!apiKey);
console.log('API Key starts with AIza:', apiKey?.startsWith('AIza'));

if (!apiKey) {
    console.error('❌ No API key found in .env');
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);

async function testTextGeneration() {
    try {
        console.log('\n1️⃣ Testing text generation with gemini-pro...');
        const model = genAI.getGenerativeModel({ model: "gemini-pro" });
        const result = await model.generateContent("Say hello");
        const response = await result.response;
        const text = response.text();
        console.log('✅ Text generation works!');
        console.log('Response:', text);
        return true;
    } catch (error) {
        console.error('❌ Text generation failed:', error.message);
        return false;
    }
}

async function testVisionWithFlash() {
    try {
        console.log('\n2️⃣ Testing vision with gemini-1.5-flash...');
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        // Simple test with a small base64 image (1x1 red pixel)
        const testImage = {
            inlineData: {
                data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
                mimeType: "image/png"
            }
        };

        const result = await model.generateContent(["What color is this?", testImage]);
        const response = await result.response;
        const text = response.text();
        console.log('✅ Vision with gemini-1.5-flash works!');
        console.log('Response:', text);
        return true;
    } catch (error) {
        console.error('❌ Vision with gemini-1.5-flash failed:', error.message);
        if (error.message.includes('models/gemini-1.5-flash')) {
            console.log('💡 This model might not be available with your API key tier');
        }
        return false;
    }
}

async function testVisionWithPro() {
    try {
        console.log('\n3️⃣ Testing vision with gemini-pro-vision...');
        const model = genAI.getGenerativeModel({ model: "gemini-pro-vision" });

        const testImage = {
            inlineData: {
                data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
                mimeType: "image/png"
            }
        };

        const result = await model.generateContent(["What color is this?", testImage]);
        const response = await result.response;
        const text = response.text();
        console.log('✅ Vision with gemini-pro-vision works!');
        console.log('Response:', text);
        return true;
    } catch (error) {
        console.error('❌ Vision with gemini-pro-vision failed:', error.message);
        return false;
    }
}

async function runTests() {
    console.log('='.repeat(60));
    console.log('GEMINI API TEST SUITE');
    console.log('='.repeat(60));

    const textWorks = await testTextGeneration();
    const flashWorks = await testVisionWithFlash();
    const proVisionWorks = await testVisionWithPro();

    console.log('\n' + '='.repeat(60));
    console.log('RESULTS:');
    console.log('='.repeat(60));
    console.log('Text generation (gemini-pro):', textWorks ? '✅' : '❌');
    console.log('Vision (gemini-1.5-flash):', flashWorks ? '✅' : '❌');
    console.log('Vision (gemini-pro-vision):', proVisionWorks ? '✅' : '❌');

    if (textWorks && !flashWorks && !proVisionWorks) {
        console.log('\n💡 RECOMMENDATION: Your API key works for text but not vision.');
        console.log('   This might be a tier limitation. Consider:');
        console.log('   1. Using a different Google Cloud project');
        console.log('   2. Checking if vision models need separate enablement');
        console.log('   3. Using TFLite-only mode (which works great!)');
    } else if (proVisionWorks && !flashWorks) {
        console.log('\n💡 RECOMMENDATION: Use gemini-pro-vision instead of gemini-1.5-flash');
    } else if (flashWorks) {
        console.log('\n✅ Everything works! The issue might be in the application code.');
    }
}

runTests().catch(console.error);
