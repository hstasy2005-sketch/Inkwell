import { request } from './client';

export interface UploadResponse {
  url: string;
}

export function uploadImage(file: File): Promise<UploadResponse> {
  const fd = new FormData();
  fd.append('file', file);
  return request<UploadResponse>('/api/uploads/image', { method: 'POST', formData: fd });
}
