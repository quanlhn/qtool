import { normalizeCatalogText } from "../../../core/catalog/catalog-search";

export interface HtmlEntity {
  readonly id: string;
  readonly character: string;
  readonly name: string;
  readonly description: string;
  /** "" when HTML has no name for the character. */
  readonly namedEntity: string;
  readonly decimalEntity: string;
  readonly invisible: boolean;
}
/** Name ("" when HTML has none), code point, Vietnamese description. */
const entries: readonly (readonly [string, number, string])[] = [
  ["nbsp", 160, "Khoảng trắng không ngắt dòng"],
  ["shy", 173, "Dấu gạch nối ẩn, chỉ hiện khi ngắt dòng"],
  ["amp", 38, "Dấu và"],
  ["lt", 60, "Nhỏ hơn"],
  ["gt", 62, "Lớn hơn"],
  ["quot", 34, "Ngoặc kép"],
  ["apos", 39, "Nháy đơn"],
  ["ldquo", 8220, "Mở ngoặc kép cong"],
  ["rdquo", 8221, "Đóng ngoặc kép cong"],
  ["lsquo", 8216, "Mở nháy đơn cong"],
  ["rsquo", 8217, "Đóng nháy đơn cong"],
  ["laquo", 171, "Mở ngoặc kép góc"],
  ["raquo", 187, "Đóng ngoặc kép góc"],
  ["", 8363, "Đồng Việt Nam"],
  ["euro", 8364, "Đồng euro"],
  ["pound", 163, "Bảng Anh"],
  ["yen", 165, "Yên Nhật"],
  ["copy", 169, "Bản quyền"],
  ["reg", 174, "Nhãn hiệu đăng ký"],
  ["trade", 8482, "Thương hiệu"],
  ["hellip", 8230, "Dấu ba chấm"],
  ["ndash", 8211, "Gạch ngang ngắn"],
  ["mdash", 8212, "Gạch ngang dài"],
  ["bull", 8226, "Chấm tròn"],
  ["middot", 183, "Chấm giữa dòng"],
  ["larr", 8592, "Mũi tên trái"],
  ["uarr", 8593, "Mũi tên lên"],
  ["rarr", 8594, "Mũi tên phải"],
  ["darr", 8595, "Mũi tên xuống"],
  ["harr", 8596, "Mũi tên hai chiều"],
  ["check", 10003, "Dấu tích"],
  ["deg", 176, "Dấu độ"],
  ["times", 215, "Dấu nhân"],
  ["divide", 247, "Dấu chia"],
  ["minus", 8722, "Dấu trừ"],
  ["plusmn", 177, "Cộng trừ"],
  ["ne", 8800, "Khác"],
  ["le", 8804, "Nhỏ hơn hoặc bằng"],
  ["ge", 8805, "Lớn hơn hoặc bằng"],
  ["asymp", 8776, "Xấp xỉ"],
  ["infin", 8734, "Vô cực"],
  ["sup2", 178, "Mũ hai, mét vuông"],
  ["sup3", 179, "Mũ ba, mét khối"],
  ["frac12", 189, "Một phần hai"],
  ["micro", 181, "Micro"],
];
export const HTML_ENTITIES: readonly HtmlEntity[] = entries.map(
  ([name, code, description]) => ({
    id: name || String(code),
    character: String.fromCodePoint(code),
    name,
    description,
    namedEntity: name && `&${name};`,
    decimalEntity: `&#${code};`,
    invisible: code === 160 || code === 173,
  }),
);
/** Accent-insensitive; one sign on its own ("&", ">") finds that character, not every code that contains it. */
export function filterEntities(query: string): readonly HtmlEntity[] {
  const text = query.trim(),
    q = normalizeCatalogText(text);
  if (!q) return HTML_ENTITIES;
  if ([...text].length === 1 && !/[\p{L}\p{N}]/u.test(text))
    return HTML_ENTITIES.filter((e) => e.character === text);
  return HTML_ENTITIES.filter((e) =>
    [e.character, e.namedEntity, e.decimalEntity, e.description].some((s) =>
      normalizeCatalogText(s).includes(q),
    ),
  );
}
