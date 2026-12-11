import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// The "taking a long time to load" hint shows after 30 seconds unless the load bar has finished.
// It is hidden by a sibling rule, so it must follow the bar inside the same parent, and the rule
// must not demand that it sit right after the bar: a live region was once put between them, and
// the hint then covered every walk after half a minute.
test('the slow-load hint hides once the campus has loaded, whatever stands between it and the bar',async()=>{
  const css=await readFile(new URL('../dist/styles.css',import.meta.url),'utf8');
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  assert.match(css,/#loadBar\.done~#loadHint\{display:none\}/);
  const bar=html.indexOf('<div id="loadBar"'),hint=html.indexOf('<p id="loadHint"');
  assert.ok(bar>0&&hint>bar,'the hint follows the bar');
  assert.ok(!/<\/?(?:section|main|div)\b/.test(html.slice(html.indexOf('</div>',bar)+6,hint)),'and shares its parent');
});
