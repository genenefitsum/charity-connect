import {
  Body,
  Controller,
  Get,
  Ip,
  Param,
  Patch,
  Post,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@charity-connect/shared';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthenticatedUser } from '../../common/auth/jwt-payload';
import { OrganizationsService, SafeDocument } from './organizations.service';
import { ApplyOrganizationDto } from './dto/apply-organization.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { UpdateOrganizationProfileDto } from './dto/update-organization-profile.dto';

/**
 * FM-02 organization-facing endpoints under /api/v1/organizations. Every route requires a
 * signed-in caller; ownership of the named organization is re-read in the service (I-5). The
 * document download applies the same two authorisation levels as any other read (§4.2.1.3).
 */
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Post()
  apply(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ApplyOrganizationDto,
    @Ip() ip: string,
  ) {
    return this.organizations.apply(user.id, dto, ip);
  }

  @Post(':organizationId/documents')
  @UseInterceptors(FileInterceptor('file'))
  uploadDocument(
    @CurrentUser() user: AuthenticatedUser,
    @Param('organizationId') organizationId: string,
    @Body() dto: UploadDocumentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<SafeDocument> {
    return this.organizations.uploadDocument(
      user.id,
      organizationId,
      dto,
      file
        ? { buffer: file.buffer, mimeType: file.mimetype, originalName: file.originalname }
        : undefined,
    );
  }

  @Get('me')
  getMine(@CurrentUser() user: AuthenticatedUser) {
    return this.organizations.getMyOrganization(user.id);
  }

  @Patch('me')
  @Roles(UserRole.ORG_STAFF)
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateOrganizationProfileDto,
    @Ip() ip: string,
  ) {
    return this.organizations.updateMyProfile(user.id, dto, ip);
  }

  @Post('me/logo')
  @Roles(UserRole.ORG_STAFF)
  @UseInterceptors(FileInterceptor('file'))
  setLogo(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.organizations.setLogo(
      user.id,
      file
        ? { buffer: file.buffer, mimeType: file.mimetype, originalName: file.originalname }
        : undefined,
    );
  }

  @Get(':organizationId/documents/:documentId')
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('organizationId') organizationId: string,
    @Param('documentId') documentId: string,
  ): Promise<StreamableFile> {
    const { stream, mimeType } = await this.organizations.openDocument(
      user,
      organizationId,
      documentId,
    );
    return new StreamableFile(stream, { type: mimeType });
  }
}
