-- Seed all 12 Kode Kilat Digital team members into Supabase Auth
-- Default password for each user = their own email address
-- Run this once in Supabase Dashboard -> SQL Editor

create extension if not exists pgcrypto with schema extensions;

do $$
declare
  member record;
  new_user_id uuid;
begin
  for member in
    select * from (values
      ('andri@kodekilat.digital',  'Andri',  'Project Manager'),
      ('rafi@kodekilat.digital',   'Rafi',   'Project Manager'),
      ('doni@kodekilat.digital',   'Doni',   'Backend / Ops'),
      ('rifky@kodekilat.digital',  'Rifky',  'Backend / Black Ops'),
      ('hilmi@kodekilat.digital',  'Hilmi',  'Backend Developer'),
      ('aep@kodekilat.digital',    'Aep',    'Frontend Developer'),
      ('yusuf@kodekilat.digital',  'Yusuf',  'Frontend Developer'),
      ('yanto@kodekilat.digital',  'Yanto',  'QA Tester'),
      ('jullia@kodekilat.digital', 'Jullia', 'UI / UX Designer'),
      ('bayu@kodekilat.digital',   'Bayu',   'Lead'),
      ('vises@kodekilat.digital',  'Vises',  'Head'),
      ('adek@kodekilat.digital',   'Adek',   'Mobile Developer')
    ) as t(email, full_name, role_name)
  loop
    -- Skip if user already exists in auth.users
    if not exists (select 1 from auth.users where lower(email) = lower(member.email)) then
      new_user_id := gen_random_uuid();

      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        new_user_id,
        'authenticated',
        'authenticated',
        member.email,
        extensions.crypt(member.email, extensions.gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('full_name', member.full_name),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        gen_random_uuid(),
        new_user_id,
        jsonb_build_object('sub', new_user_id::text, 'email', member.email),
        'email',
        new_user_id::text,
        now(),
        now(),
        now()
      );
    end if;

    -- Sync role in public.profiles
    update public.profiles
    set role = member.role_name,
        full_name = member.full_name,
        updated_at = now()
    where lower(email) = lower(member.email);
  end loop;
end $$;
