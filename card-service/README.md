card-service/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── logger.js
│   │   └── encryption.js
│   ├── controllers/
│   │   ├── cardController.js
│   │   └── healthController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── requestContext.js
│   │   └── validation.js
│   ├── models/
│   │   ├── Card.js
│   │   └── Transaction.js
│   ├── routes/
│   │   ├── cardRoutes.js
│   │   └── healthRoutes.js
│   ├── services/
│   │   ├── cardService.js
│   │   ├── encryptionService.js
│   │   └── accountClient.js
│   ├── utils/
│   │   ├── constants.js
│   │   └── validators.js
│   ├── app.js
│   └── server.js
├── tests/
│   ├── unit/
│   │   └── cardService.test.js
│   └── setup.js
├── migrations/
│   └── 001_initial_schema.sql
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── README.md