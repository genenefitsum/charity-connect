import { createReadStream, type ReadStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, normalize, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** A file accepted for storage: the raw bytes and the MIME type the client declared. */
export interface IncomingFile {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}

/** The allowed content types, each with its magic-byte signature and canonical extension. */
const SIGNATURES: Record<string, { ext: string; magic: (b: Buffer) => boolean }> = {
  'application/pdf': { ext: 'pdf', magic: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  'image/jpeg': { ext: 'jpg', magic: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  'image/png': {
    ext: 'png',
    magic: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d,
  },
};

/**
 * The protected file store (Chapter 4 §4.2.1.3). Every uploaded file is checked by content
 * rather than by the name the uploader supplied, limited in size, given a generated name, and
 * written beneath FILE_STORE_PATH — which is outside the Apache document root, so a file can
 * never be reached by guessing a URL. Retrieval goes through a service read, never a static path.
 */
@Injectable()
export class FileStorageService {
  private readonly root: string;

  constructor(config: ConfigService) {
    this.root = resolve(config.getOrThrow<string>('FILE_STORE_PATH'));
  }

  /**
   * Validate and store a file under `subdir`, returning its store-relative path. The declared
   * MIME type must be allowed and must agree with the file's magic bytes; the size must be within
   * `maxBytes`. The stored name is a fresh UUID, never the uploader's.
   */
  async save(
    file: IncomingFile,
    subdir: string,
    allowedMimeTypes: string[],
    maxBytes: number,
  ): Promise<string> {
    if (!allowedMimeTypes.includes(file.mimeType) || !(file.mimeType in SIGNATURES)) {
      throw new BadRequestException('Unsupported file type. Allowed: PDF, JPEG, PNG.');
    }
    if (file.buffer.length === 0) throw new BadRequestException('The file is empty.');
    if (file.buffer.length > maxBytes) {
      throw new BadRequestException(
        `The file exceeds the ${Math.floor(maxBytes / 1024)} KB limit.`,
      );
    }
    const signature = SIGNATURES[file.mimeType]!;
    if (!signature.magic(file.buffer)) {
      throw new BadRequestException('The file content does not match its declared type.');
    }

    const safeSubdir = normalize(subdir).replace(/^(\.\.(\/|\\|$))+/, '');
    const relativePath = join(safeSubdir, `${randomUUID()}.${signature.ext}`);
    const absolute = resolve(this.root, relativePath);
    await mkdir(resolve(this.root, safeSubdir), { recursive: true });
    await writeFile(absolute, file.buffer);
    return relativePath;
  }

  /** Resolve a store-relative path to an absolute path, refusing any attempt to escape the root. */
  private resolveInsideRoot(relativePath: string): string {
    const absolute = resolve(this.root, relativePath);
    if (absolute !== this.root && !absolute.startsWith(this.root + '/')) {
      throw new NotFoundException('File not found.');
    }
    return absolute;
  }

  /** Open a stored file for reading. Authorisation is the caller's responsibility (I-5). */
  openReadStream(relativePath: string): ReadStream {
    return createReadStream(this.resolveInsideRoot(relativePath));
  }
}
