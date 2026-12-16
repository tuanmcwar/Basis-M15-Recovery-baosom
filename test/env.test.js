import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtempSync,rmSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const script = `
import {config as c} from "./src/config.js";
import {checkCloseRise, hasFreshWatch,isRecovered} from "./src/recoveryRules.js";
const rows=Array.from({length:30},(_,i)=>({openTime:(i+1)*c.INTERVAL_MS,closeTime:(i+2)*c.INTERVAL_MS-1,
  futuresPrice:i===0?100:i===29?103:102,basisRate:i===29?-1:-4}));
const state={direction:"negative"};
const watch=()=>hasFreshWatch(rows,rows.at(-1).openTime,state);
const valid=watch();
rows.at(-3).basisRate=-2.5;
const gap=watch();
rows.at(-2).basisRate=-1;
const repeat=watch();
console.log(JSON.stringify({price:checkCloseRise(rows),history:c.FUNDING_HISTORY_LIMIT,valid,gap,repeat,
    pos:isRecovered(1),neg:isRecovered(-1),step:c.INTERVAL_MS}));`;
function run(env,fail) {
 const dir=mkdtempSync(join(tmpdir(),'basis-env-'));
 try {
   const file=join(dir,'.env');
   writeFileSync(file,Object.entries({CHART_CANDLE_COUNT:20,TIMEFRAME:'15m',BASIS_DIRECTION:'both',RECOVERY_EARLY_ENABLED:true,TELEGRAM_BOT_TOKEN:'fake',TELEGRAM_CHAT_ID:'fake',BASIS_TRIGGER_PERCENT:3,BASIS_RECOVERY_PERCENT:2,...env}).map(([k,v])=>k+'='+v).join('\n'));
   const child=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',env:{...process.env,DOTENV_CONFIG_PATH:file,DOTENV_CONFIG_OVERRIDE:'true'}});
   if(fail){assert.notEqual(child.status,0);assert.match(child.stderr,fail);return;}
   assert.equal(child.status,0,child.stderr);
   return JSON.parse(child.stdout.trim().split('\n').at(-1));
 } finally {rmSync(dir,{recursive:true,force:true});}
}
for (const n of [20,30]) test('Close and funding window '+n,()=>{
 const r=run({CHART_CANDLE_COUNT:n,MIN_CLOSE_RISE_PERCENT:3});
 assert.equal(r.price.low,n===30?100:102);assert.equal(r.price.ok,n===30);
 assert.equal(r.history,n);if(n===20) assert.match(r.price.reason,/20 nến/);
});
for(const d of ['both','positive','negative']) test('Recovery '+d,()=>{
 const r=run({BASIS_DIRECTION:d,TIMEFRAME:'5m',BASIS_TRIGGER_CONSECUTIVE:true});
 assert.equal(r.pos,d!=='negative');assert.equal(r.neg,d!=='positive');
 assert.equal(r.valid,d!=='positive');assert.equal(r.gap,false);assert.equal(r.repeat,false);assert.equal(r.step,300000);
});
test('Non-consecutive and custom funding history',()=>{
 const r=run({BASIS_TRIGGER_CONSECUTIVE:false,FUNDING_HISTORY_LIMIT:55,MIN_CLOSE_RISE_PERCENT:0});
 assert.equal(r.gap,true);assert.equal(r.repeat,false);assert.equal(r.history,55);assert.equal(r.price.ok,true);
});
test('Custom 30 candle cancellation message',()=>{
 const r=run({CHART_CANDLE_COUNT:30,MIN_CLOSE_RISE_PERCENT:3.5});assert.match(r.price.reason,/3.5%.*30 nến/);
});
for (const [k,v] of [['RECOVERY_EARLY_ENABLED','tru'],['RECOVERY_EARLY_SECONDS',901],['MIN_CLOSE_RISE_PERCENT',-1],['API_RETRIES',1.5],['TIMEZONE','wrong'],['BASIS_TRIGGER_MIN_CANDLES',20]]) test('Invalid '+k,()=>run({[k]:v},new RegExp(k)));
