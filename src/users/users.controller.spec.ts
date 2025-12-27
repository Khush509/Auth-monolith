import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
};

describe('UsersController', () => {
    let controller: UsersController;
    let service: typeof mockUsersService;

    const mockUserResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        username: 'testuser',
        isEmailVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            controllers: [UsersController],
            providers: [{ provide: UsersService, useValue: mockUsersService }],
        }).compile();

        controller = module.get<UsersController>(UsersController);
        service = module.get(UsersService);
        jest.clearAllMocks();
    });

    describe('create', () => {
        it('should create a user', async () => {
            service.create.mockResolvedValue(mockUserResponse);

            const result = await controller.create({
                email: 'test@example.com',
                username: 'testuser',
            });

            expect(result).toEqual(mockUserResponse);
            expect(service.create).toHaveBeenCalledWith({
                email: 'test@example.com',
                username: 'testuser',
            });
        });
    });

    describe('findAll', () => {
        it('should return array of users', async () => {
            service.findAll.mockResolvedValue([mockUserResponse]);

            const result = await controller.findAll();

            expect(result).toHaveLength(1);
        });
    });

    describe('findOne', () => {
        it('should return a user by id', async () => {
            service.findOne.mockResolvedValue(mockUserResponse);

            const result = await controller.findOne(mockUserResponse.id);

            expect(result.id).toBe(mockUserResponse.id);
        });
    });

    describe('update', () => {
        it('should update a user', async () => {
            const updatedUser = { ...mockUserResponse, username: 'newname' };
            service.update.mockResolvedValue(updatedUser);

            const result = await controller.update(mockUserResponse.id, {
                username: 'newname',
            });

            expect(result.username).toBe('newname');
        });
    });

    describe('remove', () => {
        it('should delete a user', async () => {
            service.remove.mockResolvedValue(undefined);

            await expect(
                controller.remove(mockUserResponse.id),
            ).resolves.not.toThrow();
        });
    });
});
