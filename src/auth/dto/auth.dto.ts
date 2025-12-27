import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

// Registration
export class RegisterDto {
    @IsEmail()
    email!: string;

    @IsOptional()
    @IsString()
    @MinLength(3)
    username?: string;

    @IsString()
    @MinLength(8)
    password!: string;
}

// Login with email/password
export class LoginDto {
    @IsEmail()
    email!: string;

    @IsString()
    @IsNotEmpty()
    password!: string;
}

// Login with username/password
export class LoginWithUsernameDto {
    @IsString()
    @IsNotEmpty()
    username!: string;

    @IsString()
    @IsNotEmpty()
    password!: string;
}

// OTP Request
export class RequestOtpDto {
    @IsEmail()
    email!: string;
}

// OTP Verification
export class VerifyOtpDto {
    @IsEmail()
    email!: string;

    @IsString()
    @MinLength(6)
    code!: string;
}

// Auth Response
export class AuthResponseDto {
    accessToken!: string;
    user!: {
        id: string;
        email: string;
        username: string | null;
        isEmailVerified: boolean;
    };
}

// Token Payload Interface
export interface JwtPayload {
    sub: string;
    email: string;
    username?: string;
}
