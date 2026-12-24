import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';

@Injectable()
export class PasswordService {
  private readonly memoryCost: number;
  private readonly timeCost: number;
  private readonly parallelism: number;

  constructor(config: ConfigService) {
    this.memoryCost = config.get<number>('ARGON2_MEMORY_COST_KIB', 65536);
    this.timeCost = config.get<number>('ARGON2_TIME_COST', 3);
    this.parallelism = config.get<number>('ARGON2_PARALLELISM', 1);
  }

  async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: this.memoryCost,
      timeCost: this.timeCost,
      parallelism: this.parallelism,
    });
  }

  async verify(storedHash: string | null | undefined, plainPassword: string): Promise<boolean> {
    if (!storedHash || !storedHash.startsWith('$argon2')) {
      return false;
    }
    try {
      return await argon2.verify(storedHash, plainPassword);
    } catch {
      return false;
    }
  }
}
