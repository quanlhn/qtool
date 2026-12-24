import { bytesToBase64 } from "../../../shared/encoding/base64";
import { decodeJwt, duration } from "./jwt";
const part = (value: unknown) =>
  bytesToBase64(
    new TextEncoder().encode(
      typeof value === "string" ? value : JSON.stringify(value),
    ),
    true,
  );
const token = (payload: unknown, header: unknown = { alg: "HS256" }) =>
  `${part(header)}.${part(payload)}.c2ln`;
const NOW = Date.UTC(2026, 11, 24, 3, 0, 0),
  TZ = "Asia/Ho_Chi_Minh",
  seconds = NOW / 1000;
const decode = (raw: string) => {
  const r = decodeJwt(raw, NOW, TZ);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const errorOf = (raw: string) => {
  const r = decodeJwt(raw, NOW, TZ);
  return r.ok ? "" : r.error;
};
describe("FR-19 JWT decode only", () => {
  it("reads the RFC 7519 example token (FR-19-T01)", () => {
    const r = decode(
      "eyJ0eXAiOiJKV1QiLA0KICJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJqb2UiLA0KICJleHAiOjEzMDA4MTkzODAsDQogImh0dHA6Ly9leGFtcGxlLmNvbS9pc19yb290Ijp0cnVlfQ.dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
    );
    expect(r.algorithm).toBe("HS256");
    expect(JSON.parse(r.payload)).toEqual({
      iss: "joe",
      exp: 1300819380,
      "http://example.com/is_root": true,
    });
    expect(r.times[0]).toMatchObject({
      claim: "exp",
      iso: "2011-03-22T18:43:00.000Z",
      state: "warning",
    });
    expect(r.times[0].local).toContain("01:43:00");
    expect(r.times[0].local).toContain("23/03/2011");
    expect(r.times[0].note).toContain("Đã hết hạn");
  });
  it("accepts a Bearer prefix and UTF-8 claims, keeps big numbers (FR-19-T01)", () => {
    const r = decode(
      "Authorization: Bearer " +
        token('{"name":"Nguyễn Văn Ả","id":12345678901234567890}') +
        "\n",
    );
    expect(r.payload).toContain("Nguyễn Văn Ả");
    expect(r.payload).toContain("12345678901234567890");
    expect(r.hasExpiry).toBe(false);
    expect(r.times).toEqual([]);
  });
  it("explains exp, nbf and iat against the clock (FR-19-T02)", () => {
    const [exp, nbf, iat] = decode(
      token({ iat: seconds - 90, nbf: seconds + 60, exp: seconds + 7500 }),
    ).times;
    expect(exp).toMatchObject({ state: "ok", note: "Còn 2 giờ 5 phút" });
    expect(exp.local).toContain("12:05:00");
    expect(nbf).toMatchObject({ state: "warning" });
    expect(iat).toMatchObject({ note: "Cách đây 1 phút 30 giây", state: "ok" });
    expect(decode(token({ exp: seconds })).times[0].note).toContain(
      "Đã hết hạn",
    );
    expect(decode(token({ exp: NOW })).times[0].note).toContain("mili giây");
    for (const exp of ["1700000000", null, 1e300, {}])
      expect(decode(token({ exp })).times[0]).toMatchObject({
        iso: "—",
        state: "warning",
      });
  });
  it("rejects what is not a JWT with a reason (FR-19-T03)", () => {
    expect(errorOf("abc")).toContain("có 1 phần");
    expect(errorOf("a.b.c.d.e")).toContain("JWE");
    expect(errorOf(`!!.${part({})}.x`)).toBe("Header không phải Base64URL.");
    expect(errorOf(`${part({})}.${part("[1]")}.`)).toContain("đối tượng");
    expect(errorOf(`${part({})}.${part("{x}")}.`)).toContain("JSON");
    expect(errorOf(`${part({})}._w.`)).toContain("UTF-8");
    expect(errorOf(`${part({})}.${part({})}.***`)).toContain("chữ ký");
    expect(decode(`${part({ alg: "none" })}.${part({})}.`)).toMatchObject({
      algorithm: "none",
      signature: "",
    });
  });
  it("formats durations with two units", () => {
    expect(duration(500)).toBe("0 giây");
    expect(duration(86_400_000 + 5_000)).toBe("1 ngày");
    expect(duration(3 * 86_400_000 + 3_600_000)).toBe("3 ngày 1 giờ");
  });
});
