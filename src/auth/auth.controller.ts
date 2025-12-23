import { Controller, Post, Body, Res, Get, Req, UnauthorizedException } from '@nestjs/common';
import { Response, Request } from 'express';
import { IsString, IsNotEmpty } from 'class-validator';
import { AuthService } from './auth.service';

class LoginDto {
  @IsString()
  @IsNotEmpty()
  idToken: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const { idToken } = loginDto;  

    if (!idToken) {
      throw new UnauthorizedException('ID token is required');
    }

    const user = await this.authService.loginWithGoogle(idToken);

    // Set HTTP-only cookie with the token
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    };

    res.cookie('session', idToken, cookieOptions);

    return res.json({
      success: true,
      user,
    });
  }

  @Post('logout')
  async logout(@Res() res: Response) {
    res.clearCookie('session', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      path: '/',
    });

    return res.json({ success: true });
  }

  @Get('me')
  async getCurrentUser(@Req() req: Request) {
    const sessionToken = req.cookies?.session;

    if (!sessionToken) {
      throw new UnauthorizedException('Not authenticated');
    }

    const user = await this.authService.verifySession(sessionToken);

    if (!user) {
      throw new UnauthorizedException('Invalid session');
    }

    return { user };
  }
}
