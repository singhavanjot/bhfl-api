const express = require('express');
const cors = require('cors');
require('dotenv').config();

const Groq = require('groq-sdk');

const app = express();
const PORT = process.env.PORT || 3000;

// Your Chitkara email
const OFFICIAL_EMAIL = "avanjot1800.be23@chitkara.edu.in";

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Groq
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY || ''
});

// ==================== UTILITY FUNCTIONS ====================

// Generate Fibonacci series up to n terms
function generateFibonacci(n) {
    if (n <= 0) return [];
    if (n === 1) return [0];
    
    const fib = [0, 1];
    for (let i = 2; i < n; i++) {
        fib.push(fib[i - 1] + fib[i - 2]);
    }
    return fib;
}

// Check if a number is prime
function isPrime(num) {
    if (num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;
    for (let i = 3; i <= Math.sqrt(num); i += 2) {
        if (num % i === 0) return false;
    }
    return true;
}

// Filter prime numbers from array
function filterPrimes(arr) {
    return arr.filter(num => isPrime(num));
}

// Calculate GCD of two numbers
function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
        [a, b] = [b, a % b];
    }
    return a;
}

// Calculate LCM of two numbers
function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
}

// Calculate HCF (GCD) of array
function calculateHCF(arr) {
    return arr.reduce((acc, num) => gcd(acc, num));
}

// Calculate LCM of array
function calculateLCM(arr) {
    return arr.reduce((acc, num) => lcm(acc, num));
}

// Get AI response using Groq
async function getAIResponse(question) {
    try {
        if (!process.env.GROQ_API_KEY) {
            throw new Error('GROQ_API_KEY not configured');
        }
        
        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            messages: [
                {
                    role: "system",
                    content: "You are a helpful assistant. Answer questions in exactly ONE word only. No punctuation, no explanation, just a single word."
                },
                {
                    role: "user",
                    content: question
                }
            ],
            max_tokens: 10,
            temperature: 0
        });
        
        const text = completion.choices[0].message.content.trim();
        
        // Extract first word only
        const singleWord = text.split(/\s+/)[0].replace(/[.,!?;:]/g, '');
        return singleWord;
    } catch (error) {
        console.error('AI Error:', error.message);
        throw new Error('AI service unavailable');
    }
}

// ==================== VALIDATION FUNCTIONS ====================

function validateFibonacci(value) {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
        return { valid: false, message: 'fibonacci must be an integer' };
    }
    if (value < 0) {
        return { valid: false, message: 'fibonacci must be a non-negative integer' };
    }
    if (value > 1000) {
        return { valid: false, message: 'fibonacci value too large (max 1000)' };
    }
    return { valid: true };
}

function validateIntegerArray(arr, fieldName) {
    if (!Array.isArray(arr)) {
        return { valid: false, message: `${fieldName} must be an array` };
    }
    if (arr.length === 0) {
        return { valid: false, message: `${fieldName} array cannot be empty` };
    }
    if (arr.length > 100) {
        return { valid: false, message: `${fieldName} array too large (max 100 elements)` };
    }
    for (const num of arr) {
        if (typeof num !== 'number' || !Number.isInteger(num)) {
            return { valid: false, message: `${fieldName} array must contain only integers` };
        }
    }
    return { valid: true };
}

function validateAI(value) {
    if (typeof value !== 'string') {
        return { valid: false, message: 'AI must be a string' };
    }
    if (value.trim().length === 0) {
        return { valid: false, message: 'AI question cannot be empty' };
    }
    if (value.length > 500) {
        return { valid: false, message: 'AI question too long (max 500 characters)' };
    }
    return { valid: true };
}

// ==================== ROUTES ====================

// GET /health - Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        is_success: true,
        official_email: OFFICIAL_EMAIL
    });
});

// POST /bfhl - Main API endpoint
app.post('/bfhl', async (req, res) => {
    try {
        const body = req.body;
        
        // Check if body is empty or not an object
        if (!body || typeof body !== 'object' || Object.keys(body).length === 0) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: 'Request body is required'
            });
        }
        
        // Get the valid keys from request
        const validKeys = ['fibonacci', 'prime', 'lcm', 'hcf', 'AI'];
        const providedKeys = Object.keys(body).filter(key => validKeys.includes(key));
        
        // Check if exactly one valid key is provided
        if (providedKeys.length === 0) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: 'Request must contain one of: fibonacci, prime, lcm, hcf, AI'
            });
        }
        
        if (providedKeys.length > 1) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: 'Request must contain exactly one key'
            });
        }
        
        const key = providedKeys[0];
        const value = body[key];
        
        let data;
        
        switch (key) {
            case 'fibonacci': {
                const validation = validateFibonacci(value);
                if (!validation.valid) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: validation.message
                    });
                }
                data = generateFibonacci(value);
                break;
            }
            
            case 'prime': {
                const validation = validateIntegerArray(value, 'prime');
                if (!validation.valid) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: validation.message
                    });
                }
                data = filterPrimes(value);
                break;
            }
            
            case 'lcm': {
                const validation = validateIntegerArray(value, 'lcm');
                if (!validation.valid) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: validation.message
                    });
                }
                // Check for zeros (LCM with 0 is undefined)
                if (value.some(num => num === 0)) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: 'lcm array cannot contain zero'
                    });
                }
                data = calculateLCM(value);
                break;
            }
            
            case 'hcf': {
                const validation = validateIntegerArray(value, 'hcf');
                if (!validation.valid) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: validation.message
                    });
                }
                data = calculateHCF(value);
                break;
            }
            
            case 'AI': {
                const validation = validateAI(value);
                if (!validation.valid) {
                    return res.status(400).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: validation.message
                    });
                }
                try {
                    data = await getAIResponse(value);
                } catch (aiError) {
                    return res.status(503).json({
                        is_success: false,
                        official_email: OFFICIAL_EMAIL,
                        error: 'AI service unavailable'
                    });
                }
                break;
            }
        }
        
        return res.status(200).json({
            is_success: true,
            official_email: OFFICIAL_EMAIL,
            data: data
        });
        
    } catch (error) {
        console.error('Server Error:', error);
        return res.status(500).json({
            is_success: false,
            official_email: OFFICIAL_EMAIL,
            error: 'Internal server error'
        });
    }
});

// Handle 404 for undefined routes
app.use((req, res) => {
    res.status(404).json({
        is_success: false,
        official_email: OFFICIAL_EMAIL,
        error: 'Endpoint not found'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({
        is_success: false,
        official_email: OFFICIAL_EMAIL,
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(`POST endpoint: http://localhost:${PORT}/bfhl`);
});

module.exports = app;
