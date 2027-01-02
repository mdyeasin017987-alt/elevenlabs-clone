import { VoiceClonesService } from '../voices/voice-clones.service.js';
import { Controller, Get, Delete, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from '../users/users.service.js';
import { AudioStorageService } from '../tts/audio-storage.service.js';
import { Roles } from '../common/decorators/roles.decorator.js';

@ApiTags('Admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private usersService: UsersService,
    private readonly voiceClonesService: VoiceClonesService,
    private audioStorage: AudioStorageService,
  ) {}

  @Get('users')
  @ApiOperation({ summary: 'List all users - admin only' })
  async findAll() {
    const users = await this.usersService.findAll();
    return users.map((user) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isVerified: user.isVerified,
      createdAt: user.createdAt.toISOString(),
    }));
  }

  @Delete('users/:id')
  @ApiOperation({ summary: 'Delete a user - admin only' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.voiceClonesService.removeProviderVoices(id);
    await this.usersService.delete(id);
    await this.audioStorage.removeUser(id);
  }
}
