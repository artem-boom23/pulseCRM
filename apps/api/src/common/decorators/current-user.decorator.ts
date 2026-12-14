import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '@pulse/shared';

// Достаёт текущего пользователя из запроса (положен JwtStrategy)
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    return ctx.switchToHttp().getRequest().user;
  },
);
