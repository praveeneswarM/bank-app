account-service/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── logger.js
│   │   └── constants.js
│   ├── controllers/
│   │   ├── accountController.js
│   │   └── healthController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   ├── requestId.js
│   │   └── validation.js
│   ├── models/
│   │   └── accountModel.js
│   ├── routes/
│   │   ├── accountRoutes.js
│   │   └── healthRoutes.js
│   ├── services/
│   │   └── accountService.js
│   ├── utils/
│   │   ├── generators.js
│   │   └── validators.js
│   ├── validations/
│   │   └── accountValidation.js
│   └── server.js
├── tests/
│   ├── unit/
│   │   └── accountService.test.js
│   └── setup/
│       └── jest.setup.js
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md