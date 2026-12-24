import { TextEncoderManagement } from "./text-encoder.management";
describe("FR-20 text encoder state", () => {
  it("recomputes on edit, keeps text on error and swaps for a round trip (FR-20-M05)", () => {
    const state = new TextEncoderManagement();
    state.edit("Xin chào");
    expect(state.output()).toBe("WGluIGNow6Bv");
    state.swap();
    expect(state.direction()).toBe("decode");
    expect(state.output()).toBe("Xin chào");
    state.edit("%%%");
    expect(state.error()).toContain("Không phải Base64");
    expect(state.output()).toBe("");
    state.swap();
    expect(state.text()).toBe("%%%");
    state.select("url");
    expect(state.error()).toContain("dấu %");
    state.direction.set("encode");
    expect(state.output()).toBe("%25%25%25");
  });
  it("shows hashes of the newest text only and none for empty text (FR-20-M03)", async () => {
    const state = new TextEncoderManagement();
    state.select("hash");
    state.edit("ab");
    state.edit("abc");
    await vi.waitFor(() => expect(state.hashes()).toHaveLength(4));
    expect(state.hashes()[0].hex.startsWith("ba7816bf")).toBe(true);
    state.edit("");
    await state.hash();
    expect(state.hashes()).toEqual([]);
  });
  it("keeps the previous UUIDs when the count is wrong (FR-20-M04)", () => {
    const state = new TextEncoderManagement();
    state.generate();
    expect(state.uuids()).toHaveLength(5);
    const before = state.uuids();
    state.uuidCount.set("101");
    state.generate();
    expect(state.uuidError()).toContain("1 đến 100");
    expect(state.uuids()).toBe(before);
  });
});
