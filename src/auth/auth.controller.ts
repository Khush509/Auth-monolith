import {
    Controller,
    Post,
    Body,
    HttpCode,
    HttpStatus,
    UseGuards,
    Get,
    Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import {
    RegisterDto,
    LoginDto,
    LoginWithUsernameDto,
    RequestOtpDto,
    VerifyOtpDto,
    AuthResponseDto,
} from './dto/auth.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
        return this.authService.register(registerDto);
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
        return this.authService.login(loginDto);
    }

    @Post('login/username')
    @HttpCode(HttpStatus.OK)
    loginWithUsername(
        @Body() loginDto: LoginWithUsernameDto,
    ): Promise<AuthResponseDto> {
        return this.authService.loginWithUsername(loginDto);
    }

    @Post('otp/request')
    @HttpCode(HttpStatus.OK)
    requestOtp(@Body() requestOtpDto: RequestOtpDto): Promise<{ message: string }> {
        return this.authService.requestOtp(requestOtpDto);
    }

    @Post('otp/verify')
    @HttpCode(HttpStatus.OK)
    verifyOtp(@Body() verifyOtpDto: VerifyOtpDto): Promise<AuthResponseDto> {
        return this.authService.verifyOtp(verifyOtpDto);
    }

    @UseGuards(JwtAuthGuard)
    @Get('profile')
    getProfile(@Req() req: Request) {
        return req.user;
    }
}
