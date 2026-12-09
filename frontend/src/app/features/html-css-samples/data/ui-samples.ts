export enum UiSampleGroup {
  Button = "Button",
  Input = "Input",
  Table = "Table",
}
export interface UiSample {
  readonly id: string;
  readonly group: UiSampleGroup;
  readonly variant: string;
  readonly title: string;
  readonly html: string;
  readonly css: string;
  readonly scopeClass: string;
}
function sample(
  id: string,
  group: UiSampleGroup,
  variant: string,
  body: string,
  rules: readonly [string, string][],
): UiSample {
  const scopeClass = "pt-" + id;
  return {
    id,
    group,
    variant,
    title: group + " · " + variant,
    scopeClass,
    html: '<div class="' + scopeClass + '">\n' + body + "\n</div>",
    css: rules
      .map(
        ([selector, body]) =>
          "." + scopeClass + " " + selector + " { " + body + " }",
      )
      .join("\n"),
  };
}
const buttonStyle: [string, string][] = [
  [
    "button",
    "font: 14px Arial, sans-serif; padding: 10px 18px; border-radius: 6px; border: 1px solid #2463eb; background: #2463eb; color: white; cursor: pointer;",
  ],
  [
    "button:disabled",
    "background: #cbd5e1; border-color: #cbd5e1; color: #475569; cursor: not-allowed;",
  ],
];
const inputStyle: [string, string][] = [
  ["label", "display: grid; gap: 8px; font: 14px Arial, sans-serif;"],
  [
    "input",
    "font: inherit; padding: 10px; border: 1px solid #94a3b8; border-radius: 6px; width: 220px; max-width: 100%; box-sizing: border-box;",
  ],
  ["input:disabled", "background: #f1f5f9; color: #64748b;"],
  ['input[aria-invalid="true"]', "border-color: #b91c1c;"],
  ["small", "color: #b91c1c;"],
];
const tableStyle: [string, string][] = [
  [
    "table",
    "border-collapse: collapse; font: 14px Arial, sans-serif; min-width: 300px;",
  ],
  [
    "th, .SCOPE td",
    "border: 1px solid #94a3b8; padding: 10px; text-align: left;",
  ],
  ["th", "background: #e2e8f0;"],
  ["caption", "text-align: left; margin-bottom: 8px;"],
];
const table = (id: string, variant: string, body: string) =>
  sample(
    id,
    UiSampleGroup.Table,
    variant,
    "<table><caption>Bảng minh họa</caption>" + body + "</table>",
    tableStyle.map(([selector, style]) => [
      selector.replace(".SCOPE", "." + "pt-" + id),
      style,
    ]),
  );
export const UI_SAMPLES: readonly UiSample[] = [
  sample(
    "button-primary",
    UiSampleGroup.Button,
    "Primary",
    '<button type="button">Nút chính</button>',
    buttonStyle,
  ),
  sample(
    "button-outline",
    UiSampleGroup.Button,
    "Outline",
    '<button type="button">Nút viền</button>',
    buttonStyle.concat([
      ["button", "background: transparent; color: #2463eb;"],
    ]),
  ),
  sample(
    "button-disabled",
    UiSampleGroup.Button,
    "Disabled",
    '<button type="button" disabled>Không khả dụng</button>',
    buttonStyle,
  ),
  sample(
    "input-default",
    UiSampleGroup.Input,
    "Mặc định",
    '<label>Họ tên <input type="text" placeholder="Nhập họ tên"></label>',
    inputStyle,
  ),
  sample(
    "input-error",
    UiSampleGroup.Input,
    "Lỗi",
    '<label>Email <input type="email" aria-invalid="true" aria-describedby="sample-error" value="email-chua-dung"><small id="sample-error">Email chưa hợp lệ.</small></label>',
    inputStyle,
  ),
  sample(
    "input-disabled",
    UiSampleGroup.Input,
    "Disabled",
    '<label>Họ tên <input type="text" value="Không thể chỉnh" disabled></label>',
    inputStyle,
  ),
  table(
    "table-basic",
    "Cơ bản",
    '<thead><tr><th scope="col">Tên</th><th scope="col">Giá trị</th></tr></thead><tbody><tr><td>A</td><td>10</td></tr><tr><td>B</td><td>20</td></tr></tbody>',
  ),
  table(
    "table-colspan",
    "Tiêu đề gộp hai cột",
    '<thead><tr><th colspan="2" scope="colgroup">Thông tin</th></tr><tr><th scope="col">Tên</th><th scope="col">Giá trị</th></tr></thead><tbody><tr><td>A</td><td>10</td></tr><tr><td>B</td><td>20</td></tr></tbody>',
  ),
  table(
    "table-rowspan",
    "Ô dữ liệu gộp dọc",
    '<thead><tr><th scope="col">Nhóm</th><th scope="col">Tên</th></tr></thead><tbody><tr><td rowspan="2">Thiết kế</td><td>SVG</td></tr><tr><td>CSS</td></tr></tbody>',
  ),
];
