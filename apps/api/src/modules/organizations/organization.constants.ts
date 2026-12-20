/**
 * FM-02 constants. The upload rules of FR-016 and the dossier rule of FR-015.
 *
 * Note on FR-014/FR-030 particulars: several declared fields (cause category, physical address,
 * named contact person, contact email, website and social addresses, mission, year established,
 * cover image, gallery) have no column in Table 4.10 and are therefore not persisted here; only
 * the columned particulars are stored. This gap is deferred, not invented — see the P3 notes.
 */

/** Content types accepted for a legal document (FR-016). */
export const DOCUMENT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/** Maximum size of a single uploaded document, in bytes (FR-016, "a configured maximum"). */
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

/** Minimum documents for a complete dossier: the certificate plus at least one more (FR-015). */
export const MINIMUM_DOCUMENTS = 2;

/** Default months a verification runs before revalidation becomes due (FR-029). */
export const DEFAULT_VALIDITY_MONTHS = 12;
