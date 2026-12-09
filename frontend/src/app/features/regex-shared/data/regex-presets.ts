export interface RegexPreset {
  readonly id: string;
  readonly purpose: string;
  readonly pattern: string;
  readonly flags: string;
  readonly matchingExample: string;
  readonly nonMatchingExamples: readonly string[];
  readonly limitation: string;
}
export const REGEX_PRESETS: readonly RegexPreset[] = [
  {
    id: "hex-color",
    purpose: "Mã hex màu",
    pattern: String.raw`^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})(?![\s\S])`,
    flags: "",
    matchingExample: "#12abEF",
    nonMatchingExamples: ["#12xzEF", "#12345"],
    limitation: "Dấu # và 3 hoặc 6 chữ số hex. Không hỗ trợ alpha.",
  },
  {
    id: "ipv4",
    purpose: "Địa chỉ IPv4",
    pattern: String.raw`^(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])\.){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(?![\s\S])`,
    flags: "",
    matchingExample: "192.168.1.1",
    nonMatchingExamples: ["256.1.1.1", "01.2.3.4"],
    limitation:
      "Bốn số 0–255. Không cho số 0 đứng đầu số nhiều chữ số; không kiểm tra địa chỉ có truy cập được.",
  },
  {
    id: "digits",
    purpose: "Chuỗi số",
    pattern: String.raw`^[0-9]+(?![\s\S])`,
    flags: "",
    matchingExample: "12345",
    nonMatchingExamples: ["", "-1", "1.2"],
    limitation: "Chỉ chữ số 0–9, ít nhất một ký tự. Không dấu hoặc thập phân.",
  },
  {
    id: "date-format",
    purpose: "Định dạng ngày DD/MM/YYYY",
    pattern: String.raw`^(?:0[1-9]|[12][0-9]|3[01])/(?:0[1-9]|1[0-2])/[0-9]{4}(?![\s\S])`,
    flags: "",
    matchingExample: "28/02/2024",
    nonMatchingExamples: ["00/01/2026", "01/13/2026", "1/2/2026"],
    limitation:
      "Chỉ kiểm tra cấu trúc, không chứng minh ngày lịch tồn tại hay năm nhuận. 31/02/2026 vẫn khớp cấu trúc.",
  },
];
