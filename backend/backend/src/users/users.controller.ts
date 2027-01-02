import { VoiceClonesService } from '../voices/voice-clones.service.js';
import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  BadRequestException,
  ForbiddenException
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { User } from '../db/schema.js';
import { UsersService } from './users.service.js';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import * as bcrypt from 'bcryptjs';
import { AudioStorageService } from '../tts/audio-storage.service.js';

class UpdateProfileDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  workspaceName?: string;
}

class UpdatePreferencesDto {
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsIn(['light', 'dark', 'system']) themeMode?: string;
  @IsOptional() @IsIn(['ink', 'blue', 'violet', 'emerald', 'rose']) palette?: string;
  @IsOptional() @IsBoolean() marketingUpdates?: boolean;
  @IsOptional() @IsString() role?: string;
  @IsOptional() @IsArray() purposes?: string[];
  @IsOptional() @IsString() otherPurposeNote?: string;
  @IsOptional() @IsString() referralSource?: string;
  @IsOptional() @IsBoolean() onboardingCompleted?: boolean;
  @IsOptional() @IsBoolean() onboardingSkipped?: boolean;
}

class DeleteAccountDto {
  @IsString()
  confirmationText!: string;

  @IsOptional()
  @IsString()
  password?: string;
}

const DEFAULT_PREFERENCES = {
  language: 'en',
  themeMode: 'system',
  palette: 'ink',
  marketingUpdates: false,
  role: '',
  purposes: [],
  otherPurposeNote: '',
  referralSource: '',
  onboardingCompleted: false,
  onboardingSkipped: false,
};

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly voiceClonesService: VoiceClonesService,
    private readonly audioStorage: AudioStorageService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  getMe(@CurrentUser() user: User) {
    return this.toPublicUser(user);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current user profile' })
  async updateMe(@CurrentUser() user: User, @Body() dto: UpdateProfileDto) {
    const updated = await this.usersService.update(user.id, {
      name: dto.fullName.trim(),
      ...(dto.workspaceName !== undefined
        ? { workspaceName: dto.workspaceName.trim() }
        : {}),
    });
    return this.toPublicUser(updated);
  }

  @Get('me/preferences')
  @ApiOperation({ summary: 'Get current user preferences' })
  getPreferences(@CurrentUser() user: User) {
    return { ...DEFAULT_PREFERENCES, ...(user.preferences ?? {}) };
  }

  @Patch('me/preferences')
  @ApiOperation({ summary: 'Update current user preferences' })
  async updatePreferences(
    @CurrentUser() user: User,
    @Body() dto: UpdatePreferencesDto,
  ) {
    const updated = await this.usersService.update(user.id, {
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(user.preferences ?? {}),
        ...dto,
      },
    });
    return { ...DEFAULT_PREFERENCES, ...(updated.preferences ?? {}) };
  }

  private toPublicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.name ?? user.email.split('@')[0],
      workspaceName: user.workspaceName ?? `${(user.name ?? 'My').split(/\s+/)[0]}'s workspace`,
      emailVerified: user.isVerified,
      onboardingCompleted: Boolean(user.preferences?.onboardingCompleted),
      role: user.role,
      createdAt: user.createdAt.toISOString(),
    };
  }

  @Delete('me')
  @ApiOperation({ summary: 'Delete current user account' })
  async deleteMe(@CurrentUser() user: User, @Body() dto: DeleteAccountDto) {
    if (dto.confirmationText !== 'DELETE') {
      throw new BadRequestException('Type DELETE to confirm account deletion.');
    }
    if (user.passwordHash) {
      if (!dto.password || !(await bcrypt.compare(dto.password, user.passwordHash))) {
        throw new ForbiddenException('Password confirmation failed.');
      }
    }
    await this.voiceClonesService.removeProviderVoices(user.id);
    await this.usersService.delete(user.id);
    await this.audioStorage.removeUser(user.id);
    return { message: 'Account deleted successfully.' };
  }
}
