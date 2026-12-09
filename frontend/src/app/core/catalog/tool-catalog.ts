export enum ToolGroup {
  Personal = "personal",
  Time = "time",
  Development = "development",
  Design = "design",
}
export enum ToolAccess {
  Public = "public",
  Authenticated = "authenticated",
  Planned = "planned",
}
export enum ToolAvailability {
  Ready = "ready",
  Unavailable = "unavailable",
}
interface ToolBase {
  readonly id: string;
  readonly fr: string;
  readonly name: string;
  readonly description: string;
  /** Inline SVG markup or a text glyph for the sidebar and home cards; static constants only (rendered as trusted HTML). */
  readonly symbol: string;
  readonly keywords: readonly string[];
  readonly group: ToolGroup;
  readonly access: ToolAccess;
  readonly order: number;
}
export interface ReadyToolDefinition extends ToolBase {
  readonly availability: ToolAvailability.Ready;
  readonly route: `/${string}`;
}
export interface UnavailableToolDefinition extends ToolBase {
  readonly availability: ToolAvailability.Unavailable;
  readonly route?: never;
}
export type ToolDefinition = ReadyToolDefinition | UnavailableToolDefinition;
const DESCRIPTIONS: Readonly<Record<number, string>> = {
  2: "Nhắc việc theo ngày giờ và múi giờ, báo trong web, Telegram hoặc push.",
  3: "Ghi chú văn bản thuần lưu trong tài khoản, tìm không dấu.",
  4: "Bấm giờ có tạm dừng và một báo thức khi trang đang mở.",
  5: "Tính chỉ số BMI từ cân nặng và chiều cao.",
  6: "Nhập, tìm và quản lý SVG cục bộ trên trình duyệt.",
  12: "Đổi epoch giây/mili giây sang ISO UTC và giờ địa phương.",
  13: "Đổi ảnh PNG/JPEG/WebP thành Base64 và Data URL ngay trên trình duyệt.",
  14: "Sinh địa chỉ MAC/IPv6 mẫu không trùng.",
  15: "Tính biểu thức số học có ngoặc và số thập phân.",
  16: "Tính khoảng cách ngày hoặc cộng/trừ ngày.",
  17: "Bản tin lịch âm, thời tiết, tin tức và việc hôm nay qua Telegram/push.",
};
const SYMBOLS: Readonly<Record<number, string>> = {
  1: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M6,19H9V13h6v6h3V10L12,5.5L6,10v9ZM4,21V9l8-6l8,6V21H13V15H11v6H4Zm8-8.75Z"/></svg>',
  2: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M14.55,16.55L11,13V8h2v4.17l2.95,2.95l-1.4,1.43ZM11,6V4h2V6H11Zm7,7V11h2v2H18Zm-7,7V18h2v2H11ZM4,13V11H6v2H4Zm8,9q-2.07,0-3.9-0.79q-1.82-0.79-3.17-2.14Q3.58,17.73 2.79,15.9T2,12Q2,9.92 2.79,8.1Q3.58,6.27 4.93,4.93Q6.28,3.57 8.1,2.79Q9.93,2 12,2t3.9,0.79t3.17,2.14q1.35,1.35 2.14,3.17Q22,9.92 22,12t-0.79,3.9t-2.14,3.17q-1.35,1.35-3.17,2.14T12,22Zm0-2q3.35,0 5.68-2.32T20,12T17.68,6.32T12,4T6.33,6.32T4,12t2.33,5.68T12,20Zm0-8Z"/></svg>`,
  3: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M5,19h9V14h5V5H5V19Zm0,2q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V15l-6,6H5Zm2-7V12h5v2H7Zm0-4V8H17v2H7ZM5,19V14V5V19Z"/></svg>`,
  4: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M9,3V1h6V3H9Zm2,11h2V8H11v6ZM8.51,21.29q-1.64-0.71-2.86-1.94T3.71,16.49T3,13T3.71,9.51T5.65,6.65Q6.88,5.43 8.51,4.71T12,4q1.55,0 2.98,0.5t2.68,1.45l1.4-1.4l1.4,1.4l-1.4,1.4Q20,8.6 20.5,10.02T21,13q0,1.85-0.71,3.49t-1.94,2.86t-2.86,1.94T12,22T8.51,21.29Zm8.44-3.34Q19,15.9 19,13T16.95,8.05T12,6T7.05,8.05T5,13t2.05,4.95T12,20t4.95-2.05ZM12,13Z"/></svg>`,
  5: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M21,16H20v2.98q0,0.57-0.26,1t-0.69,0.7t-0.94,0.3T17.1,20.75L3.1,13.8q-0.57-0.28-0.84-0.76T2,12.02T2.26,11T3.1,10.23l14-7q0.5-0.25 1.01-0.21t0.94,0.31t0.69,0.7t0.26,1V8h1v2H17V8h1V5.07L13.6,7.25q0.67,1.07 1.04,2.27Q15,10.73 15,12q0,1.27-0.36,2.5t-1.06,2.3l4.4,2.18V16H17V14h4v2Zm-9.25-0.13q0.6-0.85 0.93-1.84T13,12T12.68,9.99t-0.9-1.84L4,12l7.75,3.88Z"/></svg>`,
  6: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M9,14H19L15.55,9.5l-2.3,3l-1.55-2L9,14ZM8,18q-0.82,0-1.41-0.59T6,16V4Q6,3.17 6.59,2.59T8,2H20q0.83,0 1.41,0.59T22,4V16q0,0.82-0.59,1.41T20,18H8Zm0-2H20V4H8V16ZM4,22q-0.82,0-1.41-0.59T2,20V6H4V20H18v2H4ZM8,4V16V4Z"/></svg>`,
  7: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M5,21q-0.83,0-1.41-0.59T3,19V7H17V21H5Zm0-3H15l-3.4-4.5L9,17L7.4,14.85L5,18ZM5,5H3Q3,4.17 3.59,3.59T5,3V5ZM7,5V3H9V5H7Zm4,0V3h2V5H11Zm4,0V3h2V5H15Zm4,0V3q0.83,0 1.41,0.59T21,5H19Zm0,14h2q0,0.82-0.59,1.41T19,21V19Zm0-2V15h2v2H19Zm0-4V11h2v2H19Zm0-4V7h2V9H19Z"/></svg>`,
  8: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M9.6,15.6L11,14.15L8.85,12L11,9.85L9.6,8.4L6,12l3.6,3.6Zm4.8,0L18,12L14.4,8.4L13,9.85L15.15,12L13,14.15l1.4,1.45ZM5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H9.2q0.32-0.9 1.09-1.45T12,1t1.71,0.55T14.8,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19ZM12.54,4.04q0.21-0.21 0.21-0.54q0-0.33-0.21-0.54T12,2.75T11.46,2.96T11.25,3.5q0,0.32 0.21,0.54T12,4.25t0.54-0.21ZM5,19V5V19Z"/></svg>`,
  9: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M2,11L7,2l5,9H2Zm2.17,8.82Q3,18.65 3,17q0-1.68 1.17-2.84T7,13t2.83,1.17T11,17T9.83,19.83T7,21T4.18,19.83Zm4.24-1.41Q9,17.83 9,17T8.41,15.59Q7.83,15 7,15T5.59,15.59T5,17t0.59,1.41T7,19q0.83,0 1.41-0.59ZM5.4,9H8.6L7,6.13L5.4,9ZM13,21V13h8v8H13Zm2-2h4V15H15v4Zm2-8q-1.42-1.2-2.39-2.03T13.08,7.52T12.25,6.35T12,5.18q0-1.13 0.79-1.9T14.75,2.5q0.68,0 1.26,0.31T17,3.67q0.4-0.55 0.99-0.86T19.25,2.5q1.18,0 1.96,0.77T22,5.18q0,0.63-0.25,1.17T20.93,7.52T19.39,8.98T17,11Zm0-2.63q1.8-1.5 2.4-2.13T20,5.22Q20,4.9 19.81,4.7T19.3,4.5q-0.25,0-0.49,0.14T18.23,5.13L17,6.3L15.78,5.13q-0.35-0.35-0.59-0.49T14.7,4.5q-0.33,0-0.51,0.2T14,5.22q0,0.4 0.6,1.03T17,8.38Zm0-1.95ZM7,7.55ZM7,17Zm10,0Z"/></svg>`,
  10: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M7.83,16.38l4.95-4.95L11.35,10L7.83,13.55L6.4,12.13L5,13.55l2.83,2.83Zm6.58,0l1.6-1.6l1.6,1.6l1.4-1.4l-1.6-1.6l1.6-1.6l-1.4-1.4L16,11.98l-1.6-1.6L13,11.77l1.6,1.6L13,14.98l1.4,1.4ZM4,20q-0.82,0-1.41-0.59T2,18V6Q2,5.18 2.59,4.59T4,4h6l2,2h8q0.83,0 1.41,0.59Q22,7.18 22,8V18q0,0.82-0.59,1.41T20,20H4Zm0-2H20V8H11.18l-2-2H4V18Zm0,0V6V8V18Z"/></svg>`,
  11: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M14.74,14.69q0.31-0.31 0.31-0.74t-0.31-0.74T14,12.9t-0.74,0.31t-0.31,0.74t0.31,0.74T14,15t0.74-0.31ZM13.25,11.8h1.5q0-0.72 0.15-1.06t0.7-0.89q0.75-0.75 1-1.21t0.25-1.09q0-1.13-0.79-1.84Q15.28,5 14,5q-1.02,0-1.79,0.57T11.15,7.1L12.5,7.65q0.23-0.63 0.61-0.94T14,6.4q0.6,0 0.98,0.34q0.38,0.34 0.38,0.91q0,0.35-0.2,0.66T14.45,9.1q-0.83,0.72-1.01,1.14T13.25,11.8ZM8,18q-0.82,0-1.41-0.59T6,16V4Q6,3.17 6.59,2.59T8,2H20q0.83,0 1.41,0.59T22,4V16q0,0.82-0.59,1.41T20,18H8Zm0-2H20V4H8V16ZM4,22q-0.82,0-1.41-0.59T2,20V6H4V20H18v2H4ZM8,4V16V4Z"/></svg>`,
  12: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M12,21q-3.45,0-6.01-2.29Q3.43,16.43 3.05,13H5.1q0.35,2.6 2.31,4.3T12,19q2.93,0 4.96-2.04Q19,14.93 19,12q0-2.93-2.04-4.96T12,5Q10.28,5 8.78,5.8T6.25,8H9v2H3V4H5V6.35q1.28-1.6 3.11-2.47T12,3q1.88,0 3.51,0.71t2.85,1.93t1.93,2.85T21,12t-0.71,3.51t-1.93,2.85t-2.85,1.93T12,21Zm2.8-4.8L11,12.4V7h2v4.6l3.2,3.2l-1.4,1.4Z"/></svg>`,
  13: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M8,17.75q-2.68-0.68-4.34-2.84T2,10Q2,6.65 4.33,4.32T10,2q2.75,0 4.91,1.66T17.75,8h-2.1Q15,6.2 13.46,5.1T10,4Q7.5,4 5.75,5.75T4,10q0,1.92 1.1,3.46T8,15.65v2.1ZM12,22q-0.82,0-1.41-0.59T10,20V12q0-0.83 0.59-1.41T12,10h8q0.83,0 1.41,0.59Q22,11.18 22,12v8q0,0.82-0.59,1.41T20,22H12Zm0-2h8V12H12v8Zm0.5-1h7l-2.3-3l-1.7,2.25L14.3,16.6L12.5,19ZM16,16ZM9.83,9.82Z"/></svg>`,
  14: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M2,21V3H12V7H22v8H20V9H12v2h2v2H12v2h2v2H12v2h4v2H2Zm2-2H6V17H4v2Zm0-4H6V13H4v2Zm0-4H6V9H4v2ZM4,7H6V5H4V7ZM8,19h2V17H8v2Zm0-4h2V13H8v2Zm0-4h2V9H8v2ZM8,7h2V5H8V7ZM20,23V21H18V19h2V17h2v2h2v2H22v2H20ZM16,13V11h2v2H16Zm0,4V15h2v2H16Z"/></svg>`,
  15: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M8,18H9.5V16h2V14.5h-2v-2H8v2H6V16H8v2Zm5-0.75h5v-1.5H13v1.5Zm0-2.5h5v-1.5H13v1.5Zm1.1-3.8l1.4-1.4l1.4,1.4L17.95,9.9l-1.4-1.45l1.4-1.4L16.9,6L15.5,7.4L14.1,6L13.05,7.05l1.4,1.4L13.05,9.9l1.05,1.05ZM6.25,9.2h5V7.7h-5V9.2ZM5,21q-0.83,0-1.41-0.59T3,19V5Q3,4.17 3.59,3.59T5,3H19q0.83,0 1.41,0.59T21,5V19q0,0.82-0.59,1.41T19,21H5Zm0-2H19V5H5V19ZM5,5V19V5Z"/></svg>`,
  16: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M5,22q-0.83,0-1.41-0.59T3,20V6Q3,5.18 3.59,4.59T5,4H6V2H8V4h8V2h2V4h1q0.83,0 1.41,0.59Q21,5.18 21,6V20q0,0.82-0.59,1.41T19,22H5Zm0-2H19V10H5V20ZM5,8H19V6H5V8ZM5,8V6V8Zm7,6q-0.42,0-0.71-0.29Q11,13.43 11,13t0.29-0.71T12,12t0.71,0.29T13,13t-0.29,0.71T12,14ZM7.29,13.71Q7,13.43 7,13t0.29-0.71T8,12t0.71,0.29T9,13T8.71,13.71T8,14q-0.42,0-0.71-0.29ZM16,14q-0.42,0-0.71-0.29Q15,13.43 15,13t0.29-0.71T16,12q0.43,0 0.71,0.29T17,13t-0.29,0.71T16,14Zm-4,4q-0.42,0-0.71-0.29Q11,17.43 11,17t0.29-0.71T12,16t0.71,0.29T13,17t-0.29,0.71T12,18ZM7.29,17.71Q7,17.43 7,17t0.29-0.71T8,16t0.71,0.29T9,17T8.71,17.71T8,18q-0.42,0-0.71-0.29ZM16,18q-0.42,0-0.71-0.29Q15,17.43 15,17t0.29-0.71T16,16q0.43,0 0.71,0.29T17,17t-0.29,0.71T16,18Z"/></svg>`,
  17: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" height="24px" width="24px" fill="currentColor"><path d="M4,21q-0.82,0-1.41-0.59T2,19V3L3.68,4.67L5.33,3L7,4.67L8.68,3l1.65,1.67L12,3l1.68,1.67L15.33,3L17,4.67L18.68,3l1.65,1.67L22,3V19q0,0.82-0.59,1.41T20,21H4Zm0-2h7V13H4v6Zm9,0h7V17H13v2Zm0-4h7V13H13v2ZM4,11H20V8H4v3Z"/></svg>`,
};
const definition = (
  fr: number,
  id: string,
  name: string,
  group: ToolGroup,
  order: number,
  keywords: readonly string[],
  route?: `/${string}`,
  access = ToolAccess.Public,
): ToolDefinition => {
  const base = {
    fr: "FR-" + String(fr).padStart(2, "0"),
    id,
    name,
    group,
    order,
    keywords,
    access,
    symbol: SYMBOLS[fr] ?? "◇",
    description:
      DESCRIPTIONS[fr] ?? name + " — công cụ trong Personal Toolbox.",
  };
  return route
    ? { ...base, availability: ToolAvailability.Ready, route }
    : { ...base, availability: ToolAvailability.Unavailable };
};
export const TOOL_CATALOG: readonly ToolDefinition[] = [
  definition(
    6,
    "svg-library",
    "Thư viện SVG",
    ToolGroup.Design,
    1,
    ["svg", "icon", "biểu tượng"],
    "/tools/svg-library",
  ),
  definition(
    7,
    "svg-editor",
    "Chỉnh SVG đơn giản",
    ToolGroup.Design,
    2,
    ["svg", "editor", "chỉnh sửa"],
    "/tools/svg-editor",
  ),
  definition(
    8,
    "html-css-samples",
    "Mẫu HTML/CSS",
    ToolGroup.Design,
    3,
    ["button", "input", "table", "mẫu"],
    "/tools/html-css-samples",
  ),
  definition(
    9,
    "html-entities",
    "Ký tự HTML",
    ToolGroup.Development,
    1,
    ["entity", "nbsp", "ký tự"],
    "/tools/html-entities",
  ),
  definition(
    10,
    "regex-library",
    "Thư viện regex",
    ToolGroup.Development,
    2,
    ["biểu thức", "mẫu regex"],
    "/tools/regex-library",
  ),
  definition(
    11,
    "regex-tester",
    "Regex tester",
    ToolGroup.Development,
    3,
    ["thử regex", "biểu thức"],
    "/tools/regex-tester",
  ),
  definition(
    13,
    "image-base64",
    "Ảnh sang Base64",
    ToolGroup.Development,
    4,
    ["ảnh", "base64", "data url", "png", "jpeg", "webp"],
    "/tools/image-base64",
  ),
  definition(
    14,
    "address-generator",
    "Sinh địa chỉ mẫu",
    ToolGroup.Development,
    5,
    ["mac", "ipv6", "địa chỉ", "dữ liệu mẫu"],
    "/tools/address-generator",
  ),
  definition(
    15,
    "calculator",
    "Máy tính",
    ToolGroup.Development,
    6,
    ["tính toán", "calculator", "biểu thức"],
    "/tools/calculator",
  ),
  definition(
    4,
    "stopwatch-alarm",
    "Bấm giờ và báo thức",
    ToolGroup.Time,
    1,
    ["timer", "đồng hồ", "bấm giờ", "báo thức", "alarm"],
    "/tools/stopwatch-alarm",
  ),
  definition(
    12,
    "epoch",
    "Tra epoch",
    ToolGroup.Time,
    2,
    ["timestamp", "epoch", "unix", "thời gian"],
    "/tools/epoch",
  ),
  definition(
    16,
    "date-calculator",
    "Tính ngày",
    ToolGroup.Time,
    3,
    ["ngày", "khoảng cách", "cộng ngày", "trừ ngày"],
    "/tools/date-calculator",
  ),
  definition(
    1,
    "home",
    "Trang chủ",
    ToolGroup.Personal,
    1,
    ["home", "danh mục"],
    "/",
  ),
  definition(
    2,
    "reminders",
    "Nhắc nhở",
    ToolGroup.Personal,
    2,
    ["nhắc nhở", "reminder", "thông báo", "lịch"],
    "/tools/reminders",
    ToolAccess.Authenticated,
  ),
  definition(
    3,
    "notes",
    "Ghi chú",
    ToolGroup.Personal,
    3,
    ["notes", "ghi chép", "văn bản"],
    "/tools/notes",
    ToolAccess.Authenticated,
  ),
  definition(
    5,
    "bmi",
    "BMI",
    ToolGroup.Personal,
    4,
    ["cân nặng", "chiều cao", "bmi", "sức khỏe"],
    "/tools/bmi",
  ),
  definition(
    17,
    "daily-info",
    "Thông tin hàng ngày",
    ToolGroup.Personal,
    5,
    ["telegram", "push", "bản tin", "thời tiết", "lịch âm", "tin tức"],
    "/tools/daily-info",
    ToolAccess.Authenticated,
  ),
];
export const READY_TOOLS = TOOL_CATALOG.filter(
  (tool): tool is ReadyToolDefinition =>
    tool.availability === ToolAvailability.Ready,
);
export const TOOL_GROUP_LABELS: Readonly<Record<ToolGroup, string>> = {
  [ToolGroup.Personal]: "Cá nhân",
  [ToolGroup.Design]: "Thiết kế",
  [ToolGroup.Development]: "Lập trình",
  [ToolGroup.Time]: "Thời gian",
};
export const TOOL_GROUPS = Object.values(ToolGroup).map((id) => ({
  id,
  label: TOOL_GROUP_LABELS[id],
  tools: TOOL_CATALOG.filter((t) => t.group === id),
}));
