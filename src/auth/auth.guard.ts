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
    const sessionToken = request.cookies?.session;

    if (!sessionToken) {
      throw new UnauthorizedException('No session token provided');
    }

    const user = await this.authService.verifySession(sessionToken);

    if (!user) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    // Attach user to request
    request.user = user;
    return true;
  }
}
