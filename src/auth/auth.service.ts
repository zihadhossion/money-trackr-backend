import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AuthUserDto } from './dto';
import { OAuth2Client } from 'google-auth-library';
import { I18nService, I18nContext } from 'nestjs-i18n';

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

  private get lang(): string {
    return I18nContext.current()?.lang ?? 'en';
  }

  async verifyToken(googleAccessToken: string): Promise<any> {
    try {
      this.googleClient.setCredentials({ access_token: googleAccessToken });
      const response = await this.googleClient.request({ url: 'https://www.googleapis.com/oauth2/v3/userinfo' });
      return response.data;
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t('auth.invalid_google_token', { lang: this.lang }));
    }
  }

  async loginWithGoogle(googleAccessToken: string): Promise<{ user: AuthUserDto; accessToken: string; refreshToken: string }> {
    const userInfo: any = await this.verifyToken(googleAccessToken);  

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

    const authUser: AuthUserDto = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    };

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
    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== 'access') {
        throw new UnauthorizedException(this.i18n.t('auth.invalid_token_type', { lang: this.lang }));
      }
      const user = await this.usersService.findByUid(payload.sub);
      if (!user) {
        throw new UnauthorizedException(this.i18n.t('auth.user_not_found', { lang: this.lang }));
      }
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t('auth.invalid_access_token', { lang: this.lang }));
    }
  }

  async verifyRefreshToken(token: string): Promise<AuthUserDto> {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException(this.i18n.t('auth.invalid_token_type', { lang: this.lang }));
      }
      const user = await this.usersService.findByUid(payload.sub);
      if (!user) {
        throw new UnauthorizedException(this.i18n.t('auth.user_not_found', { lang: this.lang }));
      }
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };
    } catch (error) {
      throw new UnauthorizedException(this.i18n.t('auth.invalid_refresh_token', { lang: this.lang }));
    }
  }

  async verifySession(sessionToken: string): Promise<AuthUserDto | null> {
    try {
      const userInfo: any = await this.verifyToken(sessionToken);
      let user = userInfo.email ? await this.usersService.findByEmail?.(userInfo.email) : null;
      if (!user) {
        user = await this.usersService.findByUid(userInfo.sub);
      }
      
      if (!user) {
        return null;
      }

      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };
    } catch {
      return null;
    }
  }
}
