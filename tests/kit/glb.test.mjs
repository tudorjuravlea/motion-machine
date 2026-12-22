// runtime/kit/glb.js: the demo's object reads whole, and a file this reader cannot take is refused in words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseGlb, readAccessor, triangles } from '../../runtime/kit/glb.js';

const file = readFileSync(new URL('../../patterns/3d/object/demo/assets/mug.glb', import.meta.url));
const bytes = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
const pack = (json, bin = Buffer.alloc(0)) => {
  let j = Buffer.from(JSON.stringify(json)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + j.length + bin.length, 8); head.writeUInt32LE(j.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const mid = Buffer.alloc(8); mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x004e4942, 4);
  return bytes(Buffer.concat([head, j, mid, bin]));
};

test('the demo object: its parts, its points inside the box the file states, its triangles', () => {
  const glb = parseGlb(bytes(file)), { json } = glb;
  assert.equal(json.meshes[0].primitives.length, 4);
  assert.ok(triangles(glb) > 2000 && triangles(glb) < 10000);
  for (const p of json.meshes[0].primitives) {
    const a = json.accessors[p.attributes.POSITION], got = readAccessor(glb, p.attributes.POSITION);
    assert.equal(got.array.length, a.count * 3);
    for (let i = 0; i < got.array.length; i++) assert.ok(got.array[i] >= a.min[i % 3] - 1e-6 && got.array[i] <= a.max[i % 3] + 1e-6);
    assert.ok(Math.max(...readAccessor(glb, p.indices).array) < a.count);
  }
});

test('points stored side by side with something else are read by their stride', () => {
  const bin = Buffer.alloc(32); [1, 2, 3, 9, 4, 5, 6, 9].forEach((v, i) => bin.writeFloatLE(v, i * 4));
  const glb = parseGlb(pack({ accessors: [{ bufferView: 0, componentType: 5126, count: 2, type: 'VEC3' }], bufferViews: [{ buffer: 0, byteLength: 32, byteStride: 16 }], buffers: [{ byteLength: 32 }] }, bin));
  assert.deepEqual([...readAccessor(glb, 0).array], [1, 2, 3, 4, 5, 6]);
});

test('what it cannot read it refuses, saying what to do', () => {
  assert.throws(() => parseGlb(bytes(Buffer.from('<!doctype html><html><body>404</body></html>'))), /not a \.glb/);
  assert.throws(() => parseGlb(pack({ extensionsRequired: ['KHR_draco_mesh_compression'] })), /without compression/);
  assert.throws(() => parseGlb(pack({ buffers: [{ uri: 'mug.bin', byteLength: 4 }] })), /one \.glb/);
  assert.throws(() => parseGlb(bytes(file).slice(0, file.length - 400)), /cut short/);
});
