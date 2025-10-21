import authService from '../../src/services/authService';

describe('AuthService', () => {
  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'Test@1234',
        firstName: 'John',
        lastName: 'Doe',
      };

      const result = await authService.register(userData);

      expect(result.user).toBeDefined();
      expect(result.user.email).toBe(userData.email);
      expect(result.tokens).toBeDefined();
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });

    it('should throw error if email already exists', async () => {
      const userData = {
        email: 'duplicate@example.com',
        password: 'Test@1234',
        firstName: 'John',
        lastName: 'Doe',
      };

      await authService.register(userData);

      await expect(authService.register(userData)).rejects.toThrow(
        'User with this email already exists'
      );
    });
  });

  describe('login', () => {
    it('should login successfully with valid credentials', async () => {
      const userData = {
        email: 'login@example.com',
        password: 'Test@1234',
        firstName: 'John',
        lastName: 'Doe',
      };

      await authService.register(userData);

      const result = await authService.login({
        email: userData.email,
        password: userData.password,
      });

      expect(result.user).toBeDefined();
      expect(result.tokens).toBeDefined();
    });

    it('should throw error with invalid credentials', async () => {
      await expect(
        authService.login({
          email: 'nonexistent@example.com',
          password: 'wrong',
        })
      ).rejects.toThrow('Invalid email or password');
    });
  });
});
