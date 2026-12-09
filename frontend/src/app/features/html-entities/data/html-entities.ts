export interface HtmlEntity {
  readonly id: string;
  readonly character: string;
  readonly name: string;
  readonly description: string;
  readonly namedEntity: string;
  readonly decimalEntity: string;
  readonly keywords: readonly string[];
  readonly invisibleLabel: string;
}
const entries: readonly (readonly [string, number, string])[] = [
  ["nbsp", 160, "Khoảng trắng không ngắt dòng"],
  ["amp", 38, "Dấu và"],
  ["lt", 60, "Nhỏ hơn"],
  ["gt", 62, "Lớn hơn"],
  ["quot", 34, "Ngoặc kép"],
  ["apos", 39, "Nháy đơn"],
  ["copy", 169, "Bản quyền"],
  ["reg", 174, "Nhãn hiệu đăng ký"],
  ["trade", 8482, "Thương hiệu"],
  ["euro", 8364, "Đồng euro"],
  ["hellip", 8230, "Dấu ba chấm"],
  ["ndash", 8211, "Gạch ngang ngắn"],
  ["mdash", 8212, "Gạch ngang dài"],
  ["bull", 8226, "Chấm tròn"],
  ["times", 215, "Dấu nhân"],
  ["divide", 247, "Dấu chia"],
];
export const HTML_ENTITIES: readonly HtmlEntity[] = entries.map(
  ([id, code, description]) => ({
    id,
    character: String.fromCodePoint(code),
    name: id,
    description,
    namedEntity: "&" + id + ";",
    decimalEntity: "&#" + code + ";",
    keywords: [id, String(code), description],
    invisibleLabel: id === "nbsp" ? "Khoảng trắng không ngắt dòng" : "",
  }),
);
export function filterEntities(query: string): readonly HtmlEntity[] {
  const q = query.toLowerCase();
  return HTML_ENTITIES.filter((e) =>
    [
      e.character,
      e.name,
      e.description,
      e.namedEntity,
      e.decimalEntity,
      ...e.keywords,
    ].some((s) => s.toLowerCase().includes(q)),
  );
}
