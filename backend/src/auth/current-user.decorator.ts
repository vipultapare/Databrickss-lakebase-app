import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { AuthUserContext, AuthenticatedRequest } from './auth.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUserContext => {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!req.userContext) {
      throw new UnauthorizedException('Authenticated user context is missing.');
    }
    return req.userContext;
  },
);
