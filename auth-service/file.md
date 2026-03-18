auth-service/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── redis.js
│   │   ├── rabbitmq.js
│   │   └── logger.js
│   ├── models/
│   │   └── User.js
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── token.service.js
│   │   └── user.service.js
│   ├── controllers/
│   │   └── auth.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── validation.middleware.js
│   │   └── error.middleware.js
│   ├── validations/
│   │   └── auth.validation.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   └── generateRequestId.js
│   ├── routes/
│   │   └── auth.routes.js
│   └── server.js
├── tests/
│   ├── unit/
│   │   └── auth.service.test.js
│   └── setup.js
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── docker-compose.yml (snippet)