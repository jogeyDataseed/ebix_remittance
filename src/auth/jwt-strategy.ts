// jwt-strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { UserDetailsService } from '../database/services/user-details/user-details.service';
import { JwtPayload } from './jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly userDetailsService: UserDetailsService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET, // Use a stronger key in production
    });
  }

  async validate(payload: JwtPayload) {
    const { email } = payload;
    const user = await this.userDetailsService.findOne({ where: { email } });

    if (!user) {
      throw new Error('Invalid token');
    }
    return user; // Return the user object
  }
}
