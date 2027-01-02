import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

// Git for Windows may return the same directory with different case or a
// long-name spelling. Native realpath + filesystem identity preserves the
// actual root boundary without treating two case-sensitive paths as equal.
export function repositoryRoot(directory){
 const root=fs.realpathSync.native(path.resolve(directory));
 const top=fs.realpathSync.native(execFileSync('git',['-C',root,'rev-parse','--show-toplevel'],{
  encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:10_000,maxBuffer:1024*1024
 }).trim());
 const a=fs.statSync(root,{bigint:true}),b=fs.statSync(top,{bigint:true});
 const same=a.ino!==0n&&a.dev===b.dev&&a.ino===b.ino;
 if(!a.isDirectory()||!b.isDirectory()||!(root===top||same))throw Error('target must be repository root');
 return top;
}
