// The pure half of `mm stock`: references, search addresses, the rows a Pexels or Pixabay answer becomes, the
// ranking by shape and palette, the record beside a fetched file, the first-bytes check and a brand's stock.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, colourDistance, itemUrl, parseRef, pickFile, rank, readDefaults, recordOf, rowsOf, searchUrl, sniffMedia } from '../../scripts/lib/stock.mjs';

const PEXELS_VIDEO = { videos: [{ id: 11, width: 3840, height: 2160, duration: 12, url: 'https://www.pexels.com/video/11/', user: { name: 'Ana', url: 'https://www.pexels.com/@ana' },
  video_files: [{ file_type: 'video/mp4', width: 640, height: 360, link: 'https://videos.pexels.com/a-360.mp4' }, { file_type: 'video/mp4', width: 1920, height: 1080, link: 'https://videos.pexels.com/a-1080.mp4' }, { file_type: 'video/mp4', width: 3840, height: 2160, link: 'https://videos.pexels.com/a-2160.mp4' }, { file_type: 'application/x-mpegURL', width: 1920, height: 1080, link: 'https://videos.pexels.com/a.m3u8' }] }] };
const PEXELS_PHOTO = { photos: [{ id: 21, width: 4000, height: 6000, url: 'https://www.pexels.com/photo/21/', photographer: 'Bo', photographer_url: 'https://www.pexels.com/@bo', avg_color: '#B0461C', alt: 'a warm desk', src: { original: 'https://images.pexels.com/photos/21/x.jpeg' } }] };
const PIXABAY_VIDEO = { hits: [{ id: 31, pageURL: 'https://pixabay.com/videos/id-31/', tags: 'city, night', duration: 20, user: 'Cy', user_id: 7, videos: { large: { url: 'https://cdn.pixabay.com/v/31-large.mp4', width: 2560, height: 1440 }, medium: { url: 'https://cdn.pixabay.com/v/31-medium.mp4', width: 1280, height: 720 }, tiny: { url: '', width: 0, height: 0 } } }] };
const PIXABAY_PHOTO = { hits: [{ id: 41, pageURL: 'https://pixabay.com/photos/id-41/', tags: 'tea, cup', imageWidth: 1920, imageHeight: 1080, largeImageURL: 'https://pixabay.com/get/41_1280.jpg', user: 'Di', user_id: 9 }, { id: 42, pageURL: 'https://pixabay.com/photos/id-42/', tags: 'x', largeImageURL: 'http://insecure.example/42.jpg' }] };

test('a reference names its service, kind and id, or a library file; anything else is none', () => {
  assert.deepEqual(parseRef('pexels:video:123'), { source: 'pexels', kind: 'video', id: '123' });
  assert.deepEqual(parseRef('pixabay:photo:9'), { source: 'pixabay', kind: 'photo', id: '9' });
  assert.deepEqual(parseRef('library:/a/b c.mp4'), { source: 'library', kind: null, id: '/a/b c.mp4' });
  for (const bad of ['pexels:123', 'pexels:audio:1', 'pixabay:photo:1; rm', 'library:', 'https://x']) assert.equal(parseRef(bad), null, bad);
});

test('the search and item addresses: each service\'s own host, shape as its orientation word, the key only in Pixabay\'s', () => {
  const p = new URL(searchUrl('pexels', { q: 'tea cup', kind: 'video', shape: '9x16', count: 5 }));
  assert.equal(p.origin + p.pathname, 'https://api.pexels.com/v1/videos/search');
  assert.deepEqual([p.searchParams.get('query'), p.searchParams.get('orientation'), p.searchParams.get('per_page')], ['tea cup', 'portrait', '5']);
  assert.equal(new URL(searchUrl('pexels', { q: 'a', kind: 'photo', shape: '1x1' })).searchParams.get('orientation'), 'square');
  const x = new URL(searchUrl('pixabay', { q: 'tea', kind: 'photo', shape: '16x9', key: 'K' }));
  assert.equal(x.origin + x.pathname, 'https://pixabay.com/api/');
  assert.deepEqual([x.searchParams.get('key'), x.searchParams.get('orientation'), x.searchParams.get('safesearch'), x.searchParams.get('image_type')], ['K', 'horizontal', 'true', 'photo']);
  assert.equal(new URL(searchUrl('pixabay', { q: 'tea', kind: 'video', shape: '9x16', key: 'K' })).searchParams.get('orientation'), null, 'Pixabay has no orientation for clips');
  assert.equal(new URL(searchUrl('pixabay', { q: 'tea', kind: 'photo', shape: '1x1', key: 'K' })).searchParams.get('orientation'), null, 'and no square');
  assert.equal(itemUrl('pexels', 'video', '11'), 'https://api.pexels.com/v1/videos/videos/11');
  assert.equal(itemUrl('pexels', 'photo', '21'), 'https://api.pexels.com/v1/photos/21');
  assert.equal(new URL(itemUrl('pixabay', 'video', '31', 'K')).searchParams.get('id'), '31');
  for (const s of Object.values(SOURCES)) assert.ok(s.licenceUrl.startsWith('https://') && s.key.endsWith('_API_KEY'));
});

test('a clip\'s file: the smallest that reaches 1080 on its short side, else the largest there is', () => {
  const f = (w, h) => ({ url: `https://x/${w}.mp4`, width: w, height: h });
  assert.equal(pickFile([f(640, 360), f(3840, 2160), f(1920, 1080)]).width, 1920);
  assert.equal(pickFile([f(640, 360), f(1280, 720)]).width, 1280);
  assert.equal(pickFile([{ url: 'http://x/a.mp4', width: 1920, height: 1080 }]), null);
});

test('answers become rows: Pexels and Pixabay, clips and photos, an item with no https file left out', () => {
  const [v] = rowsOf('pexels', 'video', PEXELS_VIDEO);
  assert.deepEqual([v.ref, v.seconds, v.author, v.file.url, v.file.ext], ['pexels:video:11', 12, 'Ana', 'https://videos.pexels.com/a-1080.mp4', 'mp4']);
  assert.equal(rowsOf('pexels', 'video', PEXELS_VIDEO.videos[0])[0].ref, 'pexels:video:11', 'a single item answers the same way');
  const [p] = rowsOf('pexels', 'photo', PEXELS_PHOTO);
  assert.deepEqual([p.ref, p.avgColor, p.author, p.file.ext, p.tags], ['pexels:photo:21', '#B0461C', 'Bo', 'jpeg', 'a warm desk']);
  const [x] = rowsOf('pixabay', 'video', PIXABAY_VIDEO);
  assert.deepEqual([x.ref, x.width, x.file.url, x.authorUrl], ['pixabay:video:31', 2560, 'https://cdn.pixabay.com/v/31-large.mp4', 'https://pixabay.com/users/Cy-7/']);
  const photos = rowsOf('pixabay', 'photo', PIXABAY_PHOTO);
  assert.deepEqual(photos.map((r) => r.ref), ['pixabay:photo:41']);
  assert.deepEqual(rowsOf('pixabay', 'photo', {}), []);
});

test('ranking: the wanted shape first, then the colour nearest the palette; a row with no colour keeps its place', () => {
  const row = (id, w, h, avgColor = null) => ({ ref: id, width: w, height: h, avgColor });
  assert.deepEqual(rank([row('wide', 1920, 1080), row('tall', 1080, 1920), row('square', 1000, 1000)], { shape: '9x16' }).map((r) => r.ref), ['tall', 'square', 'wide']);
  const byColour = rank([row('blue', 1080, 1920, '#1020F0'), row('none', 1080, 1920), row('rust', 1080, 1920, '#B5451B')], { shape: '9x16', palette: ['#B5451B', '#F4EFE6', 'not-a-colour'] });
  assert.deepEqual(byColour.map((r) => r.ref), ['rust', 'none', 'blue']);
  assert.equal(byColour[0].paletteDistance, 0);
  assert.equal(colourDistance('#000000', ['#FFFFFF']), 1);
  assert.deepEqual(rank([row('a', 1, 1), row('b', 1, 1)]).map((r) => r.ref), ['a', 'b']);
});

test('the record: the page, the service\'s licence and its address, the author, a courtesy line; a library file carries its own licence', () => {
  const rec = recordOf(rowsOf('pexels', 'video', PEXELS_VIDEO)[0], { sha1: 'abc', retrieved: 'the-day' });
  assert.deepEqual([rec.source, rec.licence, rec.licenceUrl, rec.author, rec.credit, rec.stock, rec.stockId, rec.courtesy, rec.sha1, rec.retrieved],
    ['https://www.pexels.com/video/11/', 'Pexels License', 'https://www.pexels.com/license/', 'Ana', null, 'pexels', '11', 'Video by Ana on Pexels', 'abc', 'the-day']);
  assert.equal(recordOf(rowsOf('pixabay', 'photo', PIXABAY_PHOTO)[0], { sha1: 'x', retrieved: 'd' }).licence, 'Pixabay Content License');
  const lib = recordOf({ source: 'library', id: '/lib/clips/rain.mp4', licence: 'purchased, one brand' }, { sha1: 'x', retrieved: 'd' });
  assert.deepEqual([lib.source, lib.licence, lib.file], ['library', 'purchased, one brand', 'rain.mp4']);
});

test('the first bytes say what a file is', () => {
  assert.equal(sniffMedia(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(sniffMedia(Buffer.from('\x89PNG\r\n\x1a\n', 'latin1')), 'png');
  assert.equal(sniffMedia(Buffer.from('RIFF\0\0\0\0WEBP', 'latin1')), 'webp');
  assert.equal(sniffMedia(Buffer.from('\0\0\0\x18ftypmp42', 'latin1')), 'mp4');
  assert.equal(sniffMedia(Buffer.from('\0\0\0\x14ftypqt  ', 'latin1')), 'mov');
  assert.equal(sniffMedia(Buffer.from('<!doctype html>')), null);
});

test('a brand\'s stock.json: off unless enabled is true, both services by default, a library needs its licence', () => {
  assert.deepEqual(readDefaults({}), { enabled: false, sources: ['pexels', 'pixabay'], mood: '', avoid: '', libraries: [] });
  assert.equal(readDefaults({ enabled: true, sources: ['pexels'], mood: 'calm' }).enabled, true);
  assert.throws(() => readDefaults({ sources: ['elsewhere'] }), /other than pexels or pixabay/);
  assert.throws(() => readDefaults({ libraries: [{ dir: '/x' }] }), /needs a "dir" and a "licence"/);
  assert.throws(() => readDefaults([]), /not an object/);
});
