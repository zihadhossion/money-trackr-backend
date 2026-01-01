import { Controller, Post, Body, Res, Get, Req, UnauthorizedException } from '@nestjs/common';
import { Response, Request } from 'express';
import { IsString, IsNotEmpty } from 'class-validator';
import { AuthService } from './auth.service';

class LoginDto {
  @IsString()
  @IsNotEmpty()
  idToken: string;
}

class RefreshDto {
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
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

    const { user, accessToken, refreshToken } = await this.authService.loginWithGoogle(idToken);

    // Set HTTP-only cookie with the access token
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      maxAge: 15 * 60 * 1000, // 15 minutes (matches access token expiry)
      path: '/',
    };

    res.cookie('access_token', accessToken, cookieOptions);

    return res.json({
      success: true,
      user,
      refreshToken, // Refresh token returned in body as requested
    });
  }

  @Post('logout')
  async logout(@Res() res: Response) {
    res.clearCookie('access_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      path: '/',
    });

    return res.json({ success: true });
  }

  @Post('refresh')
  async refresh(@Body() refreshDto: RefreshDto, @Res() res: Response) {
    const { refreshToken } = refreshDto;
    
    const user = await this.authService.verifyRefreshToken(refreshToken);
    const newAccessToken = await this.authService.generateAccessToken(user);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      maxAge: 15 * 60 * 1000, // 15 minutes
      path: '/',
    };

    res.cookie('access_token', newAccessToken, cookieOptions);

    return res.json({
      success: true,
      user,
    });
  }

  @Get('verify')
  async verify(@Req() req: Request) {
    const accessToken = req.cookies?.access_token;

    if (!accessToken) {
      throw new UnauthorizedException('No access token');
    }

    const user = await this.authService.verifyAccessToken(accessToken);
    return { user };
  }

  @Get('me')
  async getCurrentUser(@Req() req: Request) {
    const accessToken = req.cookies?.access_token;

    if (!accessToken) {
      throw new UnauthorizedException('Not authenticated');
    }

    const user = await this.authService.verifyAccessToken(accessToken);

    return { user };
  }
}
