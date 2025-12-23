import { Injectable, UnauthorizedException } from '@nestjs/common';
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
  constructor(private readonly usersService: UsersService) {}

  async verifyToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    try {
      const decodedToken = await verifyFirebaseToken(idToken);
      return decodedToken;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  async loginWithGoogle(idToken: string): Promise<AuthUser> {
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

    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL,
    };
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
