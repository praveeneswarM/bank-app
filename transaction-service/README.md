# Transaction Service

Ledger service for recording all money movements in the fintech platform. Provides immutable transaction records with full audit trail.

## Features

- ✅ Create immutable transaction records
- ✅ Two-phase operations with saga pattern
- ✅ Idempotent operations
- ✅ Paginated transaction history
- ✅ Date range, type, and amount filtering
- ✅ UTR number generation
- ✅ Account statements (JSON/PDF)
- ✅ Append-only ledger (no updates/deletes)

## Tech Stack

- Node.js 20 (ES Modules)
- Express.js 4
- PostgreSQL 15
- Winston logging
- Joi validation
- Jest testing

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/transactions` | List transactions |
| GET | `/api/transactions/:id` | Get transaction details |
| POST | `/api/transactions/internal-transfer` | Transfer between own accounts |
| GET | `/api/transactions/statement` | Get account statement |

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Account Service running on port 3003

### Installation

1. Clone the repository
2. Copy `.env.example` to `.env` and update variables
3. Install dependencies: `npm install`
4. Run migrations: `npm run migrate`
5. Start development: `npm run dev`

### Environment Variables

See `.env.example` for all required variables.

### Docker

```bash
# Build image
docker build -t transaction-service .

# Run container
docker run -p 3004:3004 transaction-service