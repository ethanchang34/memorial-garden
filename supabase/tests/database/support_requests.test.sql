begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(13);

insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', '{"full_name": "Asking Person"}'),
  ('00000000-0000-0000-0000-0000000000c2', '{}'),
  ('00000000-0000-0000-0000-0000000000c3', '{"full_name": "Admin Person"}');
update public.profiles set is_admin = true where id = '00000000-0000-0000-0000-0000000000c3';

select ok(
  has_function_privilege('authenticated', 'public.submit_support_request(text, text, text, text, text)', 'execute'),
  'signed-in people and visitors can send a support request'
);
select ok(
  not has_function_privilege('anon', 'public.submit_support_request(text, text, text, text, text)', 'execute'),
  'callers without a session cannot'
);
select ok(
  not has_table_privilege('authenticated', 'public.support_requests', 'insert'),
  'nobody writes the table directly'
);

set local role anon;
select throws_ok(
  $$ select public.submit_support_request('a@example.com', 'help', 'Hi', 'Hello') $$,
  '42501', null, 'a caller without a session is refused'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c2", "role": "authenticated", "is_anonymous": true}';
select lives_ok(
  $$ select public.submit_support_request(' Visitor@Example.com ', 'ownership', 'My grandmother', 'This is my family member.', 'https://example.com/m/rosa') $$,
  'an anonymous visitor can send a request'
);
select throws_ok(
  $$ select public.submit_support_request('not-an-email', 'help', 'Hi', 'Hello') $$,
  '22023', 'Invalid message', 'a bad email is refused'
);
select throws_ok(
  $$ select public.submit_support_request('a@example.com', 'sales', 'Hi', 'Hello') $$,
  '22023', 'Invalid message', 'an unknown category is refused'
);
select throws_ok(
  $$ select public.submit_support_request('a@example.com', 'help', '', 'Hello') $$,
  '22023', 'Invalid message', 'an empty subject is refused'
);
select is(
  (select count(*)::int from public.support_requests),
  0,
  'visitors cannot read support requests'
);
reset role;

select is(
  (select email from public.support_requests where requester_id = '00000000-0000-0000-0000-0000000000c2'),
  'visitor@example.com',
  'the email is trimmed and lowercased'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated", "is_anonymous": false}';
select public.submit_support_request('a@example.com', 'help', 'One', 'Hello');
select public.submit_support_request('a@example.com', 'help', 'Two', 'Hello');
select public.submit_support_request('a@example.com', 'help', 'Three', 'Hello');
select throws_ok(
  $$ select public.submit_support_request('a@example.com', 'help', 'Four', 'Hello') $$,
  'P0001', 'Too many messages', 'a fourth message within an hour is refused'
);
reset role;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c3';
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c3", "role": "authenticated", "is_anonymous": false}';
select is(
  (select count(*)::int from public.support_requests),
  4,
  'admins read every request'
);
reset role;

delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select is(
  (select count(*)::int from public.support_requests where requester_id is null),
  3,
  'requests stay for a reply after the account is deleted'
);

select * from finish();
rollback;
