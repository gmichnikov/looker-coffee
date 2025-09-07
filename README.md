# Looker Coffee Dashboard

A simple web application that connects to Looker and displays coffee shop data from the Looker Coffee demo model.

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root by copying the example:

```bash
cp .env.example .env
```

Then edit `.env` and add your actual Looker credentials:

```bash
# Looker Configuration
LOOKER_BASE_URL=https://your-looker-instance.com
LOOKER_CLIENT_ID=your_client_id_here
LOOKER_CLIENT_SECRET=your_client_secret_here

# Server Configuration
PORT=3001
```

**Replace with your actual values:**

- `LOOKER_BASE_URL`: Your Looker instance URL 
- `LOOKER_CLIENT_ID`: Your Looker API client ID
- `LOOKER_CLIENT_SECRET`: Your Looker API client secret

**⚠️ Important: Never commit the `.env` file to git - it's already in `.gitignore`**

### 3. Getting Looker API Credentials

1. Log in to your Looker instance as an admin
2. Go to **Admin > Users**
3. Click **Edit** on your user
4. Go to **API Keys** tab
5. Click **New API Key**
6. Copy the Client ID and Client Secret

### 4. Run the Application

Start the development server:

```bash
npm run dev
```

Or run in production mode:

```bash
npm start
```

The app will be available at: `http://localhost:3001`

## Usage

1. **Connect to Looker**: Click the "Connect to Looker" button to authenticate with your Looker instance
2. **Get Top Products**: Click "Get Top Products" to fetch the best-selling coffee products for 2025
3. **Get Sales Data**: Click "Get Sales Data" to fetch sales information by location

## Features

- ✅ Connect to Looker using API credentials
- ✅ Fetch top-selling products from the Coffee model
- ✅ Display sales data by location
- ✅ Responsive design that works on mobile
- ✅ Error handling and status messages

## File Structure

```
├── index.html          # Main HTML file
├── app.js             # Frontend JavaScript
├── styles.css         # CSS styling
├── server.js          # Express server with Looker API endpoints
├── package.json       # Node.js dependencies
└── README.md          # This file
```

## API Endpoints

- `POST /api/looker-auth` - Authenticate with Looker
- `POST /api/looker-query` - Run Looker queries
- `GET /api/looker-models` - Get available models
- `GET /api/looker-explores/:modelName` - Get explores for a model
- `GET /health` - Health check

## Security Notes

- **Never commit your API credentials to version control**
- Consider using environment variables for production deployments
- The current setup is for development/demo purposes
- For production, implement proper authentication and authorization

## Requirements

- Node.js 16+
- Access to a Looker instance
- Valid Looker API credentials
- The `looker_coffee` model available in your Looker instance

## Troubleshooting

1. **Connection Issues**: Verify your Looker URL includes the correct port (usually :19999)
2. **Authentication Errors**: Double-check your Client ID and Client Secret
3. **Model Not Found**: Ensure the `looker_coffee` model exists in your Looker instance
4. **CORS Issues**: The server handles CORS, but if issues persist, check your Looker CORS settings