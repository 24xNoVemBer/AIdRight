// PM handoff evidence only: current LAN/manifest/launch asset, no device claims.
import { readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { createHash } from 'node:crypto';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const ipv4 = Object.entries(networkInterfaces()).flatMap(([name, entries]) => entries
  .filter(entry => entry.family === 'IPv4' && !entry.internal).map(entry => ({ name, address: entry.address })));
const host = process.argv[2];
if (!ipv4.some(entry => entry.address === host)) throw new Error('Address is not assigned to this host');
const out = { checkedAt: new Date().toISOString(), host, ipv4: ipv4.filter(entry => entry.address === host), port: 8081,
  scope: 'Host-side LAN interface verification; physical iPhone routing/installation NOT TESTED',
  expoUrl: `exp://${host}:8081`, commands: [], physicalDevice: 'NOT TESTED' };
async function request(url, headers = {}, timeout = 20000) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) });
  const bytes = Buffer.from(await response.arrayBuffer());
  const record = { url, status: response.status, contentType: response.headers.get('content-type'), bytes: bytes.length, sha256: sha(bytes) };
  out.commands.push(record);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return { record, bytes };
}
try {
  const localStatus = await request('http://127.0.0.1:8081/status');
  const lanStatus = await request(`http://${host}:8081/status`);
  if (!localStatus.bytes.toString().includes('packager-status:running') || !lanStatus.bytes.toString().includes('packager-status:running')) throw new Error('Metro status is not running');
  const manifestResponse = await request(`http://${host}:8081/`, { 'expo-platform': 'ios', 'expo-protocol-version': '1', accept: 'application/expo+json' });
  const manifest = JSON.parse(manifestResponse.bytes.toString('utf8'));
  out.manifest = { sdkVersion: manifest.extra?.expoClient?.sdkVersion ?? manifest.sdkVersion,
    runtimeVersion: manifest.runtimeVersion, name: manifest.extra?.expoClient?.name ?? manifest.name,
    slug: manifest.extra?.expoClient?.slug ?? manifest.slug,
    hostUri: manifest.extra?.expoClient?.hostUri, launchAsset: manifest.launchAsset?.url };
  if (out.manifest.sdkVersion !== '58.0.0' || out.manifest.name !== 'First AIde') throw new Error('Unexpected app/SDK manifest');
  const launchUrl = new URL(out.manifest.launchAsset);
  if (![host, '127.0.0.1', 'localhost'].includes(launchUrl.hostname) || launchUrl.port !== '8081' || launchUrl.protocol !== 'http:') throw new Error('Launch URL leaves the expected Metro host');
  const launch = await request(launchUrl.href, {}, 55000);
  if (launch.bytes.length < 100000) throw new Error('Launch bundle unexpectedly small');
  out.launchAsset = launch.record;
  out.installedVersions = Object.fromEntries(['expo', 'react', 'react-native'].map(name => [name, JSON.parse(readFileSync(`mobile/node_modules/${name}/package.json`, 'utf8')).version]));
  out.appSourceSHA256 = sha(readFileSync('mobile/App.tsx'));
  out.verdict = 'PASS host-side Metro/SDK58 iOS manifest and launch asset; device NOT TESTED';
} catch (error) { out.verdict = 'FAIL'; out.error = error.message; process.exitCode = 1; }
writeFileSync('docs/mobile/evidence/visual-recovery/vr08-runtime.json', JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
