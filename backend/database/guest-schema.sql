CREATE TABLE IF NOT EXISTS public.guest_workspaces (
    id UUID PRIMARY KEY,
    token_hash BYTEA NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
    created_at TIMESTAMPTZ(0) NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ(0) NOT NULL CHECK (expires_at > created_at)
);

CREATE TABLE IF NOT EXISTS public.workspace_notes (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES public.guest_workspaces(id) ON DELETE RESTRICT,
    title VARCHAR(120) NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
    content TEXT NOT NULL
        CHECK (char_length(btrim(content)) >= 1)
        CHECK (char_length(content) <= 10000),
    created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workspace_notes_workspace_updated_id_idx
    ON public.workspace_notes (workspace_id, updated_at DESC, id DESC);
