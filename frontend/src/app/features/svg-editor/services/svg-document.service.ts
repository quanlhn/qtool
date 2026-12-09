import * as css from "css-tree";
export interface SvgEditableElement {
  readonly key: string;
  readonly label: string;
  readonly tag: string;
  readonly editable: boolean;
  readonly readonlyReason: string;
}
export interface SvgDimensions {
  readonly width: number | null;
  readonly height: number | null;
  readonly editable: boolean;
}
export class SvgDocumentService {
  parse(xml: string): XMLDocument {
    return new DOMParser().parseFromString(xml, "image/svg+xml");
  }
  serialize(doc: XMLDocument): string {
    return new XMLSerializer().serializeToString(doc.documentElement);
  }
  describe(xml: string, key: string, property: string): string {
    const element = this.parse(xml).querySelectorAll("*").item(Number(key));
    if (!element) return "Chưa chọn phần tử.";
    let value = element.getAttribute(property) ?? "";
    const tree = css.parse(element.getAttribute("style") ?? "", {
      context: "declarationList",
    });
    css.walk(tree, (node) => {
      if (node.type === "Declaration" && node.property === property)
        value =
          css.generate(node.value) + (node.important ? " !important" : "");
    });
    return value || "Kế thừa hoặc stylesheet — giữ nguyên nếu không áp dụng.";
  }
  elements(xml: string): readonly SvgEditableElement[] {
    const doc = this.parse(xml),
      targets = Array.from(doc.querySelectorAll("use"))
        .map((e) =>
          doc.getElementById(
            (
              e.getAttribute("href") ??
              e.getAttributeNS("http://www.w3.org/1999/xlink", "href") ??
              ""
            ).slice(1),
          ),
        )
        .filter((e): e is NonNullable<typeof e> => !!e);
    const all = Array.from(doc.querySelectorAll("*"));
    return all.flatMap((element, index) => {
      if (
        ![
          "path",
          "rect",
          "circle",
          "ellipse",
          "line",
          "polyline",
          "polygon",
        ].includes(element.localName)
      )
        return [];
      const editable =
        !element.closest("defs,symbol,clipPath,mask,pattern,marker") &&
        !targets.some((t) => t === element || t.contains(element));
      return [
        {
          key: String(index),
          label:
            element.localName +
            (element.id ? " #" + element.id : "") +
            " · " +
            (index + 1),
          tag: element.localName,
          editable,
          readonlyReason: editable
            ? ""
            : "Hình dùng trong định nghĩa hoặc được chia sẻ qua use; chỉ xem.",
        },
      ];
    });
  }
  property(xml: string, key: string, property: string, value: string): string {
    if (
      !["fill", "stroke", "stroke-width"].includes(property) ||
      !this.elements(xml).some((e) => e.key === key && e.editable)
    )
      throw new Error("Chọn một phần tử có thể chỉnh.");
    const trimmed = value.trim();
    if (property === "stroke-width") {
      if (!trimmed || !Number.isFinite(Number(trimmed)) || Number(trimmed) < 0)
        throw new Error("Độ dày nét phải là số không âm.");
    } else {
      const tree = css.parse(trimmed, { context: "value" });
      let safe = true;
      css.walk(tree, (n) => {
        if (
          n.type === "Url" ||
          n.type === "Raw" ||
          (n.type === "Function" &&
            !["rgb", "rgba", "hsl", "hsla"].includes(n.name.toLowerCase()))
        )
          safe = false;
      });
      if (
        !safe ||
        (!["none"].includes(trimmed) &&
          css.lexer.matchProperty("color", tree).error)
      )
        throw new Error("Nhập màu đơn hợp lệ hoặc none.");
    }
    const doc = this.parse(xml),
      target = doc.querySelectorAll("*").item(Number(key));
    if (!target) throw new Error("Không tìm thấy phần tử.");
    const declarations = css.parse(target.getAttribute("style") ?? "", {
      context: "declarationList",
    });
    if (declarations.type !== "DeclarationList")
      throw new Error("Không đọc được kiểu của phần tử.");
    declarations.children.forEach((node, item, list) => {
      if (
        node.type === "Declaration" &&
        node.property.toLowerCase() === property
      )
        list.remove(item);
    });
    const patch = css.parse(property + ":" + trimmed + "!important", {
      context: "declarationList",
    });
    if (patch.type === "DeclarationList")
      patch.children.forEach((n) => declarations.children.appendData(n));
    target.setAttribute("style", css.generate(declarations));
    return this.serialize(doc);
  }
  dimensions(xml: string): SvgDimensions {
    const root = this.parse(xml).documentElement;
    const parse = (value: string | null): number | null => {
      if (!value) return null;
      if (!/^\s*(?:\d+(?:\.\d*)?|\.\d+)(?:px)?\s*$/.test(value)) return null;
      const n = Number(value.trim().replace(/px$/, ""));
      return n > 0 && Number.isFinite(n) ? n : null;
    };
    const view = (root.getAttribute("viewBox") ?? "")
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    const width = root.hasAttribute("width")
      ? parse(root.getAttribute("width"))
      : view.length === 4 && view[2] > 0
        ? view[2]
        : null;
    const height = root.hasAttribute("height")
      ? parse(root.getAttribute("height"))
      : view.length === 4 && view[3] > 0
        ? view[3]
        : null;
    return {
      width,
      height,
      editable:
        (!root.hasAttribute("width") || width !== null) &&
        (!root.hasAttribute("height") || height !== null),
    };
  }
  resize(
    xml: string,
    dimension: "width" | "height",
    raw: string,
    lock: boolean,
  ): string {
    const value = Number(raw),
      current = this.dimensions(xml);
    if (
      !raw.trim() ||
      !Number.isFinite(value) ||
      value <= 0 ||
      !current.editable
    )
      throw new Error(
        "Kích thước phải là số dương; đơn vị hiện tại cần được hỗ trợ.",
      );
    if (lock && (!current.width || !current.height))
      throw new Error("Nhập đủ hai kích thước với khóa tỷ lệ tắt trước.");
    const doc = this.parse(xml);
    doc.documentElement.setAttribute(dimension, String(value));
    if (lock && current.width && current.height) {
      const other = dimension === "width" ? "height" : "width";
      const result =
        dimension === "width"
          ? (value * current.height) / current.width
          : (value * current.width) / current.height;
      if (!Number.isFinite(result) || result <= 0)
        throw new Error("Kích thước vượt phạm vi.");
      doc.documentElement.setAttribute(other, String(result));
    }
    return this.serialize(doc);
  }
}
