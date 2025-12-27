import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    loginWithUsername: jest.fn(),
    requestOtp: jest.fn(),
    verifyOtp: jest.fn(),
};

describe('AuthController', () => {
    let controller: AuthController;
    let service: typeof mockAuthService;

    const mockAuthResponse = {
        accessToken: 'mock-jwt-token',
        user: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            email: 'test@example.com',
            username: 'testuser',
            isEmailVerified: false,
        },
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [AuthController],
            providers: [{ provide: AuthService, useValue: mockAuthService }],
        }).compile();

        controller = module.get<AuthController>(AuthController);
        service = module.get(AuthService);
        jest.clearAllMocks();
    });

    describe('register', () => {
        it('should register a new user', async () => {
            service.register.mockResolvedValue(mockAuthResponse);

            const result = await controller.register({
                email: 'test@example.com',
                password: 'password123',
            });

            expect(result.accessToken).toBe('mock-jwt-token');
        });
    });

    describe('login', () => {
        it('should login user with email/password', async () => {
            service.login.mockResolvedValue(mockAuthResponse);

            const result = await controller.login({
                email: 'test@example.com',
                password: 'password123',
            });

            expect(result.accessToken).toBe('mock-jwt-token');
        });
    });

    describe('loginWithUsername', () => {
        it('should login user with username/password', async () => {
            service.loginWithUsername.mockResolvedValue(mockAuthResponse);

            const result = await controller.loginWithUsername({
                username: 'testuser',
                password: 'password123',
            });

            expect(result.accessToken).toBe('mock-jwt-token');
        });
    });

    describe('requestOtp', () => {
        it('should request OTP', async () => {
            service.requestOtp.mockResolvedValue({ message: 'OTP sent successfully' });

            const result = await controller.requestOtp({ email: 'test@example.com' });

            expect(result.message).toBe('OTP sent successfully');
        });
    });

    describe('verifyOtp', () => {
        it('should verify OTP and return auth response', async () => {
            service.verifyOtp.mockResolvedValue(mockAuthResponse);

            const result = await controller.verifyOtp({
                email: 'test@example.com',
                code: '123456',
            });

            expect(result.accessToken).toBe('mock-jwt-token');
        });
    });
});
