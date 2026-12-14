import { Injectable, UnauthorizedException, ConflictException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { AuthUser, LoginResponse, RefreshResponse, Role } from '@pulse/shared';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<LoginResponse> {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email уже зарегистрирован');

    const role = (dto.role as any) ?? Role.CLIENT;
    const passwordHash = await bcrypt.hash(dto.password, 10);

    let tenantId: string | undefined;
    let clubId: string | undefined;

    if (role === Role.CLIENT && dto.clubId) {
      const club = await this.prisma.club.findUnique({ where: { id: dto.clubId } });
      if (club) { tenantId = club.tenantId ?? undefined; clubId = club.id; }
    }

    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, fullName: dto.fullName, role, tenantId, clubId },
    });

    if (role === Role.CLIENT && tenantId && clubId) {
      await this.prisma.member.create({
        data: {
          tenantId,
          homeClubId: clubId,
          fullName: dto.fullName,
          phone: dto.phone ?? '',
          email: dto.email,
          userId: user.id,
        },
      });
    }

    return this.issueTokens(user);
  }

  async listClubs() {
    return this.prisma.club.findMany({
      select: { id: true, name: true, address: true },
      orderBy: { name: 'asc' },
    });
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    return this.issueTokens(user);
  }

  // Обновление пары токенов по валидному refresh-токену
  async refresh(userId: string, refreshToken: string): Promise<RefreshResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.refreshTokenHash) throw new ForbiddenException('Доступ запрещён');

    const valid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!valid) throw new ForbiddenException('Сессия недействительна');

    const { accessToken, refreshToken: newRefresh } = await this.issueTokens(user);
    return { accessToken, refreshToken: newRefresh };
  }

  // Выход: стираем хэш refresh-токена — все сессии становятся недействительны
  async me(userId: string): Promise<Omit<AuthUser, 'refreshToken'>> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return {
      id:       user.id,
      email:    user.email,
      fullName: user.fullName,
      role:     user.role as any,
      tenantId: user.tenantId ?? null,
      clubId:   user.clubId ?? null,
    };
  }

  async logout(userId: string): Promise<{ ok: true }> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null },
    });
    return { ok: true };
  }

  private async issueTokens(user: any): Promise<LoginResponse> {
    const payload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      tenantId: user.tenantId,
      clubId: user.clubId,
    };
    const accessToken = await this.jwt.signAsync(payload, {
      secret: process.env.JWT_ACCESS_SECRET ?? 'change-me-access',
      expiresIn: process.env.ACCESS_TTL ?? '15m',
    });
    const refreshToken = await this.jwt.signAsync(payload, {
      secret: process.env.JWT_REFRESH_SECRET ?? 'change-me-refresh',
      expiresIn: process.env.REFRESH_TTL ?? '7d',
    });
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshTokenHash: await bcrypt.hash(refreshToken, 10) },
    });
    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId ?? null,
        clubId: user.clubId ?? null,
      },
    };
  }
}
