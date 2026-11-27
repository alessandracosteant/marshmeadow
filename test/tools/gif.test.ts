import { describe, expect, it } from "vitest";
import { encodeGif, lzwEncode } from "../../src/tools/gif.ts";
import { createRng } from "../../src/engine/rng.ts";

/** Reference GIF LZW decoder, written independently from the encoder. */
function lzwDecode(bytes: Uint8Array, minCodeSize: number): number[] {
  let pos = 0;
  let bit = 0;
  const read = (size: number): number => {
    let v = 0;
    for (let i = 0; i < size; i++) {
      const b = ((bytes[pos] ?? 0) >> bit) & 1;
      v |= b << i;
      if (++bit === 8) {
        bit = 0;
        pos++;
      }
    }
    return v;
  };
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let size = minCodeSize + 1;
  let dict: number[][] = [];
  const reset = (): void => {
    dict = Array.from({ length: clear + 2 }, (_, i) => [i]);
    size = minCodeSize + 1;
  };
  reset();
  const out: number[] = [];
  let prev: number[] | null = null;
  for (;;) {
    const code = read(size);
    if (code === clear) {
      reset();
      prev = null;
      continue;
    }
    if (code === eoi) break;
    let entry: number[];
    if (prev === null) entry = dict[code] ?? [];
    else if (code < dict.length) {
      entry = dict[code] ?? [];
      dict.push([...prev, entry[0] ?? 0]);
    } else {
      entry = [...prev, prev[0] ?? 0];
      dict.push(entry);
    }
    out.push(...entry);
    prev = entry;
    if (dict.length === 1 << size && size < 12) size++;
  }
  return out;
}

describe("GIF LZW", () => {
  it.each([
    ["a short run", [0, 0, 0, 1, 1, 0, 2, 3]],
    ["a constant image", Array(5000).fill(1)],
    ["noise that fills the 4096-entry table", Array.from({ length: 30000 }, (_, i) => (createRng(i).next() * 16) | 0)],
  ])("round-trips %s", (_, data) => {
    expect(lzwDecode(lzwEncode(data, 4), 4)).toEqual(data);
  });
});

describe("encodeGif", () => {
  it("writes header, size, loop extension and trailer", () => {
    const red = new Uint8Array([255, 0, 0, 255, 0, 0, 255, 255]);
    const gif = encodeGif(2, 1, [
      { data: red, delayCs: 10 },
      { data: red, delayCs: 10 },
    ]);
    expect(new TextDecoder().decode(gif.subarray(0, 6))).toBe("GIF89a");
    expect(gif[6]).toBe(2);
    expect(new TextDecoder().decode(gif)).toContain("NETSCAPE2.0");
    expect(gif.at(-1)).toBe(0x3b);
  });

  it("refuses more than 256 colours", () => {
    const data = new Uint8Array(300 * 4).map((_, i) => (i % 4 === 0 ? Math.floor(i / 4) % 256 : i % 4 === 1 ? Math.floor(i / 1024) : 0));
    expect(() => encodeGif(300, 1, [{ data, delayCs: 1 }])).toThrow(/256/);
  });
});
