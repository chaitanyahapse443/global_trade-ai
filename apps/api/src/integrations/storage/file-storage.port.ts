/**
 * File storage boundary contract (Phase 3 will implement full S3 presigned
 * upload/download workflows). Phase 2 reuses existing FileAsset records and
 * enforces organization ownership only.
 */
export interface PresignedUploadRequest {
  organizationId: string;
  uploadedByUserId: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  visibility: 'PRIVATE' | 'ORGANIZATION' | 'AUTHENTICATED' | 'PUBLIC';
}

export interface PresignedUploadResponse {
  fileAssetId: string;
  uploadUrl: string;
  expiresAt: string;
}

export const FILE_STORAGE_PORT = Symbol('FILE_STORAGE_PORT');

export interface FileStoragePort {
  createPresignedUpload(input: PresignedUploadRequest): Promise<PresignedUploadResponse>;
  createPresignedDownload(fileAssetId: string, organizationId: string | null): Promise<string>;
}
