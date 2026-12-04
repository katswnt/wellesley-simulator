import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// On 4 December a slow apt mirror made the Playwright install take 18 minutes, the 20-minute job
// was cancelled during the boot check, and the boot check was blamed for a hang it never had.
const workflow=await readFile(new URL('../.github/workflows/check.yml',import.meta.url),'utf8');
const minutes=text=>Number(/timeout-minutes:\s*(\d+)/.exec(text)?.[1]);

test('the browser install and the boot check each have a time limit well inside the job\'s',()=>{
  const job=minutes(workflow.slice(0,workflow.indexOf('steps:')));
  const steps=workflow.split(/\n\s+- (?=name:|uses:|run:)/).slice(1);
  const limited=['Install Playwright','Boot the built site'].map(name=>{
    const step=steps.find(s=>s.includes(name));
    assert.ok(step,name+' step is missing');
    assert.ok(minutes(step)>0,name+' step has no timeout-minutes');
    return minutes(step);
  });
  assert.ok(job>0,'the job has no timeout-minutes');
  assert.ok(limited.reduce((a,b)=>a+b)<job,'the step limits ('+limited+') leave the job no room before its '+job+' minutes');
});

test('the boot check gives up on a page that stops drawing instead of waiting forever',async()=>{
  const source=await readFile(new URL('../tools/boot-check.mjs',import.meta.url),'utf8');
  const frames=/const frames=[\s\S]*?;\n/.exec(source)?.[0]??'';
  assert.match(frames,/deadline\(/,'frames() waits on requestAnimationFrame with no deadline');
  assert.match(source,/setTimeout\(\(\)=>\{overdue=true;context\.close/,'a device has no overall time limit');
});
