CREATE TABLE IF NOT EXISTS public.notes (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    title VARCHAR(120) NOT NULL
        CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),

    content TEXT NOT NULL
        CHECK (char_length(btrim(content)) >= 1)
        CHECK (char_length(content) <= 10000),

    created_at TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
