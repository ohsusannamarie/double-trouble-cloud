import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {equal,validVolume,validSelection,grouped,chooseChanges,authentic,relevantEvent,escapeHtml,validOrigin} from '../lib/logic.js';
const selection={household:'example-household',source:'source-player',target:'target-player',enabled:true,offset:0,cap:50};
const v=(volume,muted=false,fixed=false)=>({volume,muted,fixed});
test('equal volumes and mute do not produce commands',()=>assert.equal(chooseChanges(v(10),v(10),selection),null));
test('source volume moves target and leaves existing mute intact if equal',()=>assert.deepEqual(chooseChanges(v(15),v(10),selection),{volume:15}));
test('positive and negative offset are preserved',()=>{
  assert.deepEqual(chooseChanges(v(20),v(10),{...selection,offset:5}),{volume:25});
  assert.deepEqual(chooseChanges(v(20),v(10),{...selection,offset:-5}),{volume:15});
});
test('target ceiling and floor bound volume',()=>{
  assert.deepEqual(chooseChanges(v(90),v(10),selection),{volume:50});
  assert.deepEqual(chooseChanges(v(5),v(10),{...selection,offset:-10}),{volume:0});
});
test('zero source silences target regardless of positive offset',()=>assert.deepEqual(chooseChanges(v(0),v(10),{...selection,offset:25}),{volume:0}));
test('mute and unmute preserve existing numeric volume',()=>{
  assert.deepEqual(chooseChanges(v(15,true),v(15,false),selection),{muted:true});
  assert.deepEqual(chooseChanges(v(15,false),v(15,true),selection),{muted:false});
});
test('disabled, fixed, malformed or out of range state cannot produce commands',()=>{
  for(const [a,b,c] of [[v(20),v(10),{...selection,enabled:false}],[v(20),v(10,false,true),selection],[v(200),v(10),selection],[v(20),v(10),{...selection,cap:200}],[v(20),v(10),{...selection,offset:NaN}],[v(20),v(10),{...selection,offset:101}]]){
    assert.equal(chooseChanges(a,b,c),null);
  }
  assert.equal(validVolume({volume:23,muted:'false'}),false);
});
test('distinct source and target must belong to same group',()=>{
  assert.equal(grouped({groups:[{playerIds:['source-player','target-player']}]},selection),true);
  assert.equal(grouped({groups:[{playerIds:['source-player']},{playerIds:['target-player']}]},selection),false);
  assert.equal(validSelection({...selection,target:selection.source}),false);
});
const event={'x-sonos-event-seq-id':'42','x-sonos-namespace':'playerVolume','x-sonos-type':'playerVolume','x-sonos-target-type':'playerId','x-sonos-target-value':'source-player','x-sonos-household-id':'example-household'};
test('signature verification accepts correct signature; rejects altered target and missing header',()=>{
  const key='example-key',secret='example-secret';
  const sig=crypto.createHash('sha256').update('42playerVolumeplayerVolumeplayerIdsource-player'+key+secret).digest('base64url');
  const signed={...event,'x-sonos-event-signature':sig};
  assert.equal(authentic(signed,key,secret),true);
  assert.equal(authentic({...signed,'x-sonos-target-value':'another-player'},key,secret),false);
  assert.equal(authentic({...signed,'x-sonos-event-seq-id':''},key,secret),false);
  assert.equal(authentic(signed,key,'wrong-secret'),false);
  assert.equal(equal('',''),false);
});
test('target events, unrelated household and disabled config cannot trigger sync',()=>{
  assert.equal(relevantEvent(event,selection),true);
  assert.equal(relevantEvent({...event,'x-sonos-target-value':'target-player'},selection),false);
  assert.equal(relevantEvent({...event,'x-sonos-household-id':'different-household'},selection),false);
  assert.equal(relevantEvent(event,{...selection,enabled:false}),false);
});
test('HTML escapes speaker names and other untrusted text',()=>assert.equal(escapeHtml('<script>&"\''),'&lt;script&gt;&amp;&quot;&#39;'));
test('same-origin form submission permits explicit same-origin only',()=>{
  const base='https://example.test';
  assert.equal(validOrigin({origin:base},base),true);
  assert.equal(validOrigin({origin:'https://bad.test','sec-fetch-site':'same-origin'},base),false);
  assert.equal(validOrigin({origin:'null','sec-fetch-site':'same-origin'},base),true);
  assert.equal(validOrigin({origin:'null','sec-fetch-site':'cross-site'},base),false);
  assert.equal(validOrigin({},base),false);
});
