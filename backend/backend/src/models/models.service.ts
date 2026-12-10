import { Injectable, NotFoundException } from '@nestjs/common';
import { TTS_MODELS } from './models.data.js';

@Injectable()
export class ModelsService {
  findAll() {
    return TTS_MODELS;
  }

  findOne(id: string) {
    const model = TTS_MODELS.find((m) => m.id === id);

    if (!model) throw new NotFoundException('Model not found');

    return model;
  }
}
