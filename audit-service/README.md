audit-service/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── logger.js
│   │   └── rabbitmq.js
│   ├── controllers/
│   │   ├── audit.controller.js
│   │   └── report.controller.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validator.js
│   ├── models/
│   │   └── audit.model.js
│   ├── routes/
│   │   ├── audit.routes.js
│   │   └── report.routes.js
│   ├── services/
│   │   ├── audit.service.js
│   │   ├── rabbitmq.consumer.js
│   │   └── report.service.js
│   ├── utils/
│   │   ├── csvGenerator.js
│   │   └── pagination.js
│   ├── validations/
│   │   ├── audit.validation.js
│   │   └── report.validation.js
│   ├── app.js
│   └── server.js
├── tests/
│   ├── unit/
│   │   ├── audit.service.test.js
│   │   └── report.service.test.js
│   └── integration/
│       └── api.test.js
├── scripts/
│   └── init-db.sql
├── .env.example
├── .gitignore
├── Dockerfile
├── package.json
└── README.md
  
