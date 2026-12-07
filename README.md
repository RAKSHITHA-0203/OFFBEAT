# OFFBEAT — Discover India's Hidden Destinations

[![React](https://img.shields.io/badge/React-18-087ea4?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-4-646cff?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-ML-3776ab?logo=python&logoColor=white)](https://python.org/)
[![Status](https://img.shields.io/badge/Status-Active-success.svg)](#)

**OFFBEAT** is a full-stack travel discovery and trip-planning platform for finding lesser-known destinations across India. It combines curated travel data, destination discovery, AI-assisted recommendations, an interactive chatbot, and travel planning in one responsive web experience.

## Overview

- Discover hidden gems across Indian states and union territories
- Search and filter destinations by place name, category, or region
- Explore destination details, attractions, and trip information
- Receive personalised and similar-place recommendations
- Ask the travel chatbot for destination and itinerary suggestions
- Plan trips within a chosen budget
- Support user authentication, profiles, and booking workflows

## Key Features

### Destination Discovery
Search and browse curated offbeat locations with rich travel data and image collections.

### Smart Recommendations
A Python and KNN-based recommendation service identifies destinations with similar characteristics.

### AI Travel Assistant
An integrated chatbot helps users explore ideas, prepare itineraries, and discover suitable places.

### Budget Planner
Plan trips around preferences and estimated budgets through the dedicated planning experience.

### Full-Stack Architecture
A React frontend communicates with an Express API, while MongoDB/MySQL provide persistence and the ML service delivers recommendations.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | React 18, Vite 4, Tailwind CSS |
| Backend | Node.js, Express |
| Databases | MongoDB, MySQL |
| Machine Learning | Python, KNN-based recommendation pipeline |
| Media | Cloudinary |
| Authentication | JWT, sessions, Google OAuth support |
| Deployment | Netlify, configurable Node/Python hosting |

## Project Structure

```text
OFFBEAT/
├── client/                   # React + Vite frontend
│   ├── src/pages/            # Application pages
│   ├── src/components/       # Reusable UI components
│   ├── src/utils/            # API and assistant utilities
│   └── public/               # Static assets
├── api/                      # Node.js + Express backend
│   ├── controllers/          # Request handlers
│   ├── models/               # MongoDB/MySQL models
│   ├── routes/               # API routes
│   └── scripts/              # Data and model utilities
├── ml/                       # Python recommendation service
├── dataset/                  # Tourism and hidden-place datasets
├── docs/                     # Screenshots and project documentation
├── README.md
├── ALGORITHMS.md
├── ML_FEATURES.md
└── DEPLOYMENT.md
```

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- Python 3.10 or newer
- MongoDB
- MySQL
- Cloudinary account for image and media configuration

## Local Setup

### 1. Configure the backend

Create `api/.env`:

```env
NODE_ENV=development
PORT=8001
DB_URL=mongodb://127.0.0.1:27017/myownspace
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=myownspace
JWT_SECRET=replace_with_secure_value
SESSION_SECRET=replace_with_secure_value
COOKIE_TIME=7
GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
CLOUDINARY_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start backend:

```bash
cd api
npm install
npm run dev
```

### 2. Configure the frontend

Create `client/.env`:

```env
VITE_BASE_URL=http://localhost:8001
VITE_ML_API_URL=http://localhost:5001
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
```

Start frontend:

```bash
cd client
npm install
npm run dev -- --host
```

Use the same Google OAuth web client ID for `GOOGLE_CLIENT_ID` in the API and
`VITE_GOOGLE_CLIENT_ID` in the client. Configure the OAuth client with the
frontend's authorized JavaScript origins. Before deploying the API update to an
existing MySQL database, apply `api/migrations/add-google-subject.sql`. Existing
password accounts are not automatically linked by matching email; sign in with
the password account and use the Google sign-in control on its profile to link
the matching verified Google identity.

### 3. Start the ML service

The ML service is optional for basic exploration but recommended for personalised recommendations.

```bash
cd ml
python tourism_knn_api.py
```

If the application data layer is initialised as a separate step, use the provided scripts:

```bash
cd api
npm run seed:places
```

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | API health check |
| `GET` | `/tourism/search?q=<query>` | Search destinations |
| `GET` | `/tourism/destination/:name` | Retrieve destination details |
| `POST` | `/chatbot/chat` | Travel chatbot responses |
| `POST` | `/chatbot/assistant` | ML-first travel assistance |

## Dataset

The project includes curated destination information for India:

- `dataset/india_tourism_dataset.json`
- `dataset/hidden_places_states.json`
- `dataset/hidden_places_territories.json`
- `api/data/indian_travel_dataset.json`

For the recommendation pipeline and scoring methodology, see [`ML_FEATURES.md`](ML_FEATURES.md) and [`ALGORITHMS.md`](ALGORITHMS.md).

## Screenshots

### Search
![Search Bar with Results](docs/screenshots/01-search-bar-with-results.png)

### Smart Recommendation
![AI Smart Recommendation](docs/screenshots/02-ai-smart-recommendation.png)

### Budget Planner
![Budget Planner](docs/screenshots/03-budget-planner.png)

### Hidden Gems
![Hidden Gems](docs/screenshots/04-hidden-gems.png)

### Chatbot
![Chatbot](docs/screenshots/05-chatbot.png)

## Documentation

- Deployment steps: [`DEPLOYMENT.md`](DEPLOYMENT.md)
- Recommendation algorithms: [`ALGORITHMS.md`](ALGORITHMS.md)
- Machine learning features: [`ML_FEATURES.md`](ML_FEATURES.md)
- Design system: [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md)
- Project report: [`MASTER_PROJECT_REPORT_MARCH_2026.md`](MASTER_PROJECT_REPORT_MARCH_2026.md)

## Author

**Rakshitha**
GitHub: [@RAKSHITHA-0203](https://github.com/RAKSHITHA-0203)

## Contributing

Contributions, feature suggestions, and bug reports are welcome. Open an issue or submit a pull request.
