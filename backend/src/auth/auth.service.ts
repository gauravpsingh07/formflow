import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { getRequiredEnv } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';

const DEFAULT_REFRESH_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private signAccessToken(userId: string, email: string) {
    return this.jwt.sign({ sub: userId, email });
  }

  private signRefreshToken(userId: string, email: string) {
    return this.jwt.sign(
      { sub: userId, email },
      {
        secret: getRequiredEnv('JWT_REFRESH_SECRET'),
        expiresIn: Number(
          process.env.JWT_REFRESH_TTL_SECONDS || DEFAULT_REFRESH_TTL_SECONDS,
        ),
      },
    );
  }

  private issueTokens(userId: string, email: string) {
    return {
      accessToken: this.signAccessToken(userId, email),
      refreshToken: this.signRefreshToken(userId, email),
    };
  }

  async register(email: string, password: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already in use');

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.prisma.user.create({
      data: { email, passwordHash },
      select: { id: true, email: true, createdAt: true },
    });

    return { user, ...this.issueTokens(user.id, user.email) };
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return {
      user: { id: user.id, email: user.email },
      ...this.issueTokens(user.id, user.email),
    };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; email?: string };
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: getRequiredEnv('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Confirm the subject still exists before minting a new access token
    // (a rotated refresh token is returned so clients stay logged in).
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true },
    });

    if (!user) throw new UnauthorizedException('Invalid refresh token');

    return {
      user: { id: user.id, email: user.email },
      ...this.issueTokens(user.id, user.email),
    };
  }
}
