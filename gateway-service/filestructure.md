gateway-service/
├── src/
│   ├── config/
│   │   ├── constants.js
│   │   ├── database.js
│   │   ├── logger.js
│   │   ├── redis.js
│   │   └── routes.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   ├── proxy.js
│   │   ├── rateLimiter.js
│   │   ├── requestId.js
│   │   └── validation.js
│   ├── models/
│   │   └── RequestLog.js
│   ├── services/
│   │   ├── jwtService.js
│   │   ├── logService.js
│   │   └── proxyService.js
│   ├── utils/
│   │   └── helpers.js
│   ├── routes/
│   │   └── health.js
│   └── server.js
├── tests/
│   ├── unit/
│   │   ├── jwtService.test.js
│   │   ├── logService.test.js
│   │   └── proxyService.test.js
│   └── setup.js
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── jest.config.js
└── package.json