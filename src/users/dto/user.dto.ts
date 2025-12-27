import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
    @IsEmail()
    email!: string;

    @IsOptional()
    @IsString()
    @MinLength(3)
    username?: string;

    @IsOptional()
    @IsString()
    @MinLength(8)
    password?: string;
}

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @MinLength(3)
    username?: string;

    @IsOptional()
    @IsEmail()
    email?: string;
}

export class UserResponseDto {
    id!: string;
    email!: string;
    username!: string | null;
    isEmailVerified!: boolean;
    createdAt!: Date;
    updatedAt!: Date;
}
