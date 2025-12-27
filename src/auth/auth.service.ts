import {
    Injectable,
    UnauthorizedException,
    ConflictException,
    BadRequestException,
    Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import {
    RegisterDto,
    LoginDto,
    LoginWithUsernameDto,
    RequestOtpDto,
    VerifyOtpDto,
    AuthResponseDto,
    JwtPayload,
} from './dto/auth.dto';
import type { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
    ) { }

    async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
        const existingUser = await this.usersService.findByEmail(registerDto.email);
        if (existingUser) {
            throw new ConflictException('User with this email already exists');
        }

        if (registerDto.username) {
            const existingUsername = await this.usersService.findByUsername(
                registerDto.username,
            );
            if (existingUsername) {
                throw new ConflictException('Username already taken');
            }
        }

        const hashedPassword = await bcrypt.hash(registerDto.password, 10);

        // Atomic transaction: create user and auth identity together
        const user = await this.prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    email: registerDto.email,
                    username: registerDto.username,
                    password: hashedPassword,
                },
            });

            await tx.authIdentity.create({
                data: {
                    provider: 'local',
                    providerId: newUser.email,
                    userId: newUser.id,
                },
            });

            return newUser;
        });

        this.logger.log(`User registered: ${user.email}`);
        return this.generateAuthResponse(user);
    }

    async login(loginDto: LoginDto): Promise<AuthResponseDto> {
        const user = await this.usersService.findByEmail(loginDto.email);
        if (!user || !user.password) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isPasswordValid = await bcrypt.compare(
            loginDto.password,
            user.password,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        this.logger.log(`User logged in: ${user.email}`);
        return this.generateAuthResponse(user);
    }

    async loginWithUsername(
        loginDto: LoginWithUsernameDto,
    ): Promise<AuthResponseDto> {
        const user = await this.usersService.findByUsername(loginDto.username);
        if (!user || !user.password) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const isPasswordValid = await bcrypt.compare(
            loginDto.password,
            user.password,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Invalid credentials');
        }

        this.logger.log(`User logged in via username: ${user.username}`);
        return this.generateAuthResponse(user);
    }

    async requestOtp(requestOtpDto: RequestOtpDto): Promise<{ message: string }> {
        // Delete any existing OTPs for this email
        await this.prisma.otp.deleteMany({
            where: { email: requestOtpDto.email },
        });

        // Generate 6-digit OTP
        const code = crypto.randomInt(100000, 999999).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        await this.prisma.otp.create({
            data: {
                email: requestOtpDto.email,
                code,
                type: 'LOGIN',
                expiresAt,
            },
        });

        // TODO: Integrate with email service (e.g., SendGrid, AWS SES)
        this.logger.log(`OTP requested for: ${requestOtpDto.email}`);

        return { message: 'OTP sent successfully' };
    }

    async verifyOtp(verifyOtpDto: VerifyOtpDto): Promise<AuthResponseDto> {
        const otp = await this.prisma.otp.findFirst({
            where: {
                email: verifyOtpDto.email,
                code: verifyOtpDto.code,
                type: 'LOGIN',
                expiresAt: { gte: new Date() },
            },
        });

        if (!otp) {
            throw new BadRequestException('Invalid or expired OTP');
        }

        // Atomic transaction: delete OTP, find/create user, create identity
        const user = await this.prisma.$transaction(async (tx) => {
            // Delete the used OTP
            await tx.otp.delete({ where: { id: otp.id } });

            // Find or create user
            let existingUser = await tx.user.findUnique({
                where: { email: verifyOtpDto.email },
            });

            if (!existingUser) {
                existingUser = await tx.user.create({
                    data: {
                        email: verifyOtpDto.email,
                        isEmailVerified: true,
                    },
                });

                await tx.authIdentity.create({
                    data: {
                        provider: 'otp',
                        providerId: existingUser.email,
                        userId: existingUser.id,
                    },
                });
            } else {
                // Mark email as verified
                existingUser = await tx.user.update({
                    where: { id: existingUser.id },
                    data: { isEmailVerified: true },
                });
            }

            return existingUser;
        });

        this.logger.log(`OTP verified for: ${user.email}`);
        return this.generateAuthResponse(user);
    }

    async validateUser(email: string, password: string): Promise<Omit<User, 'password'> | null> {
        const user = await this.usersService.findByEmail(email);
        if (user && user.password) {
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (isPasswordValid) {
                const { password: _, ...result } = user;
                return result;
            }
        }
        return null;
    }

    private generateAuthResponse(user: User): AuthResponseDto {
        const payload: JwtPayload = {
            sub: user.id,
            email: user.email,
            username: user.username ?? undefined,
        };

        return {
            accessToken: this.jwtService.sign(payload),
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                isEmailVerified: user.isEmailVerified,
            },
        };
    }
}
