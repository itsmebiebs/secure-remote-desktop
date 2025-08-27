const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();

// In-memory storage for demo purposes
const users = new Map();

// Simple password-based registration
router.post('/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }
        
        if (users.has(username)) {
            return res.status(400).json({ error: 'Username already exists' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }
        
        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Store user
        users.set(username, {
            username,
            password: hashedPassword,
            createdAt: new Date()
        });
        
        console.log(`User registered: ${username}`);
        res.json({ success: true, message: 'User registered successfully' });
        
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Simple password-based login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }
        
        const user = users.get(username);
        if (!user) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }
        
        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }
        
        console.log(`User logged in: ${username}`);
        res.json({ 
            success: true, 
            message: 'Login successful',
            user: { username: user.username, createdAt: user.createdAt }
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get user info (for testing)
router.get('/users', (req, res) => {
    const userList = Array.from(users.values()).map(user => ({
        username: user.username,
        createdAt: user.createdAt
    }));
    res.json({ users: userList });
});

module.exports = router;
