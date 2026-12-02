import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildPrecacheList} from '../tools/precache.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
test('autocrlf checkout preserves the release manifest and app shell bytes', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aidright-checkout-'));
  try {
    const repo=path.join(tmp,'repo'), checkout=path.join(tmp,'checkout');
    fs.mkdirSync(repo); fs.mkdirSync(checkout);
    fs.cpSync(path.join(root,'web/app'),path.join(repo,'web/app'),{recursive:true});
    if (fs.existsSync(path.join(root,'.gitattributes'))) fs.copyFileSync(path.join(root,'.gitattributes'),path.join(repo,'.gitattributes'));
    // Git for Windows cannot open os.devNull ("\\.\nul") as a config file; an empty file isolates the same way on every OS.
    const emptyGlobalConfig=path.join(tmp,'empty.gitconfig'); fs.writeFileSync(emptyGlobalConfig,'');
    const git=(...args)=>execFileSync('git',args,{cwd:repo,stdio:'pipe',env:{...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:emptyGlobalConfig}});
    git('init','-q');
    git('-c','core.autocrlf=true','add','.');
    git('-c','core.autocrlf=true','checkout-index','--all','--prefix='+checkout+'/');
    const source=path.join(root,'web/app'), checked=path.join(checkout,'web/app');
    assert.deepEqual(buildPrecacheList(checked),buildPrecacheList(source));
    assert.deepEqual(fs.readFileSync(path.join(checked,'index.html')),fs.readFileSync(path.join(source,'index.html')));
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
});
