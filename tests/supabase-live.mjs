// Run with node --env-file=.env tests/supabase-live.mjs and supply two dedicated
// QA accounts via DL_QA_EMAIL_A/B and DL_QA_PASSWORD_A/B. Never use real users.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const env = process.env;
const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;
assert.ok(key && new URL(url).protocol === 'https:');
const clients = [];
const record = 'qa:' + randomUUID();
let owner;
try {
  for (const suffix of ['A', 'B']) {
    const email = env['DL_QA_EMAIL_' + suffix];
    const password = env['DL_QA_PASSWORD_' + suffix];
    assert.ok(email && password, 'Missing dedicated test account ' + suffix);
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    assert.equal(error, null);
    clients.push({client, id: data.user.id});
  }
  const [a,b] = clients;
  assert.notEqual(a.id,b.id);
  owner = a.id;
  const row = { user_id: owner, record_key: record, payload: { status: 'test' } };
  const table = client => client.from('journal_records');
  const target = query => query.eq('user_id',owner).eq('record_key',record);
  const write = await table(a.client).insert(row);
  assert.equal(write.error,null);
  assert.deepEqual((await target(table(b.client).select())).data,[]);
  assert.deepEqual((await target(table(b.client).update({payload:{}})).select()).data,[]);
  assert.deepEqual((await target(table(b.client).delete()).select()).data,[]);
  const denied = await table(b.client).insert({...row,record_key:record + '-other'});
  assert.equal(denied.error?.code,'42501');
  const read = await target(table(a.client).select('payload')).single();
  assert.deepEqual(read.data?.payload,row.payload);
  console.log('PASS: authenticated owner access and cross-account isolation');
  const {data,error} = await a.client.functions.invoke('gemini-nutrition',{
    body: { action:'parse_meal',prompt:'Estimate 100 g cooked brown rice' }
  });
  assert.ok(!error && Number.isFinite(data?.estimate?.calories), 'Gemini estimate unavailable. HTTP ' + error?.context?.status);
  console.log('PASS: server-side Gemini estimate');
} finally {
  try {
    if (owner) {
      const cleanup = await clients[0].client.from('journal_records').delete()
        .eq('user_id',owner).in('record_key',[record, record + '-other']);
      assert.equal(cleanup.error,null);
    }
  } finally {
    await Promise.all(clients.map(({client}) => client.auth.signOut({scope:'local'})));
  }
}
