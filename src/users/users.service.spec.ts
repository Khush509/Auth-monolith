import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

const mockPrismaService = {
    user: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
    },
};

describe('UsersService', () => {
    let service: UsersService;
    let prisma: typeof mockPrismaService;

    const mockUser = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        username: 'testuser',
        password: 'hashedpassword',
        isEmailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                UsersService,
                { provide: PrismaService, useValue: mockPrismaService },
            ],
        }).compile();

        service = module.get<UsersService>(UsersService);
        prisma = module.get(PrismaService);
        jest.clearAllMocks();
    });

    describe('create', () => {
        it('should create a user successfully', async () => {
            prisma.user.findFirst.mockResolvedValue(null);
            prisma.user.create.mockResolvedValue(mockUser);

            const result = await service.create({
                email: 'test@example.com',
                username: 'testuser',
                password: 'password123',
            });

            expect(result.email).toBe('test@example.com');
            expect(result.id).toBe(mockUser.id);
            expect(prisma.user.create).toHaveBeenCalled();
        });

        it('should throw ConflictException if user exists', async () => {
            prisma.user.findFirst.mockResolvedValue(mockUser);

            await expect(
                service.create({
                    email: 'test@example.com',
                    username: 'testuser',
                }),
            ).rejects.toThrow(ConflictException);
        });
    });

    describe('findAll', () => {
        it('should return array of users', async () => {
            prisma.user.findMany.mockResolvedValue([mockUser]);

            const result = await service.findAll();

            expect(result).toHaveLength(1);
            expect(result[0].email).toBe('test@example.com');
        });
    });

    describe('findOne', () => {
        it('should return a user by id', async () => {
            prisma.user.findUnique.mockResolvedValue(mockUser);

            const result = await service.findOne(mockUser.id);

            expect(result.id).toBe(mockUser.id);
        });

        it('should throw NotFoundException if user not found', async () => {
            prisma.user.findUnique.mockResolvedValue(null);

            await expect(service.findOne('non-existent-id')).rejects.toThrow(
                NotFoundException,
            );
        });
    });

    describe('update', () => {
        it('should update a user successfully', async () => {
            const updatedUser = { ...mockUser, username: 'newusername' };
            prisma.user.findUnique.mockResolvedValue(mockUser);
            prisma.user.findFirst.mockResolvedValue(null);
            prisma.user.update.mockResolvedValue(updatedUser);

            const result = await service.update(mockUser.id, {
                username: 'newusername',
            });

            expect(result.username).toBe('newusername');
        });
    });

    describe('remove', () => {
        it('should delete a user successfully', async () => {
            prisma.user.findUnique.mockResolvedValue(mockUser);
            prisma.user.delete.mockResolvedValue(mockUser);

            await expect(service.remove(mockUser.id)).resolves.not.toThrow();
        });
    });
});
