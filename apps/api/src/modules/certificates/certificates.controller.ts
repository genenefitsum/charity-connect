import { Controller } from '@nestjs/common';

/**
 * FM-14 Digital Volunteer Certificate. Routes live under /api/v1/certificates.
 * A controller validates shape and delegates to CertificatesService; it holds no rule of the
 * domain (Chapter 4 §4.1). Endpoints and the service injection arrive with FR-141 to FR-146.
 */
@Controller('certificates')
export class CertificatesController {}
