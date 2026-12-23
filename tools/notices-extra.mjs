// WenPad's own entries for THIRD_PARTY_NOTICES.txt, added by tools/notices.mjs.
import { readFileSync } from 'node:fs';

export async function native({ download, found, github }) {
  const version = found(readFileSync('src-tauri/Cargo.lock', 'utf8'), /^name = "openssl-src"\nversion = "[\d.]+\+([\d.]+)"/m, 'the OpenSSL version');
  return [
    ['OpenSSL — Apache License 2.0\nmacOS only', await download(github(`openssl/openssl/openssl-${version}/LICENSE.txt`))],
  ];
}
