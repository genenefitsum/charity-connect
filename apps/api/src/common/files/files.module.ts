import { Global, Module } from '@nestjs/common';
import { FileStorageService } from './file-storage.service';

/**
 * Global file store. Exposes the single FileStorageService so any module that accepts uploads
 * (verification documents, post media, logos) writes through one content-checking, path-safe
 * service rather than re-implementing storage.
 */
@Global()
@Module({
  providers: [FileStorageService],
  exports: [FileStorageService],
})
export class FilesModule {}
