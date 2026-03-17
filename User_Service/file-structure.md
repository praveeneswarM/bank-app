user-service/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── logger.js
│   │   ├── rabbitmq.js
│   │   └── constants.js
│   ├── controllers/
│   │   ├── user.controller.js
│   │   └── health.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── admin.middleware.js
│   │   ├── error.middleware.js
│   │   └── upload.middleware.js
│   ├── models/
│   │   └── user.model.js
│   ├── routes/
│   │   ├── user.routes.js
│   │   └── health.routes.js
│   ├── services/
│   │   ├── user.service.js
│   │   └── rabbitmq.service.js
│   ├── utils/
│   │   ├── validation.js
│   │   └── response.js
│   ├── consumers/
│   │   └── event.consumer.js
│   └── server.js
├── uploads/
├── tests/
│   ├── unit/
│   │   └── user.service.test.js
│   └── integration/
│       └── user.routes.test.js
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── jest.config.js