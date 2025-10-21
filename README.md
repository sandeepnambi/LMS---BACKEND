# LMS Backend - Advanced Learning Management System

A robust, production-grade Learning Management System backend built with Node.js, TypeScript, MongoDB, and BullMQ for background job processing.

## 🚀 Features

- **User Management**: Registration, authentication, role-based access control (Admin, Instructor, Student)
- **Course Management**: CRUD operations, modules, enrollment limits, prerequisites
- **Enrollment System**: Student enrollment, progress tracking, course completion
- **Assessments & Submissions**: Quizzes, assignments, exams with auto-grading support
- **Content Ingestion**: External API integration (Open Library, OpenAlex, OpenTDB)
- **Background Jobs**: Asynchronous processing with BullMQ (content ingestion, emails, analytics)
- **Analytics**: Course performance, learner progress, assessment statistics
- **File Upload**: AWS S3 integration for media storage
- **API Documentation**: Auto-generated Swagger UI docs
- **Security**: JWT authentication, input validation (Zod), rate limiting, helmet
- **Logging**: Structured logging with correlation IDs for request tracing
- **Testing**: Comprehensive unit, integration, and e2e tests

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- MongoDB >= 5.0
- Redis >= 6.0 (for BullMQ)

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, TypeScript
- **Database**: MongoDB with Mongoose ODM
- **Queue**: BullMQ with Redis
- **Authentication**: JWT, bcrypt.js
- **Validation**: Zod
- **Logging**: Winston
- **Testing**: Jest, Supertest
- **Documentation**: Swagger UI
- **Containerization**: Docker, Docker Compose

## 📦 Installation

1. **Clone the repository**

```bash
cd lms-backend
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
- MongoDB connection string
- JWT secrets
- Redis configuration
- AWS S3 credentials (optional)
- External API keys

4. **Start MongoDB and Redis** (if not using Docker)

```bash
# MongoDB
mongod

# Redis
redis-server
```

## 🚀 Running the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

### Using Docker Compose

```bash
npm run docker:dev
```

This will start:
- MongoDB
- Redis
- LMS Backend API
- BullMQ Workers

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run integration tests
npm run test:integration

# Run e2e tests
npm run test:e2e

# Generate coverage report
npm test -- --coverage
```

## 📚 API Documentation

Once the server is running, access the Swagger documentation at:

```
http://localhost:5000/api-docs
```

## 🔑 API Endpoints

### Authentication & Users
- `POST /api/v1/users/register` - Register new user
- `POST /api/v1/users/login` - Login
- `POST /api/v1/users/refresh-token` - Refresh access token
- `POST /api/v1/users/logout` - Logout
- `GET /api/v1/users/profile` - Get user profile
- `PATCH /api/v1/users/profile` - Update profile
- `POST /api/v1/users/change-password` - Change password

### Courses
- `GET /api/v1/courses` - List all courses
- `GET /api/v1/courses/:id` - Get course details
- `POST /api/v1/courses` - Create course (Instructor/Admin)
- `PATCH /api/v1/courses/:id` - Update course (Instructor/Admin)
- `DELETE /api/v1/courses/:id` - Delete course (Instructor/Admin)
- `POST /api/v1/courses/:id/modules` - Add module (Instructor/Admin)

### Enrollments
- `POST /api/v1/enrollments` - Enroll in course
- `GET /api/v1/enrollments/my-enrollments` - Get my enrollments
- `GET /api/v1/enrollments/:id` - Get enrollment details
- `PATCH /api/v1/enrollments/:id/progress` - Update progress
- `POST /api/v1/enrollments/:id/drop` - Drop enrollment

### Assessments
- `GET /api/v1/assessments/:id` - Get assessment
- `GET /api/v1/assessments/course/:courseId` - Get course assessments
- `POST /api/v1/assessments` - Create assessment (Instructor/Admin)
- `PATCH /api/v1/assessments/:id` - Update assessment (Instructor/Admin)
- `DELETE /api/v1/assessments/:id` - Delete assessment (Instructor/Admin)
- `POST /api/v1/assessments/:id/publish` - Publish assessment (Instructor/Admin)

### Submissions
- `POST /api/v1/submissions` - Submit assessment
- `GET /api/v1/submissions/:id` - Get submission
- `GET /api/v1/submissions/assessment/:assessmentId/my-submissions` - Get my submissions
- `POST /api/v1/submissions/:id/grade` - Grade submission (Instructor/Admin)

### Content
- `GET /api/v1/content/search` - Search content
- `GET /api/v1/content/:id` - Get content
- `PATCH /api/v1/content/:id` - Update content (Admin)
- `DELETE /api/v1/content/:id` - Delete content (Admin)

## 🔧 Background Workers

The application uses BullMQ for background job processing:

### Content Worker
Handles external content ingestion from:
- Open Library (books)
- OpenAlex (academic articles)
- OpenTDB (quiz questions)

### Email Worker
Processes email notifications:
- Enrollment confirmations
- Assessment reminders
- Grade notifications

### Analytics Worker
Generates complex analytics reports:
- Course performance metrics
- Learner progress reports
- Assessment statistics

Start workers separately:
```bash
npm run start:worker
```

## 📊 Analytics

The system provides comprehensive analytics through aggregation pipelines:

- **Course Analytics**: Performance metrics, enrollment trends, completion rates
- **Learner Analytics**: Progress tracking, performance summaries, learning streaks
- **Assessment Analytics**: Score distributions, passing rates, question analysis

## 🐳 Docker Support

### Build Docker Image

```bash
npm run docker:build
```

### Run with Docker Compose

```bash
docker-compose up
```

Services included:
- `mongodb`: MongoDB database
- `redis`: Redis for BullMQ
- `app`: Main API server
- `worker`: Background job workers

## 📁 Project Structure

```
lms-backend/
├── src/
│   ├── analytics/          # Analytics aggregation pipelines
│   ├── config/             # Configuration management
│   ├── controllers/        # Request handlers
│   ├── ingestion/          # External API clients
│   ├── middlewares/        # Express middlewares
│   ├── models/             # Mongoose models
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   ├── utils/              # Utility functions
│   ├── workers/            # BullMQ workers
│   ├── app.ts              # Express app setup
│   └── server.ts           # Server bootstrap
├── tests/                  # Test files
├── .env.example            # Environment template
├── docker-compose.yml      # Docker services
├── Dockerfile              # Production Docker image
├── jest.config.js          # Jest configuration
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript config
└── README.md               # Documentation
```

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- Input validation with Zod
- Rate limiting
- Helmet for security headers
- CORS configuration
- Environment variable validation

## 🌍 Environment Variables

See `.env.example` for all required and optional environment variables.

Key variables:
- `MONGODB_URI`: MongoDB connection string
- `REDIS_HOST`, `REDIS_PORT`: Redis configuration
- `JWT_SECRET`, `JWT_REFRESH_SECRET`: JWT signing keys
- `AWS_*`: AWS S3 credentials (optional)
- External API configurations

## 📝 Logging

Structured logging with Winston:
- Console output with colors (development)
- File-based logs with rotation
- Correlation IDs for request tracing
- Separate error and exception logs

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License

## 👥 Team

LMS Development Team

## 📞 Support

For support, email support@lms.com or open an issue.

## 🎯 Roadmap

- [ ] Real-time notifications with WebSockets
- [ ] Video streaming integration
- [ ] Advanced grading algorithms
- [ ] Peer review system
- [ ] Discussion forums
- [ ] Certificate generation
- [ ] Payment integration
- [ ] Mobile app API support

---

Built with ❤️ by the LMS Team
