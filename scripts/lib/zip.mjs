// Reading and writing a zip with what Node has (raw deflate and CRC-32 in node:zlib), for a brand sent as one file.
// `writeZip` is deterministic: the same files give the same bytes. `readZip` takes the zip as a stranger's: every name
// is checked, a link, a password, an unknown method or a wrong checksum is refused, and the limits count the bytes as
// they really unpack, never the size a zip claims. Nothing is written here; the caller gets the files in memory.
import { crc32, deflateRawSync, inflateRawSync } from 'node:zlib';
import { UsageError } from './cli.mjs';

const MB = 1024 * 1024;
/** What a zip may hold: files, the size of one, and of all together, unpacked. */
export const LIMITS = { files: 1000, file: 50 * MB, total: 200 * MB };
const LOCAL = 0x04034b50, CENTRAL = 0x02014b50, END = 0x06054b50;
const mb = (n) => `${Math.round(n / MB)} MB`;

/** Files (a Map of path -> bytes) as the bytes of a zip, sorted by name, every date the same. */
export function writeZip(files) {
  const parts = [], central = [];
  let at = 0;
  const names = [...files.keys()].sort();
  for (const n of names) {
    const data = Buffer.from(files.get(n)), packed = deflateRawSync(data, { level: 9 }), name = Buffer.from(n);
    const common = Buffer.alloc(26);   // the fields a local header and a central entry share, from "version needed" on
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x800, 2); common.writeUInt16LE(8, 4); common.writeUInt16LE(0x21, 8);
    common.writeUInt32LE(crc32(data), 10); common.writeUInt32LE(packed.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(name.length, 22);
    const sig = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v); return b; };
    parts.push(sig(LOCAL), common, name, packed);
    const rest = Buffer.alloc(14);   // comment length, disk, internal and external attributes (a regular file), offset
    rest.writeUInt32LE((0o100644 << 16) >>> 0, 6); rest.writeUInt32LE(at, 10);
    central.push(sig(CENTRAL), Buffer.from([20, 3]), common, rest, name);
    at += 30 + name.length + packed.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(END, 0); end.writeUInt16LE(names.length, 8); end.writeUInt16LE(names.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}

/** Throws unless `name` is a plain path inside a folder: relative, `/` between its parts, none of them empty, `.` or `..`. */
export function checkName(name) {
  const shown = JSON.stringify(name).slice(0, 120), bad = (why) => { throw new UsageError(`the zip names ${shown.replace(/^"|"$/g, '')}: ${why}`); };
  if (!name || name.length > 240) bad('an empty or a very long name');
  if (/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(name)) bad('a control character in a name');
  if (name.includes('\\')) bad('a backslash in a name');
  if (name.startsWith('/') || /^[a-z]:/i.test(name)) bad('an absolute path');
  if (name.split('/').some((p) => p === '' || p === '.' || p === '..')) bad('a path that is not plainly inside the folder');
}

/** Throws when two names, or two folders in them, differ only in capitals, or a file is also a folder: such files overwrite each other on some computers. */
function checkTogether(names) {
  const seen = new Map();   // lower case -> { as, file }
  for (const name of names) {
    const parts = name.split('/');
    for (let i = 1; i <= parts.length; i++) {
      const as = parts.slice(0, i).join('/'), key = as.normalize('NFC').toLowerCase(), file = i === parts.length, had = seen.get(key);
      if (had && had.as !== as) throw new UsageError(`the zip names ${had.as} and ${as}, which differ only in capitals`);
      if (had && had.file && file) throw new UsageError(`the zip names ${as} twice`);
      if (had && had.file !== file) throw new UsageError(`the zip names ${as} as a file and as a folder`);
      seen.set(key, { as, file });
    }
  }
}

/** The files of a zip, checked, as a Map of path -> bytes in the zip's own order; folder entries are dropped. */
export function readZip(buf, limits = LIMITS) {
  const damaged = (why) => new UsageError(`the zip is damaged: ${why}`);
  let end = -1;
  for (let i = buf.length - 22; i >= 0 && i >= buf.length - 22 - 0xffff; i--) if (buf.readUInt32LE(i) === END && i + 22 + buf.readUInt16LE(i + 20) === buf.length) { end = i; break; }
  if (end < 0) throw new UsageError('this is not a zip, or not a whole one');
  const count = buf.readUInt16LE(end + 10), size = buf.readUInt32LE(end + 12), start = buf.readUInt32LE(end + 16);
  if (buf.readUInt16LE(end + 4) || buf.readUInt16LE(end + 6) || buf.readUInt16LE(end + 8) !== count) throw new UsageError('the zip is one part of several');
  if (count === 0xffff || start === 0xffffffff) throw new UsageError('the zip is of the large kind (Zip64), which a brand never needs');
  if (start + size !== end) throw damaged('its list of files is not where it says');
  if (count > limits.files) throw new UsageError(`the zip holds ${count} files; at most ${limits.files} are taken`);

  const entries = [];
  let p = start;
  for (let i = 0; i < count; i++) {
    if (p + 46 > end || buf.readUInt32LE(p) !== CENTRAL) throw damaged('its list of files is cut short');
    const n = buf.readUInt16LE(p + 28), next = p + 46 + n + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
    if (next > end) throw damaged('its list of files is cut short');
    let name;
    try { name = new TextDecoder('utf-8', { fatal: true }).decode(buf.subarray(p + 46, p + 46 + n)); } catch { throw new UsageError('the zip has a name that is not readable text (UTF-8)'); }
    const type = (buf.readUInt32LE(p + 38) >>> 16) & 0o170000, folder = name.endsWith('/');
    checkName(folder ? name.slice(0, -1) : name);
    if (type === 0o120000) throw new UsageError(`the zip holds a symbolic link, ${name}; none is taken`);
    if (type && type !== 0o100000 && type !== 0o040000) throw new UsageError(`the zip holds something that is not a file, ${name}`);
    if (buf.readUInt16LE(p + 8) & 1) throw new UsageError(`the zip has a password on ${name}`);
    if (!folder) entries.push({ name, nameBytes: buf.subarray(p + 46, p + 46 + n), method: buf.readUInt16LE(p + 10), crc: buf.readUInt32LE(p + 16), packed: buf.readUInt32LE(p + 20), size: buf.readUInt32LE(p + 24), at: buf.readUInt32LE(p + 42) });
    p = next;
  }
  if (p !== end) throw damaged('its list of files is longer than it says');
  checkTogether(entries.map((e) => e.name));

  const files = new Map();
  let total = 0;
  for (const e of entries) {
    if (e.method !== 0 && e.method !== 8) throw new UsageError(`${e.name} is packed with a method this does not read (${e.method}); zip it again in the usual way`);
    if (e.at + 30 > start || buf.readUInt32LE(e.at) !== LOCAL) throw damaged(`${e.name} is not where the list says`);
    const n = buf.readUInt16LE(e.at + 26), from = e.at + 30 + n + buf.readUInt16LE(e.at + 28);
    if (!buf.subarray(e.at + 30, e.at + 30 + n).equals(e.nameBytes)) throw damaged(`${e.name} has another name inside`);
    if (from + e.packed > start) throw damaged(`${e.name} runs past its place`);
    const room = Math.min(limits.file, limits.total - total), raw = buf.subarray(from, from + e.packed);
    const tooMuch = () => (room < limits.file ? new UsageError(`the zip unpacks to more than ${mb(limits.total)} in all`) : new UsageError(`${e.name} unpacks to more than ${mb(limits.file)}, the most one file may be`));
    let data;
    if (e.method === 0) { if (raw.length > room) throw tooMuch(); data = Buffer.from(raw); }
    else {
      try { data = inflateRawSync(raw, { maxOutputLength: Math.max(1, room) }); } catch (err) { throw err.code === 'ERR_BUFFER_TOO_LARGE' ? tooMuch() : damaged(`${e.name} does not unpack`); }
      if (data.length > room) throw tooMuch();
    }
    if (data.length !== e.size || crc32(data) !== e.crc) throw damaged(`${e.name} is not what the list says`);
    total += data.length;
    files.set(e.name, data);
  }
  return files;
}
