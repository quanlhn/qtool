import createDOMPurify from "dompurify";
import * as css from "css-tree";
import { AcceptedSvg } from "../models/svg-library.models";
import { SvgErrorCode, SvgLibraryError } from "../models/svg-library.enums";

const SVG_NS = "http://www.w3.org/2000/svg";
const XMLNS = "http://www.w3.org/2000/xmlns/";
const XLINK = "http://www.w3.org/1999/xlink";
const UNSAFE_TAGS = new Set(
  "script foreignobject iframe object embed animate animatemotion animatetransform set discard".split(
    " ",
  ),
);
const TAGS = new Set(
  (
    "svg g defs symbol use path rect circle ellipse line polyline polygon text tspan textpath lineargradient radialgradient stop pattern clippath mask filter marker title desc style " +
    "feblend fecolormatrix fecomponenttransfer fecomposite feconvolvematrix fediffuselighting fedisplacementmap fedistantlight fedropshadow feflood fefunca fefuncb fefuncg fefuncr fegaussianblur femerge femergenode femorphology feoffset fepointlight fespecularlighting fespotlight fetile feturbulence"
  ).split(" "),
);
const PROPERTIES = new Set(
  "fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset opacity color stop-color stop-opacity flood-color flood-opacity clip-path clip-rule mask filter marker-start marker-mid marker-end display visibility vector-effect paint-order shape-rendering text-rendering font-family font-size font-style font-weight text-anchor dominant-baseline letter-spacing word-spacing".split(
    " ",
  ),
);
const ATTRIBUTES = new Set(
  "id class style href x y x1 x2 y1 y2 dx dy cx cy r rx ry width height d points viewbox preserveaspectratio transform gradientunits gradienttransform spreadmethod offset patternunits patterncontentunits patterntransform clippathunits maskunits maskcontentunits filterunits primitiveunits in in2 result type values mode operator k1 k2 k3 k4 stddeviation edgemode kernelmatrix order divisor bias targetx targety preservealpha scale xchannelselector ychannelselector radius basefrequency numoctaves seed stitchtiles surfacescale diffuseconstant specularconstant specularexponent limitingconeangle azimuth elevation z pointsatx pointsaty pointsatz exponent slope intercept amplitude tablevalues method spacing startoffset lengthadjust textlength markerunits markerwidth markerheight refx refy orient version role aria-label aria-hidden".split(
    " ",
  ),
);
const CSS_FUNCTIONS = new Set(
  "rgb rgba hsl hsla calc min max clamp".split(" "),
);

/** Never inserts the parsed tree. The accepted Blob is the untouched original File. */
export class SvgSafetyService {
  private readonly purify = createDOMPurify(window);
  isSupported(): boolean {
    return this.purify.isSupported;
  }

  private read(file: Blob): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(new SvgLibraryError(SvgErrorCode.FileRead));
      reader.onabort = reader.onerror;
      reader.readAsArrayBuffer(file);
    });
  }

  async validate(file: File): Promise<AcceptedSvg> {
    if (!file.size) throw new SvgLibraryError(SvgErrorCode.Invalid);
    if (!this.isSupported())
      throw new SvgLibraryError(SvgErrorCode.Unsupported);
    const bytes = new Uint8Array(await this.read(file));
    const encoding =
      bytes[0] === 0xff && bytes[1] === 0xfe
        ? "utf-16le"
        : bytes[0] === 0xfe && bytes[1] === 0xff
          ? "utf-16be"
          : "utf-8";
    let source: string;
    try {
      source = new TextDecoder(encoding, { fatal: true }).decode(bytes);
    } catch {
      throw new SvgLibraryError(SvgErrorCode.Invalid);
    }
    const declared = /^\s*<\?xml\s[^?]*encoding\s*=\s*["']([^"']+)["']/i
      .exec(source)?.[1]
      .toLowerCase();
    if (
      declared &&
      (encoding === "utf-8"
        ? !["utf-8", "utf8"].includes(declared)
        : !["utf-16", encoding].includes(declared))
    ) {
      throw new SvgLibraryError(SvgErrorCode.Unsupported);
    }
    if (/<!DOCTYPE|<!ENTITY|<\?(?!xml(?:\s|\?>))/i.test(source))
      throw new SvgLibraryError(SvgErrorCode.Unsafe);
    const doc = new DOMParser().parseFromString(source, "image/svg+xml");
    const root = doc.documentElement;
    if (
      doc.getElementsByTagName("parsererror").length ||
      root.localName !== "svg" ||
      root.namespaceURI !== SVG_NS
    ) {
      throw new SvgLibraryError(SvgErrorCode.Invalid);
    }
    let unsafe = false,
      unsupported = false,
      invalid = false;
    const ids = new Map<string, Element>();
    const graph = new Map<string, Set<string>>();
    const references: { from: string | null; to: string }[] = [];
    const elements = [root, ...Array.from(root.querySelectorAll("*"))];
    const ownerId = (element: Element | null): string | null => {
      while (element) {
        if (element.hasAttribute("id")) return element.getAttribute("id");
        element = element.parentElement;
      }
      return null;
    };
    for (const element of elements) {
      if (element.hasAttribute("id")) {
        const id = element.getAttribute("id")!;
        if (!id || ids.has(id)) unsafe = true;
        ids.set(id, element);
        const parent = ownerId(element.parentElement);
        if (parent) references.push({ from: parent, to: id });
      }
    }
    const reference = (
      raw: string,
      owners: Element[],
      pngAllowedForClassification = false,
    ) => {
      const value = raw.trim();
      if (
        pngAllowedForClassification &&
        /^data:image\/png;base64,/i.test(value)
      ) {
        unsupported = true;
        return;
      }
      if (!value.startsWith("#") || value.length < 2) {
        unsafe = true;
        return;
      }
      let id: string;
      try {
        id = decodeURIComponent(value.slice(1));
      } catch {
        unsafe = true;
        return;
      }
      if (!ids.has(id)) unsafe = true;
      for (const owner of owners)
        references.push({ from: ownerId(owner), to: id });
    };
    const checkCss = (
      text: string,
      context: "stylesheet" | "declarationList" | "value",
      owner: Element,
      property?: string,
    ) => {
      let tree: css.CssNode;
      try {
        tree = css.parse(text, {
          context,
          onParseError: () => {
            invalid = true;
          },
        });
      } catch {
        invalid = true;
        return;
      }
      const ruleOwners = new Map<css.Rule, Element[]>();
      css.walk(tree, {
        enter(this: css.WalkContext, node: css.CssNode) {
          if (node.type === "Raw") {
            invalid = true;
            const decoded = css.ident.decode(node.value);
            // Raw still fails the gate. Parse decoded escapes separately to classify hidden external URLs.
            try {
              const decodedTree = css.parse(decoded, { context: "value" });
              css.walk(decodedTree, (value) => {
                if (value.type === "Url")
                  reference(css.url.decode(css.generate(value)), [owner]);
              });
            } catch {
              /* The original Raw node remains invalid. */
            }
          }
          if (node.type === "Atrule") {
            if (
              ["import", "font-face"].includes(
                css.ident.decode(node.name).toLowerCase(),
              )
            )
              unsafe = true;
            else unsupported = true;
          }
          if (
            [
              "PseudoClassSelector",
              "PseudoElementSelector",
              "NestingSelector",
              "AttributeSelector",
            ].includes(node.type)
          )
            unsupported = true;
          if (node.type === "Rule") {
            try {
              ruleOwners.set(
                node,
                Array.from(doc.querySelectorAll(css.generate(node.prelude))),
              );
            } catch {
              unsupported = true;
            }
          }
          if (node.type === "Declaration") {
            const name = css.ident.decode(node.property).toLowerCase();
            if (!PROPERTIES.has(name)) unsupported = true;
            else if (css.lexer.matchProperty(name, node.value).error)
              invalid = true;
          }
          if (node.type === "Url") {
            const owners = this.rule
              ? (ruleOwners.get(this.rule) ?? [owner])
              : [owner];
            reference(css.url.decode(css.generate(node)), owners);
          }
          if (node.type === "Function") {
            const name = css.ident.decode(node.name).toLowerCase();
            if (name === "url") {
              const value = css.generate({
                type: "Value",
                children: node.children,
              });
              reference(
                css.url.decode("url(" + value + ")"),
                this.rule ? (ruleOwners.get(this.rule) ?? [owner]) : [owner],
              );
            } else if (!CSS_FUNCTIONS.has(name)) unsupported = true;
          }
        },
      });
      if (property && css.lexer.matchProperty(property, tree).error)
        invalid = true;
    };
    for (const element of elements) {
      const tag = element.localName.toLowerCase();
      if (element.namespaceURI !== SVG_NS || UNSAFE_TAGS.has(tag))
        unsafe = true;
      if (!TAGS.has(tag)) unsupported = true;
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.localName.toLowerCase();
        if (
          name.startsWith("on") ||
          attribute.name.toLowerCase() === "xml:base"
        )
          unsafe = true;
        if (attribute.namespaceURI === XMLNS) {
          if (![SVG_NS, XLINK].includes(attribute.value)) unsafe = true;
          continue;
        }
        if (
          attribute.namespaceURI &&
          !(attribute.namespaceURI === XLINK && name === "href")
        )
          unsafe = true;
        if (name === "href" || name === "src")
          reference(attribute.value, [element], tag === "image");
        else if (name === "style")
          checkCss(attribute.value, "declarationList", element);
        else if (PROPERTIES.has(name))
          checkCss(attribute.value, "value", element, name);
        else if (!ATTRIBUTES.has(name)) unsupported = true;
      }
      if (tag === "style")
        checkCss(element.textContent ?? "", "stylesheet", element);
    }
    for (const { from, to } of references) {
      if (!from) continue;
      if (!graph.has(from)) graph.set(from, new Set());
      graph.get(from)!.add(to);
    }
    const visited = new Set<string>(),
      stack = new Set<string>();
    const visit = (id: string): void => {
      if (stack.has(id)) {
        unsafe = true;
        return;
      }
      if (visited.has(id)) return;
      stack.add(id);
      for (const to of graph.get(id) ?? []) visit(to);
      stack.delete(id);
      visited.add(id);
    };
    for (const id of ids.keys()) visit(id);
    if (unsafe) throw new SvgLibraryError(SvgErrorCode.Unsafe);
    if (unsupported) throw new SvgLibraryError(SvgErrorCode.Unsupported);
    if (invalid) throw new SvgLibraryError(SvgErrorCode.Invalid);
    const clean = this.purify.sanitize(root.cloneNode(true), {
      USE_PROFILES: { svg: true, svgFilters: true },
      NAMESPACE: SVG_NS,
      // Approved profile exception: only after references and cycles passed above.
      ADD_TAGS: ["use"],
      RETURN_DOM: true,
      ALLOW_DATA_ATTR: false,
    });
    const cleanRoot =
      clean?.localName === "svg" ? clean : clean?.querySelector("svg");
    if (!cleanRoot || this.canonical(root) !== this.canonical(cleanRoot))
      throw new SvgLibraryError(SvgErrorCode.Unsupported);
    return { blob: file, policyVersion: 1 };
  }

  private canonical(node: Node): string {
    if (node.nodeType === Node.COMMENT_NODE) return "";
    if (node.nodeType !== Node.ELEMENT_NODE)
      return JSON.stringify([node.nodeType, node.nodeValue]);
    const element = node as Element;
    const attributes = Array.from(element.attributes)
      .filter((attr) => attr.namespaceURI !== XMLNS)
      .map((attr) => [attr.namespaceURI, attr.localName, attr.value])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const children = Array.from(element.childNodes).filter(
      (child) => child.nodeType !== Node.COMMENT_NODE,
    );
    return JSON.stringify([
      element.namespaceURI,
      element.localName,
      attributes,
      children.map((child) => this.canonical(child)),
    ]);
  }
}
