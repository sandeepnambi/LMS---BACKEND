import request from 'supertest';
import app from '../../src/app';

describe('User Integration Tests', () => {
  describe('POST /api/v1/users/register', () => {
    it('should register a new user', async () => {
      const response = await request(app)
        .post('/api/v1/users/register')
        .send({
          email: 'newuser@example.com',
          password: 'Test@1234',
          firstName: 'Jane',
          lastName: 'Smith',
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toBeDefined();
      expect(response.body.data.tokens).toBeDefined();
    });

    it('should return 400 for invalid email', async () => {
      const response = await request(app)
        .post('/api/v1/users/register')
        .send({
          email: 'invalid-email',
          password: 'Test@1234',
          firstName: 'Jane',
          lastName: 'Smith',
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/v1/users/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/v1/users/register').send({
        email: 'logintest@example.com',
        password: 'Test@1234',
        firstName: 'Test',
        lastName: 'User',
      });
    });

    it('should login successfully', async () => {
      const response = await request(app)
        .post('/api/v1/users/login')
        .send({
          email: 'logintest@example.com',
          password: 'Test@1234',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.tokens).toBeDefined();
    });
  });
});
