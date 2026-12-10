/**
 * Reads the length of a WAV file (in seconds) from its header.
 * Returns null if the header cannot be understood.
 */
export function getWavDurationSeconds(buffer: Buffer): number | null {
  if (buffer.length < 12) return null;

  let offset = 12; // skip "RIFF" + size + "WAVE"
  let byteRate = 0;
  let dataSize = 0;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    let chunkSize = buffer.readUInt32LE(offset + 4);

    if (chunkId === 'fmt ' && offset + 20 <= buffer.length) {
      byteRate = buffer.readUInt32LE(offset + 16);
    }

    if (chunkId === 'data') {
      // Streamed WAV files may declare size 0 / 0xFFFFFFFF: use what we have.
      if (
        chunkSize === 0 ||
        chunkSize === 0xffffffff ||
        offset + 8 + chunkSize > buffer.length
      ) {
        chunkSize = buffer.length - (offset + 8);
      }
      dataSize = chunkSize;
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2); // chunks are word-aligned
  }

  if (!byteRate || !dataSize) return null;

  return Math.round((dataSize / byteRate) * 100) / 100;
}
