import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verifyFirebaseToken } from '../config/firebase.config';
import { UsersService } from '../users/users.service';
import * as admin from 'firebase-admin';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async verifyToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    try {
      const decodedToken = await verifyFirebaseToken(idToken);
      return decodedToken;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async loginWithGoogle(idToken: string): Promise<{ user: AuthUser; accessToken: string; refreshToken: string }> {
    const decodedToken = await this.verifyToken(idToken);  

    // Find or create user in database
    let user = await this.usersService.findByUid(decodedToken.uid);

    if (!user) {
      user = await this.usersService.create({
        uid: decodedToken.uid,
        email: decodedToken.email || '',
        displayName: decodedToken.name || '',
        photoURL: decodedToken.picture || '',
      });
    }

    const authUser: AuthUser = {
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

  async generateAccessToken(user: AuthUser): Promise<string> {
    const payload = { sub: user.uid, email: user.email, type: 'access' };
    return this.jwtService.signAsync(payload, { expiresIn: '15m' });
  }

  async generateRefreshToken(user: AuthUser): Promise<string> {
    const payload = { sub: user.uid, email: user.email, type: 'refresh' };
    return this.jwtService.signAsync(payload, { expiresIn: '7d' });
  }

  async verifyAccessToken(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== 'access') {
        throw new UnauthorizedException('Invalid token type');
      }
      const user = await this.usersService.findByUid(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  async verifyRefreshToken(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }
      const user = await this.usersService.findByUid(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async verifySession(sessionToken: string): Promise<AuthUser | null> {
    try {
      const decodedToken = await this.verifyToken(sessionToken);
      const user = await this.usersService.findByUid(decodedToken.uid);
      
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
