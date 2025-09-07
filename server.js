require('dotenv').config();
const express = require('express');
const path = require('path');
const https = require('https');
const http = require('http');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.static('.'));

// Store authentication token
let authToken = null;
let lookerConfig = null;

// Helper function to make HTTP requests
function makeRequest(url, options, postData = null) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https:') ? https : http;
        
        const req = protocol.request(url, options, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    resolve(result);
                } catch (err) {
                    resolve(data);
                }
            });
        });
        
        req.on('error', (error) => {
            reject(error);
        });
        
        if (postData) {
            if (options.headers['Content-Type'] === 'application/x-www-form-urlencoded') {
                req.write(postData);
            } else {
                req.write(JSON.stringify(postData));
            }
        }
        
        req.end();
    });
}

// API endpoint for Looker authentication
app.post('/api/looker-auth', async (req, res) => {
    try {
        const { base_url, client_id, client_secret } = req.body;
        
        // Validate required fields
        if (!base_url || !client_id || !client_secret) {
            return res.status(400).json({
                error: 'Missing required fields: base_url, client_id, client_secret'
            });
        }
        
        // Store config
        lookerConfig = { base_url, client_id, client_secret };
        
        // Authenticate with Looker API using form-encoded data
        const authUrl = `${base_url}/api/4.0/login`;
        const authOptions = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'x-looker-appid': 'js-sdk'
            }
        };
        
        const authData = `client_id=${encodeURIComponent(client_id)}&client_secret=${encodeURIComponent(client_secret)}`;
        
        const authResult = await makeRequest(authUrl, authOptions, authData);
        
        console.log('Auth result:', authResult);
        
        if (authResult.access_token) {
            authToken = authResult.access_token;
            
            // Test connection by getting user info
            const meUrl = `${base_url}/api/4.0/user`;
            const meOptions = {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'x-looker-appid': 'js-sdk'
                }
            };
            
            const userInfo = await makeRequest(meUrl, meOptions);
            
            res.json({
                success: true,
                message: 'Successfully connected to Looker',
                user: userInfo.display_name || userInfo.email || 'Unknown User',
                access_token: 'connected'
            });
        } else {
            console.log('Full auth response:', JSON.stringify(authResult, null, 2));
            throw new Error(`Authentication failed - response: ${JSON.stringify(authResult)}`);
        }
        
    } catch (error) {
        console.error('Looker auth error:', error);
        res.status(500).json({
            error: 'Failed to authenticate with Looker',
            details: error.message
        });
    }
});

// API endpoint for running Looker queries
app.post('/api/looker-query', async (req, res) => {
    try {
        if (!authToken || !lookerConfig) {
            return res.status(401).json({
                error: 'Not authenticated with Looker. Please connect first.'
            });
        }
        
        const { result_format, body } = req.body;
        
        // Run inline query using direct API call
        const queryUrl = `${lookerConfig.base_url}/api/4.0/queries/run/${result_format || 'json'}`;
        const queryOptions = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`,
                'x-looker-appid': 'js-sdk'
            }
        };
        
        const result = await makeRequest(queryUrl, queryOptions, body);
        
        console.log('Query result:', result);
        console.log('Query result type:', typeof result);
        
        res.json(result);
        
    } catch (error) {
        console.error('Query error:', error);
        res.status(500).json({
            error: 'Failed to run query',
            details: error.message
        });
    }
});

// API endpoint to get Looker models
app.get('/api/looker-models', async (req, res) => {
    try {
        if (!authToken || !lookerConfig) {
            return res.status(401).json({
                error: 'Not authenticated with Looker. Please connect first.'
            });
        }
        
        const modelsUrl = `${lookerConfig.base_url}/api/4.0/lookml_models`;
        const modelsOptions = {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'x-looker-appid': 'js-sdk'
            }
        };
        
        const models = await makeRequest(modelsUrl, modelsOptions);
        res.json(models);
        
    } catch (error) {
        console.error('Models error:', error);
        res.status(500).json({
            error: 'Failed to fetch models',
            details: error.message
        });
    }
});

// API endpoint to get explores for a model
app.get('/api/looker-explores/:modelName', async (req, res) => {
    try {
        if (!authToken || !lookerConfig) {
            return res.status(401).json({
                error: 'Not authenticated with Looker. Please connect first.'
            });
        }
        
        const { modelName } = req.params;
        const modelUrl = `${lookerConfig.base_url}/api/4.0/lookml_models/${modelName}`;
        const modelOptions = {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'x-looker-appid': 'js-sdk'
            }
        };
        
        const model = await makeRequest(modelUrl, modelOptions);
        res.json(model.explores || []);
        
    } catch (error) {
        console.error('Explores error:', error);
        res.status(500).json({
            error: 'Failed to fetch explores',
            details: error.message
        });
    }
});

// API endpoint to get Looker configuration
app.get('/api/looker-config', (req, res) => {
    res.json({
        base_url: process.env.LOOKER_BASE_URL,
        client_id: process.env.LOOKER_CLIENT_ID,
        client_secret: process.env.LOOKER_CLIENT_SECRET
    });
});

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        looker_connected: !!authToken,
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: err.message
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Looker Coffee Dashboard running on http://localhost:${PORT}`);
    console.log(`📊 Ready to connect to Looker!`);
});

module.exports = app;