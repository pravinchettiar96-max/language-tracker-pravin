# Language Learning Tracker

Track vocabulary progress across any language. Add words, log practice sessions, and watch your progress grow.

## Features

- Add words with name, description, and language
- Track progress (0–100%) per word via practice sessions
- Auto-status: `new` → `learning` → `mastered` based on average scores
- Filter by language, status, or search by word
- Summary stats dashboard
- REST API

## API Endpoints

| Method | Endpoint                        | Description                  |
|--------|---------------------------------|------------------------------|
| GET    | `/api/vocabulary`               | List all words (filterable)  |
| GET    | `/api/vocabulary/:id`           | Get word + practice logs     |
| POST   | `/api/vocabulary`               | Add a new word               |
| PATCH  | `/api/vocabulary/:id`           | Update word / progress       |
| DELETE | `/api/vocabulary/:id`           | Delete a word                |
| POST   | `/api/vocabulary/:id/log`       | Log a practice session       |
| GET    | `/api/vocabulary/stats/summary` | Get summary stats            |

### Add a word
```json
POST /api/vocabulary
{ "word": "Bonjour", "language": "French", "description": "Hello / Good morning" }
```

### Log practice
```json
POST /api/vocabulary/1/log
{ "score": 85, "note": "Remembered easily" }
```

## Setup

```bash
npm install
npm start
```

Open http://localhost:3000

## Status Logic

| Progress (avg score) | Status   |
|----------------------|----------|
| 0–29%                | new      |
| 30–79%               | learning |
| 80–100%              | mastered |
