# Game Slot API

This is a Node.js/Express API for managing slot game data.

## Setup

1.  Install dependencies:
    ```bash
    npm install
    ```

2.  Start the server:
    ```bash
    node server.js
    ```
    The server will start on `http://localhost:3000`.

## API Endpoints

### Game Management

*   `GET /api/games` - Get all games
*   `GET /api/games/:id` - Get game by ID
*   `POST /api/games` - Add a new game
    *   Body: `{ "title": "...", "provider": "...", "details": { ... } }`
*   `PUT /api/games/:id` - Update a game
*   `DELETE /api/games/:id` - Delete a game
*   `DELETE /api/games` - Delete ALL games

### Rating & Views

*   `POST /api/games/:id/plus` - Increment positive vote
*   `POST /api/games/:id/minus` - Increment negative vote
*   `POST /api/games/:id/view` - Increment view count
*   `POST /api/reset-counts` - Reset all votes
*   `POST /api/reset-view-counts` - Reset all view counts

## Database

Uses SQLite (`games.db`). The database file is created automatically when the server starts.

