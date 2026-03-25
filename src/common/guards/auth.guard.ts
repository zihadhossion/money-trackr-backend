import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../../auth/auth.service';
import { extractBearerToken } from '../utils/auth.util';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly accessTokenName = process.env.ACCESS_TOKEN_NAME || 'access_token';

  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const accessToken = extractBearerToken(request, this.accessTokenName);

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
