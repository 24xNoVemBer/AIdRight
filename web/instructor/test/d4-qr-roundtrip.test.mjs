import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { installDomShim } from '../../app/test/dom-shim.js';
import { createInstructorApi } from '../js/api.js';
import { d4BuoiHocScreen } from '../js/screens/d4-buoi-hoc.js';
import { setStationRemote, verifyStationQr } from '../../app/js/screens/goi6/station-api.js';

// Decode rasterized *rendered SVG* with the independent system ZBar library.
// Only synthetic tokens are used; decoded values are never printed.
const decoder = String.raw`
import ctypes, ctypes.util, sys
lib = ctypes.util.find_library('zbar')
if not lib: sys.exit(77)
z = ctypes.CDLL(lib)
def bind(name, restype, *args):
 f = getattr(z, name); f.restype = restype; f.argtypes = args; return f
ptr=ctypes.c_void_p; uint=ctypes.c_uint
scanner=bind('zbar_image_scanner_create',ptr)()
bind('zbar_image_scanner_set_config',ctypes.c_int,ptr,ctypes.c_int,ctypes.c_int,ctypes.c_int)(scanner,0,0,1)
image=bind('zbar_image_create',ptr)()
bind('zbar_image_set_format',None,ptr,ctypes.c_ulong)(image,0x30303859)
side=int(sys.argv[1]); data=sys.stdin.buffer.read(); buf=ctypes.create_string_buffer(data)
bind('zbar_image_set_size',None,ptr,uint,uint)(image,side,side)
bind('zbar_image_set_data',None,ptr,ptr,ctypes.c_ulong,ptr)(image,buf,len(data),None)
n=bind('zbar_scan_image',ctypes.c_int,ptr,ptr)(scanner,image)
sym=bind('zbar_image_first_symbol',ptr,ptr)(image)
if n < 1 or not sym: sys.exit(2)
value=bind('zbar_symbol_get_data',ctypes.c_char_p,ptr)(sym)
sys.stdout.buffer.write(value)
`;
function decode(svg) {
  const side = Number(svg.getAttribute('viewBox').split(' ')[2]);
  const scale = 8, size = side * scale;
  const pixels = Buffer.alloc(size * size, 255);
  for (const rect of svg.querySelectorAll('rect')) {
    const x = Number(rect.getAttribute('x')), y = Number(rect.getAttribute('y'));
    for (let dy = 0; dy < scale; dy++) pixels.fill(0, (y*scale+dy)*size+x*scale, (y*scale+dy)*size+(x+1)*scale);
  }
  const p = spawnSync('python3', ['-c', decoder, String(size)], {input: pixels});
  assert.equal(p.status, 0, 'ZBar must decode the rendered QR (system libzbar required)');
  return p.stdout.toString('utf8');
}

const zbarAvailable = spawnSync('python3', ['-c', "import ctypes.util, sys; sys.exit(0 if ctypes.util.find_library('zbar') else 1)"]).status === 0;
test('D4 QR decoded independently reaches live C1 unchanged; refresh replaces token', { skip: zbarAvailable ? false : 'Requires Python 3 and libzbar for independent decoding' }, async () => {
  installDomShim();
  const oldLocation = globalThis.location;
  globalThis.location = {search:'?api=live', hash:''};
  const first = 'AbCdEf0123456789_-abcdefghijklmnopqrstuvwxy';
  const second = 'ZyXwVu9876543210_-ABCDEFGHIJKLMNOPQRSTUVWXY';
  const base = createInstructorApi();
  const live = await base.getLiveSession('ctd-07');
  const api = { ...base, getLiveSession: async () => ({...live, qrSeed:first}),
    refreshSessionQr: async () => ({qrSeed:second, qrSeq:2}) };
  let received;
  setStationRemote({ open: async ({qrToken}) => { received=qrToken; return {ok:false, reason:'expired'}; } });
  try {
    const screen = await d4BuoiHocScreen.render({api, params:{classId:'ctd-07'}, pollIntervalMs:0});
    const svg = screen.querySelector('.qr-box__svg');
    const decoded = decode(svg);
    assert.ok(decoded === first, 'decoded token must equal original byte-for-byte');
    await verifyStationQr(decoded);
    assert.ok(received === first, 'C1 must receive exact decoded token');
    const button = [...screen.querySelectorAll('button')].find(x => x.textContent.includes('Tạo mã mới'));
    assert.ok(button);
    button.click();
    await new Promise(resolve => setImmediate(resolve));
    const refreshed = decode(screen.querySelector('.qr-box__svg'));
    assert.ok(refreshed === second && refreshed !== decoded, 'refresh must encode the replacement token');
    screen.destroy();
  } finally {
    setStationRemote(null);
    globalThis.location = oldLocation;
  }
});
