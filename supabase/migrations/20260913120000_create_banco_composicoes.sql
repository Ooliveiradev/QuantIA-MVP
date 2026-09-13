-- Migration: Criação das tabelas do Banco de Composições Versionado (Issue #85)
-- Modelagem para SINAPI, TCPO e Parâmetros Próprios com versionamento temporal e RLS.

create table if not exists public.composicoes (
    id uuid primary key default gen_random_uuid(),
    codigo text not null,
    fonte text not null check (fonte in ('sinapi', 'tcpo', 'proprio')),
    versao text not null,
    data_vigencia date not null,
    descricao text not null,
    unidade text not null,
    estado text not null default 'GERAL',
    created_at timestamptz not null default now()
);

create table if not exists public.insumos_composicao (
    id uuid primary key default gen_random_uuid(),
    composicao_id uuid not null references public.composicoes(id) on delete cascade,
    codigo text not null,
    descricao text not null,
    unidade text not null,
    coeficiente numeric not null,
    perda_padrao numeric not null default 0,
    created_at timestamptz not null default now()
);

create table if not exists public.parametros_proprios_usuario (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null,
    codigo_composicao text not null,
    coeficiente_consumo numeric,
    margem_perda numeric,
    observacoes text,
    created_at timestamptz not null default now()
);

-- Índices de consulta otimizada por código e temporalidade
create index if not exists idx_composicoes_codigo_vigencia on public.composicoes(codigo, data_vigencia desc);
create index if not exists idx_composicoes_fonte_versao on public.composicoes(fonte, versao);
create index if not exists idx_insumos_composicao_id on public.insumos_composicao(composicao_id);
create index if not exists idx_parametros_proprios_user on public.parametros_proprios_usuario(user_id, codigo_composicao);

-- Habilitar Row Level Security (RLS)
alter table public.composicoes enable row level security;
alter table public.insumos_composicao enable row level security;
alter table public.parametros_proprios_usuario enable row level security;

-- Policies para Composições públicas (SINAPI / TCPO geral): leitura liberada
create policy "Composicoes publicas sao legiveis por todos"
    on public.composicoes for select
    using (fonte in ('sinapi', 'tcpo'));

create policy "Insumos publicos sao legiveis por todos"
    on public.insumos_composicao for select
    using (
        exists (
            select 1 from public.composicoes c
            where c.id = insumos_composicao.composicao_id
            and c.fonte in ('sinapi', 'tcpo')
        )
    );

-- Policies para Parâmetros Próprios do Usuário: isolamento estrito por auth.uid()
create policy "Usuarios gerenciam apenas seus proprios parametros"
    on public.parametros_proprios_usuario for all
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);
