import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  resolvePagination,
  toPaginated,
} from '../common/utils/pagination.js';
import { VOICES, VOICE_CATEGORIES, type VoiceCatalogEntry } from './voices.data.js';
import type { ListVoicesQueryDto } from './dto/list-voices-query.dto.js';

/** What the API returns: the catalogue entry without internal fields. */
type PublicVoice = Omit<VoiceCatalogEntry, 'engineVoice'>;

@Injectable()
export class VoicesService {
  constructor(private configService: ConfigService) {}

  findAll(query: ListVoicesQueryDto) {
    const q = (query.q ?? '').trim().toLowerCase();
    const language = (query.language ?? '').trim().toLowerCase();
    const gender = (query.gender ?? '').trim().toLowerCase();
    const category = (query.category ?? '').trim().toLowerCase();

    let list = VOICES.filter((voice) => {
      if (language && language !== 'all') {
        const codes = voice.languageCodes.map((c) => c.toLowerCase());

        if (language === 'bangla' || language === 'bn') {
          if (!codes.some((c) => c.startsWith('bn'))) return false;
        } else if (language === 'english' || language === 'en') {
          if (!codes.some((c) => c.startsWith('en'))) return false;
        } else if (!codes.includes(language)) {
          return false;
        }
      }

      if (gender && gender !== 'all' && voice.gender?.toLowerCase() !== gender) {
        return false;
      }

      if (
        category &&
        category !== 'all' &&
        voice.category.toLowerCase() !== category
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          voice.name,
          voice.style,
          voice.description,
          ...voice.labels,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    // "popular" (default) keeps the catalogue order.
    if (query.sort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }

    const { page, limit, offset } = resolvePagination(
      query.page,
      query.limit,
      12,
    );

    return toPaginated(
      list.slice(offset, offset + limit).map((v) => this.toPublic(v)),
      list.length,
      page,
      limit,
    );
  }

  findCategories() {
    return VOICE_CATEGORIES.map((category) => ({
      ...category,
      count:
        category.id === 'all'
          ? VOICES.length
          : VOICES.filter((v) => v.category === category.id).length,
    }));
  }

  findOne(id: string) {
    return this.toPublic(this.findEntry(id));
  }

  /** Sample text only: previews are played in the browser, nothing is stored. */
  getPreview(id: string) {
    const voice = this.findEntry(id);

    return { voiceId: voice.id, sampleText: voice.sampleText };
  }

  /** Name of the voice to ask the Maya3 server for. */
  getEngineVoice(id: string): string {
    const voice = this.findEntry(id);

    return (
      voice.engineVoice ??
      this.configService.get<string>('MAYA3_DEFAULT_VOICE') ??
      'Ahana'
    );
  }

  /** Internal use by other modules (needs the full entry). */
  findEntry(id: string): VoiceCatalogEntry {
    const voice = VOICES.find((v) => v.id === id);

    if (!voice) throw new NotFoundException('Voice not found');

    return voice;
  }

  private toPublic(voice: VoiceCatalogEntry): PublicVoice {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { engineVoice, ...rest } = voice;

    return rest;
  }
}
