import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'early-'));
Object.assign(process.env,{DOTENV_CONFIG_PATH:path.join(temp,".env"),DATA_DIR:temp,CHART_CANDLE_COUNT:'20',MIN_CLOSE_RISE_PERCENT:'3',RECOVERY_EARLY_ENABLED:'true',BASIS_TRIGGER_CONSECUTIVE:'true', TELEGRAM_BOT_TOKEN:'test',TELEGRAM_CHAT_ID:'test',TIMEFRAME:'15m',BASIS_RECOVERY_ENABLED:'true',BASIS_RECOVERY_PERCENT:'2',BASIS_TRIGGER_PERCENT:'2.1',BASIS_TRIGGER_MIN_CANDLES:'2',BASIS_DIRECTION:'both'});
test.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
const {preview,finishEarly}=await import('../src/early.js');
const {getCaption}=await import('../src/telegram.js');
const {processRecovery}=await import('../src/strategies/basisRecovery.js');
const {getState}=await import('../src/states/recoveryState.js');
const {storeFundingBatch}=await import('../src/funding.js');
const delta=900000;
const series=[-.31,-.23,-.33,-1.28,-1.01,-.64,-.68,-.67,-.82,-.44,-.61,-.44,-.73,-.68,-.63,-7.21,-3.73,-7.41,-3.96,-1.60];
const prices=[.726,.729,.732,.762,.764,.747,.747,.731,.726,.723,.718,.723,.727,.727,.726,.827,.799,.905,.821,.794];
const rates=[-.1748,-.1672,-.1594,-.1555,-.1777,-.2072,-.2233,-.2285,-.2341,-.2354,-.229,-.2258,-.2219,-.2274,-.2295,-.3106,-.5881,-.8466,-1.1137,-1.2119];
test('Telegram caption',()=>{
 const base='💰 EULUSDT.P || FUTURES VS INDEX 15M';
 assert.equal(getCaption('EULUSDT','EARLY'),base+' ( BÁO SỚM )');
 assert.equal(getCaption('EULUSDT','RECOVERY'),base);
});
for(const close of [-.5,-2.5,2]) test('Early then close '+close,async()=>{
 const symbol=close===-.5?'EULUSDT':'TEST'+close;
 const item={symbol};
 const candles=series.map((basisRate,i)=>{
  const openTime=Date.UTC(2026,0,1,6,15)+i*delta;
  storeFundingBatch(openTime,new Map([[symbol,{rate:rates[i],sampledAt:openTime}]]));
  return {openTime,closeTime:openTime+delta-1,indexPrice:prices[i],futuresPrice:prices[i]*(1+basisRate/100),basisRate};
 });
 const last=candles.at(-1);
 await processRecovery(item,candles.slice(0,-1),last.openTime-1);
 const s=getState(symbol);
 assert.ok(s.armed);
 let sends=0;
 const run=()=>preview(item,last.openTime,Infinity,()=>true,async()=>candles,async(sym,img,type)=>{
  assert.equal(type,'EARLY'); sends++;
  if(process.env.DEMO_PNG && sym==='EULUSDT') fs.writeFileSync(process.env.DEMO_PNG,img);
  return {message_id:42};
 });
 last.basisRate=-2; await run(); assert.equal(sends,0);
 last.basisRate=-1.6; await run(); await run(); assert.equal(sends,1);
 assert.ok(s.armed); assert.equal(s.lastProcessedOpenTime,last.openTime-delta);
 last.basisRate=close;
 await processRecovery(item,candles,last.closeTime);
 let outcome;
 await finishEarly(item,candles,last.closeTime,async()=>{outcome='confirmed'},async(sym,id)=>{assert.equal(id,42);outcome='cancelled'});
 assert.equal(outcome,Math.abs(close)<2?'confirmed':'cancelled');
});
