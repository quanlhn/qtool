export enum ToolGroup {
  Design = "design",
  Development = "development",
  Time = "time",
  Personal = "personal",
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
  [ToolGroup.Design]: "Thiết kế",
  [ToolGroup.Development]: "Lập trình",
  [ToolGroup.Time]: "Thời gian",
  [ToolGroup.Personal]: "Cá nhân",
};
export const TOOL_GROUPS = Object.values(ToolGroup).map((id) => ({
  id,
  label: TOOL_GROUP_LABELS[id],
  tools: TOOL_CATALOG.filter((t) => t.group === id),
}));
