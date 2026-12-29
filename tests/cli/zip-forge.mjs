// A zip built by hand for the tests, so that what an ordinary zip tool would never write can be written: a name that
// climbs out, a link, a size that lies. Entries: { name, data, method, mode, size, crc, flags, localName }.
import { crc32, deflateRawSync } from 'node:zlib';

export function forgeZip(entries, { comment = '' } = {}) {
  const parts = [], central = [];
  let at = 0;
  for (const e of entries) {
    const data = Buffer.from(e.data ?? ''), method = e.method ?? 8, packed = method === 8 ? deflateRawSync(data) : data;
    const name = Buffer.from(e.name), local = Buffer.from(e.localName ?? e.name), flags = e.flags ?? 0x800, crc = e.crc ?? crc32(data), size = e.size ?? data.length;
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(flags, 6); h.writeUInt16LE(method, 8); h.writeUInt16LE(0x21, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(packed.length, 18); h.writeUInt32LE(size, 22); h.writeUInt16LE(local.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(flags, 8); c.writeUInt16LE(method, 10); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(size, 24); c.writeUInt16LE(name.length, 28);
    c.writeUInt32LE(((e.mode ?? 0o100644) << 16) >>> 0, 38); c.writeUInt32LE(at, 42);
    parts.push(h, local, packed); central.push(c, name);
    at += 30 + local.length + packed.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16); end.writeUInt16LE(comment.length, 20);
  return Buffer.concat([...parts, dir, end, Buffer.from(comment)]);
}
