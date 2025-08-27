const express = require('express');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// In-memory storage for demo (use a database in production)
const users = new Map();
const challenges = new Map();

// WebAuthn configuration
const rpName = process.env.WEBAUTHN_RP_NAME || 'Secure Remote Desktop';
const rpID = process.env.WEBAUTHN_RP_ID || 'localhost';
const origin = process.env.WEBAUTHN_ORIGIN || 'https://localhost:3000';

// Register - Generate registration options
router.post('/register/begin', async (req, res) => {
  try {
    const { username } = req.body;
    
    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    // Check if user already exists
    let user = Array.from(users.values()).find(u => u.username === username);
    
    if (!user) {
      user = {
        id: uuidv4(),
        username,
        authenticators: []
      };
      users.set(user.id, user);
    }

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userID: user.id,
      userName: username,
      userDisplayName: username,
      attestationType: 'none',
      authenticatorSelection: {
        authenticatorAttachment: 'cross-platform', // For external security keys like Titan
        userVerification: 'required',
        residentKey: 'preferred'
      },
      supportedAlgorithmIDs: [-7, -257], // ES256 and RS256
    });

    // Store challenge
    challenges.set(user.id, {
      challenge: options.challenge,
      username,
      timestamp: Date.now()
    });

    res.json(options);
  } catch (error) {
    console.error('Registration begin error:', error);
    res.status(500).json({ error: 'Failed to generate registration options' });
  }
});

// Register - Verify registration response
router.post('/register/complete', async (req, res) => {
  try {
    const { username, credential } = req.body;
    
    const user = Array.from(users.values()).find(u => u.username === username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const challengeData = challenges.get(user.id);
    if (!challengeData || challengeData.username !== username) {
      return res.status(400).json({ error: 'Invalid challenge' });
    }

    // Check challenge age (5 minutes max)
    if (Date.now() - challengeData.timestamp > 5 * 60 * 1000) {
      challenges.delete(user.id);
      return res.status(400).json({ error: 'Challenge expired' });
    }

    const verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge: challengeData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
    });

    if (verification.verified && verification.registrationInfo) {
      const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;
      
      // Store the authenticator
      user.authenticators.push({
        credentialID,
        credentialPublicKey,
        counter,
        createdAt: new Date()
      });

      challenges.delete(user.id);

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        verified: true,
        token,
        user: {
          id: user.id,
          username: user.username
        }
      });
    } else {
      res.status(400).json({ error: 'Registration verification failed' });
    }
  } catch (error) {
    console.error('Registration complete error:', error);
    res.status(500).json({ error: 'Registration verification failed' });
  }
});

// Login - Generate authentication options
router.post('/login/begin', async (req, res) => {
  try {
    const { username } = req.body;
    
    const user = Array.from(users.values()).find(u => u.username === username);
    if (!user || user.authenticators.length === 0) {
      return res.status(400).json({ error: 'User not found or no authenticators registered' });
    }

    const options = await generateAuthenticationOptions({
      rpID,
      allowCredentials: user.authenticators.map(auth => ({
        id: auth.credentialID,
        type: 'public-key',
        transports: ['usb', 'nfc', 'ble', 'internal']
      })),
      userVerification: 'required',
    });

    // Store challenge
    challenges.set(user.id, {
      challenge: options.challenge,
      username,
      timestamp: Date.now()
    });

    res.json(options);
  } catch (error) {
    console.error('Login begin error:', error);
    res.status(500).json({ error: 'Failed to generate authentication options' });
  }
});

// Login - Verify authentication response
router.post('/login/complete', async (req, res) => {
  try {
    const { username, credential } = req.body;
    
    const user = Array.from(users.values()).find(u => u.username === username);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const challengeData = challenges.get(user.id);
    if (!challengeData || challengeData.username !== username) {
      return res.status(400).json({ error: 'Invalid challenge' });
    }

    // Check challenge age
    if (Date.now() - challengeData.timestamp > 5 * 60 * 1000) {
      challenges.delete(user.id);
      return res.status(400).json({ error: 'Challenge expired' });
    }

    // Find the authenticator being used
    const authenticator = user.authenticators.find(auth => 
      auth.credentialID.equals ? 
        auth.credentialID.equals(credential.id) : 
        Buffer.from(auth.credentialID).equals(Buffer.from(credential.id))
    );

    if (!authenticator) {
      return res.status(400).json({ error: 'Authenticator not found' });
    }

    const verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge: challengeData.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialID: authenticator.credentialID,
        credentialPublicKey: authenticator.credentialPublicKey,
        counter: authenticator.counter,
      },
    });

    if (verification.verified) {
      // Update counter
      authenticator.counter = verification.authenticationInfo.newCounter;
      
      challenges.delete(user.id);

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        verified: true,
        token,
        user: {
          id: user.id,
          username: user.username
        }
      });
    } else {
      res.status(400).json({ error: 'Authentication verification failed' });
    }
  } catch (error) {
    console.error('Login complete error:', error);
    res.status(500).json({ error: 'Authentication verification failed' });
  }
});

// Get user info
router.get('/me', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = users.get(decoded.userId);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      username: user.username,
      authenticatorsCount: user.authenticators.length
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Logout (client-side token removal is sufficient for JWT)
router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
