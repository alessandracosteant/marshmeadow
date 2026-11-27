/**
 * Minimal animated GIF89a encoder: one global palette (exact colours, at most
 * 256), LZW compression, infinite loop. Node-free; used by tooling only.
 */

export interface GifFrame {
  data: Uint8ClampedArray | Uint8Array;
  delayCs: number;
}

class ByteWriter {
  private bytes: number[] = [];
  byte(b: number): void {
    this.bytes.push(b & 255);
  }
  u16(v: number): void {
    this.byte(v);
    this.byte(v >> 8);
  }
  ascii(s: string): void {
    for (const ch of s) this.byte(ch.charCodeAt(0));
  }
  all(xs: ArrayLike<number>): void {
    for (let i = 0; i < xs.length; i++) this.byte(xs[i] ?? 0);
  }
  done(): Uint8Array {
    return Uint8Array.from(this.bytes);
  }
}

/** LZW as GIF wants it: variable code size from minCodeSize + 1 up to 12 bits. */
export function lzwEncode(indices: ArrayLike<number>, minCodeSize: number): Uint8Array {
  const out: number[] = [];
  let cur = 0;
  let curBits = 0;
  const write = (code: number, size: number): void => {
    cur |= code << curBits;
    curBits += size;
    while (curBits >= 8) {
      out.push(cur & 255);
      cur >>>= 8;
      curBits -= 8;
    }
  };
  const clear = 1 << minCodeSize;
  const eoi = clear + 1;
  let codeSize = minCodeSize + 1;
  let next = eoi + 1;
  let table = new Map<number, number>();
  write(clear, codeSize);
  if (indices.length === 0) {
    write(eoi, codeSize);
    if (curBits > 0) out.push(cur & 255);
    return Uint8Array.from(out);
  }
  let prefix = indices[0] ?? 0;
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i] ?? 0;
    const key = (prefix << 8) | k;
    const found = table.get(key);
    if (found !== undefined) {
      prefix = found;
      continue;
    }
    write(prefix, codeSize);
    if (next === 4096) {
      write(clear, codeSize);
      table = new Map();
      next = eoi + 1;
      codeSize = minCodeSize + 1;
    } else {
      if (next >= 1 << codeSize) codeSize++;
      table.set(key, next++);
    }
    prefix = k;
  }
  write(prefix, codeSize);
  write(eoi, codeSize);
  if (curBits > 0) out.push(cur & 255);
  return Uint8Array.from(out);
}

export function encodeGif(width: number, height: number, frames: readonly GifFrame[]): Uint8Array {
  // Global palette from the exact colours used.
  const index = new Map<number, number>();
  const colours: number[] = [];
  const indexed = frames.map((f) => {
    const px = new Uint8Array(width * height);
    for (let i = 0; i < px.length; i++) {
      const rgb = ((f.data[i * 4] ?? 0) << 16) | ((f.data[i * 4 + 1] ?? 0) << 8) | (f.data[i * 4 + 2] ?? 0);
      let j = index.get(rgb);
      if (j === undefined) {
        j = colours.length;
        if (j >= 256) throw new RangeError("More than 256 colours: the GIF encoder does not quantise");
        index.set(rgb, j);
        colours.push(rgb);
      }
      px[i] = j;
    }
    return px;
  });
  const bits = Math.max(1, Math.ceil(Math.log2(Math.max(2, colours.length))));
  const size = 1 << bits;

  const w = new ByteWriter();
  w.ascii("GIF89a");
  w.u16(width);
  w.u16(height);
  w.byte(0x80 | ((bits - 1) << 4) | (bits - 1)); // global table, colour resolution, table size
  w.byte(0); // background index
  w.byte(0); // aspect
  for (let i = 0; i < size; i++) {
    const c = colours[i] ?? 0;
    w.byte(c >> 16);
    w.byte(c >> 8);
    w.byte(c);
  }
  // Loop forever (NETSCAPE2.0 application extension).
  w.all([0x21, 0xff, 0x0b]);
  w.ascii("NETSCAPE2.0");
  w.all([0x03, 0x01, 0x00, 0x00, 0x00]);

  const minCode = Math.max(2, bits);
  frames.forEach((f, n) => {
    w.all([0x21, 0xf9, 0x04, 0x04]); // graphic control: disposal "do not dispose"
    w.u16(f.delayCs);
    w.all([0x00, 0x00]);
    w.byte(0x2c);
    w.u16(0);
    w.u16(0);
    w.u16(width);
    w.u16(height);
    w.byte(0);
    w.byte(minCode);
    const lzw = lzwEncode(indexed[n] ?? new Uint8Array(), minCode);
    for (let i = 0; i < lzw.length; i += 255) {
      const chunk = lzw.subarray(i, i + 255);
      w.byte(chunk.length);
      w.all(chunk);
    }
    w.byte(0);
  });
  w.byte(0x3b);
  return w.done();
}
