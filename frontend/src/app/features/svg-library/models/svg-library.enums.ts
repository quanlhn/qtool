export enum ImportStatus {
  Queued = "queued",
  Validating = "validating",
  Thumbnailing = "thumbnailing",
  Persisting = "persisting",
  Saved = "saved",
  Failed = "failed",
}
export enum LoadStatus {
  Loading = "loading",
  Ready = "ready",
  ReadError = "read-error",
}
export enum MutationStatus {
  Idle = "idle",
  Saving = "saving",
  Error = "error",
}
export enum SvgErrorCode {
  Invalid = "invalid-svg",
  Unsafe = "unsafe-svg",
  Unsupported = "unsupported-svg",
  Preview = "preview-failed",
  FileRead = "file-read-failed",
  Quota = "quota-exceeded",
  Unavailable = "storage-unavailable",
  Read = "read-failed",
  Aborted = "write-aborted",
  Blocked = "upgrade-blocked",
  InvalidName = "invalid-collection-name",
  SourceCorrupt = "source-corrupt",
  SourceRead = "source-read-failed",
}
export class SvgLibraryError extends Error {
  constructor(readonly code: SvgErrorCode) {
    super(code);
    this.name = "SvgLibraryError";
  }
}
export function errorCode(
  error: unknown,
  fallback: SvgErrorCode,
): SvgErrorCode {
  return error instanceof SvgLibraryError ? error.code : fallback;
}
export const SVG_MESSAGES: Readonly<Record<SvgErrorCode, string>> = {
  [SvgErrorCode.Invalid]: "Tệp SVG không hợp lệ.",
  [SvgErrorCode.Unsafe]:
    "SVG không an toàn: có nội dung hoặc tham chiếu bị từ chối.",
  [SvgErrorCode.Unsupported]: "SVG chưa được hỗ trợ trong phiên bản này.",
  [SvgErrorCode.Preview]: "Không tạo được ảnh xem trước. Tệp chưa được lưu.",
  [SvgErrorCode.FileRead]: "Không đọc được tệp.",
  [SvgErrorCode.Quota]: "Hết dung lượng cục bộ. Tệp này chưa được lưu.",
  [SvgErrorCode.Unavailable]: "Trình duyệt không cho phép lưu cục bộ.",
  [SvgErrorCode.Read]: "Không đọc được dữ liệu cục bộ. Hãy thử lại.",
  [SvgErrorCode.Aborted]: "Không lưu được thay đổi. Hãy thử lại.",
  [SvgErrorCode.Blocked]: "Hãy đóng tab Personal Toolbox khác rồi thử lại.",
  [SvgErrorCode.InvalidName]: "Tên bộ không được để trống.",
  [SvgErrorCode.SourceCorrupt]:
    "Dữ liệu SVG nguồn không đầy đủ. Hãy chọn lại tệp từ thiết bị.",
  [SvgErrorCode.SourceRead]: "Không đọc được SVG nguồn. Hãy thử lại.",
};
