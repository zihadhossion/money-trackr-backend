import { Controller, Post, Body, Res, Get, Req, UnauthorizedException, HttpCode } from '@nestjs/common';
import { Response, Request } from 'express';

import { AuthService } from './auth.service';
import { LoginDto } from './dto';
import { extractBearerToken } from '../common/utils/auth.util';

@Controller('auth')
export class AuthController {
  private readonly accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
  private readonly refreshTokenName = process.env.REFRESH_TOKEN_NAME || 'refresh_token';

  constructor(private readonly authService: AuthService) {}

  private buildBaseCookieOptions() {
    return {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' as const : 'lax' as const,
      path: '/',
    };
  }

  private async resolveCurrentUser(req: Request) {
    const accessToken = extractBearerToken(req, this.accessTokenName);
    if (!accessToken) {
      throw new UnauthorizedException('No access token');
    }
    return this.authService.verifyAccessToken(accessToken);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() loginDto: LoginDto, @Res() res: Response) {
    const { accessToken: googleAccessToken, credential } = loginDto as any;

    if (!googleAccessToken && !credential) {
      throw new UnauthorizedException('Access token or credential is required');
    }

    const { user, accessToken, refreshToken } = await this.authService.loginWithGoogle({
      accessToken: googleAccessToken,
      idToken: credential,
    });

    const base = this.buildBaseCookieOptions();
    res.cookie(this.accessTokenName, accessToken, {
      ...base,
      maxAge: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900000', 10),
    });
    res.cookie(this.refreshTokenName, refreshToken, {
      ...base,
      maxAge: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800000', 10),
    });

    return res.json({ success: true, user, accessToken, refreshToken });
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@Res() res: Response) {
    const base = this.buildBaseCookieOptions();
    res.clearCookie(this.accessTokenName, base);
    res.clearCookie(this.refreshTokenName, base);
    return res.json({ success: true });
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res() res: Response, @Body() body?: any) {
    const refreshToken = req.cookies?.[this.refreshTokenName] ?? body?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    const user = await this.authService.verifyRefreshToken(refreshToken);
    const newAccessToken = await this.authService.generateAccessToken(user);
    const newRefreshToken = await this.authService.generateRefreshToken(user);

    const base = this.buildBaseCookieOptions();
    res.cookie(this.accessTokenName, newAccessToken, {
      ...base,
      maxAge: parseInt(process.env.JWT_ACCESS_EXPIRES_IN || '900000', 10),
    });
    res.cookie(this.refreshTokenName, newRefreshToken, {
      ...base,
      maxAge: parseInt(process.env.JWT_REFRESH_EXPIRES_IN || '604800000', 10),
    });

    return res.json({ success: true, accessToken: newAccessToken, refreshToken: newRefreshToken });
  }

  @Get('verify')
  async verify(@Req() req: Request) {
    const user = await this.resolveCurrentUser(req);
    return { user };
  }

  @Get('me')
  async getCurrentUser(@Req() req: Request) {
    const user = await this.resolveCurrentUser(req);
    return { user };
  }
}
