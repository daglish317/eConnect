-- Active le dispatcher asynchrone FCM. Le job d’envoi lit ses clés depuis Supabase Vault.
create extension if not exists pg_net with schema extensions;

create or replace function public.declencher_envoi_push()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
  v_key text;
  v_api_key text;
begin
  begin
    select decrypted_secret into v_url
      from vault.decrypted_secrets where name = 'sji_edge_url' limit 1;
    select decrypted_secret into v_key
      from vault.decrypted_secrets where name = 'sji_edge_key' limit 1;
    select decrypted_secret into v_api_key
      from vault.decrypted_secrets where name = 'sji_edge_apikey' limit 1;

    if v_url is not null and v_key is not null and v_api_key is not null then
      perform net.http_post(
        url := v_url,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'apikey', v_api_key,
          'Authorization', 'Bearer ' || v_key
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 10000
      );
    end if;
  exception when others then
    null; -- L’envoi sera repris par le prochain déclenchement.
  end;
  return null;
end;
$$;

revoke all on function public.declencher_envoi_push() from public, anon, authenticated;
