import { Controller, Post, Body, Res, Get, Req, UnauthorizedException, HttpCode } from '@nestjs/common';
import { Response, Request } from 'express';

import { AuthService } from './auth.service';

import { LoginDto, RefreshDto } from './dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const { accessToken: googleAccessToken } = loginDto as any;  

    if (!googleAccessToken) {
      throw new UnauthorizedException('Access token is required');
    }

    const { user, accessToken, refreshToken } = await this.authService.loginWithGoogle(googleAccessToken);

    // Set HTTP-only cookie with the access token
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      maxAge: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900000', 10), // matches access token expiry in ms
      path: '/',
    };

    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    const refreshTokenName = process.env.REFRESH_TOKEN_NAME || 'refresh_token';

    res.cookie(accessTokenName, accessToken, cookieOptions);

    const refreshCookieOptions = {
      ...cookieOptions,
      maxAge: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800000', 10),
    };

    res.cookie(refreshTokenName, refreshToken, refreshCookieOptions);

    return res.json({
      success: true,
      user,
      accessToken,
      refreshToken,
    });
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Res() res: Response) {
    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    const refreshTokenName = process.env.REFRESH_TOKEN_NAME || 'refresh_token';

    const clearCookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      path: '/',
    };

    res.clearCookie(accessTokenName, clearCookieOptions);
    res.clearCookie(refreshTokenName, clearCookieOptions);

    return res.json({ success: true });
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res() res: Response, @Body() body?: any) {
    const refreshTokenName = process.env.REFRESH_TOKEN_NAME || 'refresh_token';
    const refreshToken = req.cookies?.[refreshTokenName] ?? body?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }
    
    const user = await this.authService.verifyRefreshToken(refreshToken);
    const newAccessToken = await this.authService.generateAccessToken(user);
    const newRefreshToken = await this.authService.generateRefreshToken(user);

    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      maxAge: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900000', 10), // matches access token expiry in ms
      path: '/',
    };

    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    res.cookie(accessTokenName, newAccessToken, cookieOptions);

    const refreshCookieOptions = {
      ...cookieOptions,
      maxAge: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800000', 10),
    };

    res.cookie(refreshTokenName, newRefreshToken, refreshCookieOptions);

    return res.json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  }

  @Get('verify')
  async verify(@Req() req: Request) {
    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    const cookieToken = req.cookies?.[accessTokenName];
    const authHeader = req.headers?.authorization;
    const accessToken = cookieToken ?? (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

    if (!accessToken) {
      throw new UnauthorizedException('No access token');
    }

    const user = await this.authService.verifyAccessToken(accessToken);
    return { user };
  }

  @Get('me')
  async getCurrentUser(@Req() req: Request) {
    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    const cookieToken = req.cookies?.[accessTokenName];
    const authHeader = req.headers?.authorization;
    const accessToken = cookieToken ?? (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined);

    if (!accessToken) {
      throw new UnauthorizedException('Not authenticated');
    }

    const user = await this.authService.verifyAccessToken(accessToken);

    return { user };
  }
}
