import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Node resolves ESM URLs through symlinks while argv[1] may preserve the
// supplied spelling (e.g. macOS /var vs /private/var or Windows junctions).
// Compare native canonical paths, not the raw strings. A file identity
// fallback handles different case/long-name spellings without folding case.
export function isMain(moduleUrl,argv1=process.argv[1]){
 if(!argv1)return false;
 try{
  const supplied=fs.realpathSync.native(path.resolve(argv1));
  const module=fs.realpathSync.native(fileURLToPath(moduleUrl));
  if(supplied===module)return true;
  const a=fs.statSync(supplied,{bigint:true}),b=fs.statSync(module,{bigint:true});
  return a.isFile()&&b.isFile()&&a.ino!==0n&&a.dev===b.dev&&a.ino===b.ino;
 }catch{return false;}
}
