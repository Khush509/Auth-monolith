import {
    Injectable,
    NotFoundException,
    ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto, UserResponseDto } from './dto/user.dto';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) { }

    async create(createUserDto: CreateUserDto): Promise<UserResponseDto> {
        const existingUser = await this.prisma.user.findFirst({
            where: {
                OR: [
                    { email: createUserDto.email },
                    ...(createUserDto.username
                        ? [{ username: createUserDto.username }]
                        : []),
                ],
            },
        });

        if (existingUser) {
            throw new ConflictException('User with this email or username already exists');
        }

        let hashedPassword: string | undefined;
        if (createUserDto.password) {
            hashedPassword = await bcrypt.hash(createUserDto.password, 10);
        }

        const user = await this.prisma.user.create({
            data: {
                email: createUserDto.email,
                username: createUserDto.username,
                password: hashedPassword,
            },
        });

        return this.toResponseDto(user);
    }

    async findAll(): Promise<UserResponseDto[]> {
        const users = await this.prisma.user.findMany({
            orderBy: { createdAt: 'desc' },
        });
        return users.map((user) => this.toResponseDto(user));
    }

    async findOne(id: string): Promise<UserResponseDto> {
        const user = await this.prisma.user.findUnique({
            where: { id },
        });

        if (!user) {
            throw new NotFoundException(`User with ID ${id} not found`);
        }

        return this.toResponseDto(user);
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { email },
        });
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: { username },
        });
    }

    async update(id: string, updateUserDto: UpdateUserDto): Promise<UserResponseDto> {
        await this.findOne(id); // Throws if not found

        if (updateUserDto.email || updateUserDto.username) {
            const existingUser = await this.prisma.user.findFirst({
                where: {
                    AND: [
                        { id: { not: id } },
                        {
                            OR: [
                                ...(updateUserDto.email ? [{ email: updateUserDto.email }] : []),
                                ...(updateUserDto.username
                                    ? [{ username: updateUserDto.username }]
                                    : []),
                            ],
                        },
                    ],
                },
            });

            if (existingUser) {
                throw new ConflictException('Email or username already in use');
            }
        }

        const user = await this.prisma.user.update({
            where: { id },
            data: updateUserDto,
        });

        return this.toResponseDto(user);
    }

    async remove(id: string): Promise<void> {
        await this.findOne(id); // Throws if not found
        await this.prisma.user.delete({
            where: { id },
        });
    }

    async verifyEmail(id: string): Promise<UserResponseDto> {
        const user = await this.prisma.user.update({
            where: { id },
            data: { isEmailVerified: true },
        });
        return this.toResponseDto(user);
    }

    private toResponseDto(user: User): UserResponseDto {
        return {
            id: user.id,
            email: user.email,
            username: user.username,
            isEmailVerified: user.isEmailVerified,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }
}
