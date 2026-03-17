# Account Service

Microservice for managing bank accounts in the fintech platform.

## Features

- Create and manage bank accounts (savings, current, fixed deposit)
- Balance enquiry APIs with real-time balance
- Optimistic locking for race condition prevention
- Account status management (active/frozen/closed)
- Internal APIs for transaction service integration
- Event publishing for account state changes

## Tech Stack

- Node.js 20 with ES Modules
- Express.js 4
- PostgreSQL 15
- Winston for logging
- Joi for validation
- Jest for testing

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/accounts?userId={userId}` | List user's accounts |
| POST | `/api/accounts` | Create new account |
| GET | `/api/accounts/:id` | Get account details |
| GET | `/api/accounts/summary?userId={userId}` | Get user's account summary |
| POST | `/api/accounts/:id/debit` | Debit account (internal) |
| POST | `/api/accounts/:id/credit` | Credit account (internal) |
| PATCH | `/api/accounts/:id/status` | Update account status (admin) |

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
3. cp .env.example .env
Update .env with your configuration

Run database migrations:

bash
psql -U postgres -d account_service -f init-db.sql
Start the service:

bash
npm run dev
Docker
Build and run with Docker:

bash
# Build
docker build -t account-service .

# Run
docker run -p 3003:3003 --env-file .env account-service

# With docker-compose
docker-compose up account-service
Testing
bash
# Run tests
npm test

# Run tests with watch
npm run test:watch

# View coverage
open coverage/lcov-report/index.html
API Examples
Create Account
bash
curl -X POST http://localhost:3003/api/accounts \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "type": "savings",
    "currency": "USD",
    "interestRate": 2.5,
    "initialDeposit": 1000
  }'
Debit Account
bash
curl -X POST http://localhost:3003/api/accounts/123e4567-e89b-12d3-a456-426614174001/debit \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100,
    "version": 1,
    "transactionId": "123e4567-e89b-12d3-a456-426614174002",
    "description": "ATM withdrawal"
  }'
Database Schema
sql
CREATE TABLE accounts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL,
  account_no   VARCHAR(16) NOT NULL UNIQUE,
  ifsc_code    VARCHAR(11) DEFAULT 'NBNK0000001',
  type         VARCHAR(20) NOT NULL,
  balance      NUMERIC(15,2) DEFAULT 0.00,
  currency     CHAR(3) DEFAULT 'USD',
  status       VARCHAR(20) DEFAULT 'active',
  interest_rate NUMERIC(5,2),
  version      INTEGER DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
Error Handling
All responses follow a consistent format:

json
{
  "success": true,
  "data": {}
}
json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {} // Optional
  }
}
Monitoring
Health check: GET /health

Readiness probe: GET /health/ready

Liveness probe: GET /health/live

Contributing
Please read CONTRIBUTING.md for details on our code of conduct and the process for submitting pull requests.

License
This project is proprietary and confidential.

text

This complete implementation provides:

1. **Full production-ready code** with proper error handling, logging, and validation
2. **Optimistic locking** for race condition prevention
3. **Comprehensive test coverage** for the service layer
4. **Docker multi-stage build** with health checks and non-root user
5. **Proper environment configuration** with .env.example
6. **Database schema** with triggers and constraints
7. **Consistent API response format** as specified
8. **Winston JSON logging** with request IDs
9. **Joi validation** on all request bodies
10. **Graceful shutdown** handling

The service is ready to be deployed and integrated with other microservices in your fintech platform.