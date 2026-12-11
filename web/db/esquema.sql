BEGIN;

CREATE TABLE IF NOT EXISTS contas (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  sal TEXT NOT NULL,
  senha BYTEA NOT NULL
);

CREATE TABLE IF NOT EXISTS perfis (
  conta INTEGER PRIMARY KEY REFERENCES contas(id),
  apelido TEXT NOT NULL,
  bio TEXT NOT NULL
);

ALTER TABLE perfis ADD COLUMN IF NOT EXISTS usuario TEXT UNIQUE;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS usuario_alterado BIGINT;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS privado BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE perfis ADD COLUMN IF NOT EXISTS vistas BIGINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS seguidores (
  seguidor INTEGER NOT NULL REFERENCES contas(id),
  seguido INTEGER NOT NULL REFERENCES contas(id),
  criado BIGINT NOT NULL,
  aceito BIGINT,
  PRIMARY KEY (seguidor, seguido),
  CHECK (seguidor <> seguido)
);
CREATE INDEX IF NOT EXISTS seguidores_seguido ON seguidores (seguido);

CREATE TABLE IF NOT EXISTS curtidas (
  conta INTEGER NOT NULL REFERENCES contas(id),
  autor INTEGER NOT NULL REFERENCES contas(id),
  registro TEXT NOT NULL,
  criado BIGINT NOT NULL,
  PRIMARY KEY (conta, autor, registro)
);
CREATE INDEX IF NOT EXISTS curtidas_autor ON curtidas (autor, registro);

CREATE TABLE IF NOT EXISTS comentarios (
  id UUID PRIMARY KEY,
  conta INTEGER NOT NULL REFERENCES contas(id),
  autor INTEGER NOT NULL REFERENCES contas(id),
  registro TEXT NOT NULL,
  texto TEXT NOT NULL,
  criado BIGINT NOT NULL,
  CHECK (char_length(texto) BETWEEN 1 AND 1000)
);
CREATE INDEX IF NOT EXISTS comentarios_resenha ON comentarios (autor, registro, criado DESC, id DESC);

CREATE TABLE IF NOT EXISTS fotos_perfil (
  conta INTEGER PRIMARY KEY REFERENCES contas(id),
  foto TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessoes (
  hash TEXT PRIMARY KEY,
  conta INTEGER NOT NULL REFERENCES contas(id),
  vence BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS redefinicoes (
  hash TEXT PRIMARY KEY,
  conta INTEGER NOT NULL REFERENCES contas(id),
  vence BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS redefinicoes_conta ON redefinicoes (conta);

CREATE TABLE IF NOT EXISTS itens (
  conta INTEGER NOT NULL REFERENCES contas(id),
  chave TEXT NOT NULL,
  valor TEXT,
  PRIMARY KEY (conta, chave)
);

CREATE TABLE IF NOT EXISTS tentativas (
  chave TEXT PRIMARY KEY,
  janela INTEGER NOT NULL,
  total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notas_imdb (
  titulo INTEGER PRIMARY KEY,
  nota SMALLINT NOT NULL,
  votos INTEGER NOT NULL
);

COMMIT;
