create table admins (user_id uuid primary key references auth.users on delete cascade);
create table produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null, preco numeric(10,2) not null check (preco > 0),
  categoria text not null default 'Outros', imagem text,
  ativo boolean not null default true, criado_em timestamptz default now());
create table pedidos (
  id uuid primary key default gen_random_uuid(),
  cliente text not null, itens jsonb not null, total numeric(10,2) not null,
  criado_em timestamptz default now());

alter table admins enable row level security;
alter table produtos enable row level security;
alter table pedidos enable row level security;

create function eh_admin() returns boolean language sql security definer set search_path = public
as $$ select exists(select 1 from admins where user_id = auth.uid()) $$;

create policy "ver produtos" on produtos for select using (ativo or eh_admin());
create policy "admin produtos" on produtos for all using (eh_admin()) with check (eh_admin());
create policy "admin pedidos" on pedidos for select using (eh_admin());
grant select on produtos to anon, authenticated;
grant insert, update on produtos to authenticated;
grant select on pedidos to authenticated;

-- O total é calculado no banco: o cliente não consegue alterar preços
create function criar_pedido(p_cliente text, p_itens jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_itens jsonb; v_total numeric; v_id uuid;
begin
  if length(trim(p_cliente)) not between 1 and 80 or jsonb_array_length(p_itens) not between 1 and 50 then
    raise exception 'pedido inválido'; end if;
  select jsonb_agg(jsonb_build_object('nome', p.nome, 'qtd', i.qtd, 'preco', p.preco)), sum(p.preco * i.qtd)
    into v_itens, v_total
    from jsonb_to_recordset(p_itens) as i(id uuid, qtd int)
    join produtos p on p.id = i.id and p.ativo
    where i.qtd between 1 and 99;
  if coalesce(jsonb_array_length(v_itens), 0) <> jsonb_array_length(p_itens) then
    raise exception 'produto indisponível'; end if;
  insert into pedidos (cliente, itens, total) values (trim(p_cliente), v_itens, v_total) returning id into v_id;
  return v_id;
end $$;
grant execute on function criar_pedido(text, jsonb) to anon, authenticated;

insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true);
create policy "admin envia fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.eh_admin());
