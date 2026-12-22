import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token!: string;

  /** The password used at sign-up; proves the person verifying owns the account. */
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  password!: string;
}
