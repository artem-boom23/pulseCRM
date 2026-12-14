import { SetMetadata } from '@nestjs/common';
import { Role } from '@pulse/shared';

export const ROLES_KEY = 'roles';
// @Roles(Role.OWNER, Role.MANAGER) — ограничивает доступ к эндпоинту
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
