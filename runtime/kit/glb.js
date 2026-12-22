// glb: reads a binary glTF file (.glb), the form a picture-to-3D tool and a modelling program give, into
// plain meshes: nodes with their transforms, triangles, vertex colours, and the standard material (base
// colour, metal and roughness, normal, glow) with the pictures inside the file. A still object only:
// bones, morphs and animations are not read. A file packed with a compression that needs a decoder, or
// that points at other files, is refused in words. parseGlb is pure (Node runs it); buildGlb makes the meshes.
const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const ARRAY = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const PARTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
// extensions that only add something this reader leaves out; any other one a file requires is refused
const FINE = new Set(['KHR_materials_unlit', 'KHR_materials_emissive_strength', 'KHR_materials_ior', 'KHR_materials_specular', 'KHR_materials_clearcoat', 'KHR_materials_sheen']);

/** The two chunks of a .glb: { json, bin }. Throws an Error whose message says what is wrong with the file. */
export function parseGlb(buffer) {
  const v = new DataView(buffer);
  if (buffer.byteLength < 20 || v.getUint32(0, true) !== 0x46546c67) throw new Error('not a .glb file');
  if (v.getUint32(4, true) !== 2) throw new Error(`a .glb of version ${v.getUint32(4, true)}; only version 2 is read`);
  let json = null, bin = null;
  for (let o = 12; o + 8 <= buffer.byteLength;) {
    const n = v.getUint32(o, true), type = v.getUint32(o + 4, true), from = o + 8;
    if (from + n > buffer.byteLength) throw new Error('the file is cut short');
    if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, from, n)));
    else if (type === 0x004e4942 && !bin) bin = { buffer, offset: from, length: n };
    o = from + n;
  }
  if (!json) throw new Error('the file has no description of its parts');
  const odd = (json.extensionsRequired ?? []).filter((e) => !FINE.has(e));
  if (odd.length) throw new Error(`the file needs ${odd.join(', ')}; save it again without compression`);
  if ((json.buffers ?? []).some((b, i) => b.uri || i > 0)) throw new Error('the file points at other files; save it again as one .glb');
  return { json, bin };
}

/** An accessor as { array, size, normalized }: a tight copy, whatever the stride in the file. */
export function readAccessor({ json, bin }, i) {
  const a = json.accessors[i], size = PARTS[a.type], T = ARRAY[a.componentType], step = SIZE[a.componentType] * size;
  if (a.sparse) throw new Error('the file stores some points as differences, which are not read; save it again');
  const out = new T(a.count * size);
  if (a.bufferView == null) return { array: out, size, normalized: !!a.normalized };
  const view = json.bufferViews[a.bufferView], stride = view.byteStride || step, at = bin.offset + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  if (at + stride * (a.count - 1) + step > bin.offset + bin.length) throw new Error('the file is cut short');
  const from = new Uint8Array(bin.buffer), to = new Uint8Array(out.buffer);
  for (let k = 0; k < a.count; k++) to.set(from.subarray(at + k * stride, at + k * stride + step), k * step);
  return { array: out, size, normalized: !!a.normalized };
}

/** How many triangles the file draws, each mesh once. */
export function triangles({ json }) {
  let n = 0;
  for (const m of json.meshes ?? []) for (const p of m.primitives) if ((p.mode ?? 4) === 4) n += (json.accessors[p.indices ?? p.attributes.POSITION].count) / 3;
  return Math.round(n);
}

/** The pictures inside a parsed file, decoded: what buildGlb needs first. */
export function decodePictures({ json, bin }, doc) {
  return Promise.all((json.images ?? []).map(async (im) => {
    if (im.bufferView == null) throw new Error('the file points at a picture outside it; save it again as one .glb');
    const v = json.bufferViews[im.bufferView], url = URL.createObjectURL(new Blob([new Uint8Array(bin.buffer, bin.offset + (v.byteOffset ?? 0), v.byteLength)], { type: im.mimeType }));
    const el = doc.createElement('img');
    el.src = url;
    try { await el.decode(); } catch { throw new Error('a picture in the file cannot be read'); } finally { URL.revokeObjectURL(url); }
    return el;
  }));
}

/** The scene of a parsed file as a THREE.Group. */
export function buildGlb(THREE, glb, pictures) {
  const { json } = glb;
  const WRAP = { 33071: THREE.ClampToEdgeWrapping, 33648: THREE.MirroredRepeatWrapping, 10497: THREE.RepeatWrapping };
  const texture = (ref, colour) => {
    if (!ref) return null;
    const t = json.textures[ref.index], s = json.samplers?.[t.sampler] ?? {};
    if (!pictures[t.source]) return null;
    const tex = new THREE.Texture(pictures[t.source]);
    tex.flipY = false; tex.channel = 0; tex.anisotropy = 4;
    tex.wrapS = WRAP[s.wrapS ?? 10497]; tex.wrapT = WRAP[s.wrapT ?? 10497];
    if (colour) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  const material = (i, painted, flat) => {
    const d = json.materials?.[i] ?? {}, p = d.pbrMetallicRoughness ?? {}, base = p.baseColorFactor ?? [1, 1, 1, 1], mr = texture(p.metallicRoughnessTexture);
    const m = new THREE.MeshStandardMaterial({
      color: new THREE.Color(base[0], base[1], base[2]), map: texture(p.baseColorTexture, true), metalness: p.metallicFactor ?? (json.materials?.[i] ? 1 : 0), roughness: p.roughnessFactor ?? 1, metalnessMap: mr, roughnessMap: mr,
      normalMap: texture(d.normalTexture), emissive: new THREE.Color(...(d.emissiveFactor ?? [0, 0, 0])), emissiveMap: texture(d.emissiveTexture, true), vertexColors: painted, flatShading: flat,
    });
    if (d.normalTexture?.scale != null) m.normalScale.setScalar(d.normalTexture.scale);
    if (d.doubleSided) m.side = THREE.DoubleSide;
    if (d.alphaMode === 'BLEND') { m.transparent = true; m.opacity = base[3]; }
    if (d.alphaMode === 'MASK') m.alphaTest = d.alphaCutoff ?? 0.5;
    return m;
  };
  const NAMES = { POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', COLOR_0: 'color', TANGENT: 'tangent' };
  const meshes = (json.meshes ?? []).map((mesh) => mesh.primitives.filter((p) => (p.mode ?? 4) === 4).map((p) => {
    const g = new THREE.BufferGeometry();
    for (const [key, name] of Object.entries(NAMES)) if (p.attributes[key] != null) { const a = readAccessor(glb, p.attributes[key]); g.setAttribute(name, new THREE.BufferAttribute(a.array, a.size, a.normalized)); }
    if (p.indices != null) g.setIndex(new THREE.BufferAttribute(readAccessor(glb, p.indices).array, 1));
    return { g, m: material(p.material, p.attributes.COLOR_0 != null, p.attributes.NORMAL == null) };
  }));
  const node = (i, depth = 0) => {
    if (depth > 64) throw new Error('the parts of the file contain each other');
    const d = json.nodes[i], o = new THREE.Group();
    if (d.matrix) { o.matrix.fromArray(d.matrix); o.matrix.decompose(o.position, o.quaternion, o.scale); } else {
      if (d.translation) o.position.fromArray(d.translation);
      if (d.rotation) o.quaternion.fromArray(d.rotation);
      if (d.scale) o.scale.fromArray(d.scale);
    }
    for (const { g, m } of meshes[d.mesh] ?? []) { const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; mesh.receiveShadow = true; o.add(mesh); }
    for (const c of d.children ?? []) o.add(node(c, depth + 1));
    return o;
  };
  const group = new THREE.Group();
  const roots = json.scenes?.[json.scene ?? 0]?.nodes ?? (json.nodes ?? []).map((_, i) => i).filter((i) => !json.nodes.some((n) => n.children?.includes(i)));
  for (const i of roots) group.add(node(i));
  return group;
}
