import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

// Builds single-file offline.html (~2.9 MB) by embedding only the lightweight b6c96 (1.96 MB) weights
// instead of stuffing 45 MB b20c256x2 as Base64. Users can still load b20c256x2 offline from IndexedDB
// or via the local .fp16.bin file picker inside Help.
export function offlineHTML() {
  const source = read('index.html');
  const weightsB64 = readFileSync('vendor/katago/kata1-b6c96.fp16.bin').toString('base64');
  const embedScript = `<script>\nwindow.__KATAGO_B6C96_B64 = '${weightsB64}';\n</script>`;

  const scripts = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file))
    .map(file => {
      let code = read(file);
      if (file === 'ai.js') {
        // Strip browser fetch() shard download & IndexedDB from offline.html so archived copies stay 100% isolated
        code = code
          .replace(
            /function openWeightsDb\(\)[\s\S]*?async function clearWeightCache\(\)[\s\S]*?return false; \}\n  \}/,
            `async function idbGet() { return null; }\n  async function idbSet() { return false; }\n  async function clearWeightCache() { return false; }`
          )
          .replace(
            /\/\/ 3\. Browser static sharded download[\s\S]*?return true;\n    \}\)\(\);/,
            'throw new Error("Offline build uses embedded b6c96 or local .fp16.bin");\n    })();'
          );
      }
      if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
      return '<script>\n' + code + '</script>';
    });
  const notice = (read('LICENSE').trimEnd() + '\n\n' + read('vendor/katago/NOTICE.txt').trimEnd())
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return source
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>\n' + read('style.css') + '</style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      '<details dir="ltr" lang="en"><summary>' + label + '</summary><pre>' + notice + '</pre></details>')
    .replace('</body>', () => embedScript + '\n' + scripts.join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildOffline();
