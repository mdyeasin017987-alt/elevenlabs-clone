import { PartialType } from '@nestjs/swagger';
import { CreateProjectDto } from './create-project.dto';

// Same fields as "create", all optional.
export class UpdateProjectDto extends PartialType(CreateProjectDto) {}
