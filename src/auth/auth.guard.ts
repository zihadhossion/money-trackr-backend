import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';
    const cookieToken = request.cookies?.[accessTokenName];
    const authHeader = request.headers?.authorization;
    const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined;
    const accessToken = cookieToken ?? headerToken;

    if (!accessToken) {
      throw new UnauthorizedException('No access token provided');
    }

    try {
      const user = await this.authService.verifyAccessToken(accessToken);
      request.user = user;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
