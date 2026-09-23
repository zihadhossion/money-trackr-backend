import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthUserDto } from './dto';
import { OAuth2Client } from 'google-auth-library';
import { I18nService } from 'nestjs-i18n';
import { getCurrentLang } from '../common/utils/i18n.util';

@Injectable()
export class AuthService {
  private googleClient: OAuth2Client;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly i18n: I18nService,
  ) {
    this.googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  }

  async verifyToken(googleAccessToken: string): Promise<any> {
    try {
      this.googleClient.setCredentials({ access_token: googleAccessToken });
      const response = await this.googleClient.request({ url: 'https://www.googleapis.com/oauth2/v3/userinfo' });
      return response.data;
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t('auth.invalid_google_token', { lang: getCurrentLang() }));
    }
  }

  async verifyGoogleIdToken(idToken: string): Promise<any> {
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      return ticket.getPayload();
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t('auth.invalid_google_id_token', { lang: getCurrentLang() }));
    }
  }

  private async findOrCreateUserFromGoogle(userInfo: any) {
    // Use user's email to see if they exist (in case Google sub is different from old Firebase uid)
    let user = userInfo.email ? await this.usersService.findByEmail?.(userInfo.email) : null;

    // If findByEmail doesn't exist or didn't find, fallback to finding by uid (sub)
    if (!user) {
      user = await this.usersService.findByUid(userInfo.sub);
    }

    if (!user) {
      user = await this.usersService.create({
        uid: userInfo.sub,
        email: userInfo.email || '',
        displayName: userInfo.name || '',
        photoURL: userInfo.picture || '',
      });
    }

    return user;
  }

  async loginWithGoogle(tokens: { accessToken?: string; idToken?: string }): Promise<{ user: AuthUserDto; accessToken: string; refreshToken: string }> {
    const userInfo: any = tokens.idToken
      ? await this.verifyGoogleIdToken(tokens.idToken)
      : await this.verifyToken(tokens.accessToken!);

    const user = await this.findOrCreateUserFromGoogle(userInfo);
    const authUser = this.toAuthUserDto(user);

    const accessToken = await this.generateAccessToken(authUser);
    const refreshToken = await this.generateRefreshToken(authUser);

    return {
      user: authUser,
      accessToken,
      refreshToken,
    };
  }

  async generateAccessToken(user: AuthUserDto): Promise<string> {
    const payload = { sub: user.uid, email: user.email, type: 'access' };
    const expiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '900000'; // 15 minutes in ms
    return this.jwtService.signAsync(payload, { expiresIn: expiresIn as any });
  }

  async generateRefreshToken(user: AuthUserDto): Promise<string> {
    const payload = { sub: user.uid, email: user.email, type: 'refresh' };
    const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '604800000'; // 7 days in ms
    return this.jwtService.signAsync(payload, { expiresIn: expiresIn as any });
  }

  async verifyAccessToken(token: string): Promise<AuthUserDto> {
    return this.verifyJwtToken(token, 'access', 'auth.invalid_access_token');
  }

  async verifyRefreshToken(token: string): Promise<AuthUserDto> {
    return this.verifyJwtToken(token, 'refresh', 'auth.invalid_refresh_token');
  }

  async verifySession(sessionToken: string): Promise<AuthUserDto | null> {
    try {
      const userInfo: any = await this.verifyToken(sessionToken);
      let user = userInfo.email ? await this.usersService.findByEmail?.(userInfo.email) : null;
      if (!user) {
        user = await this.usersService.findByUid(userInfo.sub);
      }
      return user ? this.toAuthUserDto(user) : null;
    } catch {
      return null;
    }
  }

  private async verifyJwtToken(token: string, expectedType: 'access' | 'refresh', invalidTokenKey: string): Promise<AuthUserDto> {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== expectedType) {
        throw new UnauthorizedException(this.i18n.t('auth.invalid_token_type', { lang: getCurrentLang() }));
      }
      const user = await this.usersService.findByUid(payload.sub);
      if (!user) {
        throw new UnauthorizedException(this.i18n.t('auth.user_not_found', { lang: getCurrentLang() }));
      }
      return this.toAuthUserDto(user);
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t(invalidTokenKey, { lang: getCurrentLang() }));
    }
  }

  private toAuthUserDto(user: { uid: string; email: string; displayName: string; photoURL: string }): AuthUserDto {
    return { uid: user.uid, email: user.email, displayName: user.displayName, photoURL: user.photoURL };
  }
}
