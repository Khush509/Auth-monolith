import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';

// Create a transaction mock that executes the callback with the same prisma mock
const createTransactionMock = (prismaMock: any) => {
    return jest.fn().mockImplementation((callback) => callback(prismaMock));
};

const mockPrismaService = {
    user: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
    },
    authIdentity: {
        create: jest.fn(),
    },
    otp: {
        findFirst: jest.fn(),
        deleteMany: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
    },
    $transaction: jest.fn(),
};

// Set up $transaction to pass through to the callback with the mock
mockPrismaService.$transaction = createTransactionMock(mockPrismaService);

const mockUsersService = {
    findByEmail: jest.fn(),
    findByUsername: jest.fn(),
};

const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock-jwt-token'),
};

describe('AuthService', () => {
    let service: AuthService;

    const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        username: 'testuser',
        password: '$2b$10$hashedpassword',
        isEmailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AuthService,
                { provide: PrismaService, useValue: mockPrismaService },
                { provide: UsersService, useValue: mockUsersService },
                { provide: JwtService, useValue: mockJwtService },
            ],
        }).compile();

        service = module.get<AuthService>(AuthService);
        jest.clearAllMocks();
        // Reset $transaction mock after clearAllMocks
        mockPrismaService.$transaction = createTransactionMock(mockPrismaService);
    });

    describe('register', () => {
        it('should register a new user successfully', async () => {
            mockUsersService.findByEmail.mockResolvedValue(null);
            mockUsersService.findByUsername.mockResolvedValue(null);
            mockPrismaService.user.create.mockResolvedValue(mockUser);
            mockPrismaService.authIdentity.create.mockResolvedValue({});

            const result = await service.register({
                email: 'test@example.com',
                username: 'testuser',
                password: 'password123',
            });

            expect(result.accessToken).toBe('mock-jwt-token');
            expect(result.user.email).toBe('test@example.com');
            expect(mockPrismaService.$transaction).toHaveBeenCalled();
        });

        it('should throw ConflictException if email exists', async () => {
            mockUsersService.findByEmail.mockResolvedValue(mockUser);

            await expect(
                service.register({
                    email: 'test@example.com',
                    password: 'password123',
                }),
            ).rejects.toThrow(ConflictException);
        });

        it('should throw ConflictException if username exists', async () => {
            mockUsersService.findByEmail.mockResolvedValue(null);
            mockUsersService.findByUsername.mockResolvedValue(mockUser);

            await expect(
                service.register({
                    email: 'new@example.com',
                    username: 'testuser',
                    password: 'password123',
                }),
            ).rejects.toThrow(ConflictException);
        });
    });

    describe('login', () => {
        it('should throw UnauthorizedException for invalid credentials', async () => {
            mockUsersService.findByEmail.mockResolvedValue(null);

            await expect(
                service.login({ email: 'test@example.com', password: 'wrong' }),
            ).rejects.toThrow(UnauthorizedException);
        });

        it('should throw UnauthorizedException if user has no password', async () => {
            mockUsersService.findByEmail.mockResolvedValue({ ...mockUser, password: null });

            await expect(
                service.login({ email: 'test@example.com', password: 'password' }),
            ).rejects.toThrow(UnauthorizedException);
        });
    });

    describe('loginWithUsername', () => {
        it('should throw UnauthorizedException for invalid username', async () => {
            mockUsersService.findByUsername.mockResolvedValue(null);

            await expect(
                service.loginWithUsername({ username: 'unknown', password: 'wrong' }),
            ).rejects.toThrow(UnauthorizedException);
        });
    });

    describe('requestOtp', () => {
        it('should create and return OTP message', async () => {
            mockPrismaService.otp.deleteMany.mockResolvedValue({});
            mockPrismaService.otp.create.mockResolvedValue({});

            const result = await service.requestOtp({ email: 'test@example.com' });

            expect(result.message).toBe('OTP sent successfully');
            expect(mockPrismaService.otp.deleteMany).toHaveBeenCalledWith({
                where: { email: 'test@example.com' },
            });
        });
    });

    describe('verifyOtp', () => {
        it('should throw BadRequestException for invalid OTP', async () => {
            mockPrismaService.otp.findFirst.mockResolvedValue(null);

            await expect(
                service.verifyOtp({ email: 'test@example.com', code: '123456' }),
            ).rejects.toThrow(BadRequestException);
        });

        it('should verify OTP and create new user if not exists', async () => {
            const mockOtp = { id: 'otp-id', email: 'new@example.com', code: '123456' };
            const newUser = { ...mockUser, email: 'new@example.com', isEmailVerified: true };

            mockPrismaService.otp.findFirst.mockResolvedValue(mockOtp);
            mockPrismaService.otp.delete.mockResolvedValue({});
            mockPrismaService.user.findUnique.mockResolvedValue(null);
            mockPrismaService.user.create.mockResolvedValue(newUser);
            mockPrismaService.authIdentity.create.mockResolvedValue({});

            const result = await service.verifyOtp({ email: 'new@example.com', code: '123456' });

            expect(result.accessToken).toBe('mock-jwt-token');
            expect(mockPrismaService.$transaction).toHaveBeenCalled();
        });

        it('should verify OTP and update existing user', async () => {
            const mockOtp = { id: 'otp-id', email: 'test@example.com', code: '123456' };
            const updatedUser = { ...mockUser, isEmailVerified: true };

            mockPrismaService.otp.findFirst.mockResolvedValue(mockOtp);
            mockPrismaService.otp.delete.mockResolvedValue({});
            mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
            mockPrismaService.user.update.mockResolvedValue(updatedUser);

            const result = await service.verifyOtp({ email: 'test@example.com', code: '123456' });

            expect(result.accessToken).toBe('mock-jwt-token');
            expect(result.user.isEmailVerified).toBe(true);
        });
    });

    describe('validateUser', () => {
        it('should return null for non-existent user', async () => {
            mockUsersService.findByEmail.mockResolvedValue(null);

            const result = await service.validateUser('test@example.com', 'password');

            expect(result).toBeNull();
        });
    });
});
