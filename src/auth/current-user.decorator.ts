import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUserDto } from './dto';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): AuthUserDto => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
