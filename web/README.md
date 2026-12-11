# Grifo web

Use Node.js 22.13 ou superior. Na pasta `web`, execute `npm install` e configure o banco antes de rodar `npm run dev`. Abra http://localhost:3000.

## Banco de dados

1. Crie um projeto no plano Free do [Neon](https://console.neon.tech/). No painel do projeto, abra **Connect**, deixe **Connection pooling** ativado e copie a URL de conexão.
2. Use `.env.example` como referência e salve a URL em `DATABASE_URL` no arquivo `.env.local`. Na URL, troque `sslmode=require` por `sslmode=verify-full` para verificar o certificado do servidor. Mantenha a URL somente no servidor.
3. Execute `npm run db:setup` na pasta `web` para criar as tabelas. Você também pode executar o conteúdo de [db/esquema.sql](db/esquema.sql) no **SQL Editor** do Neon.

Quando o esquema mudar, execute `npm run db:setup` de novo antes de publicar o código. O script só acrescenta tabelas, colunas e índices que ainda não existem e pode ser repetido sem perder dados.

## Catálogos

A busca de livros prioriza o Google Books em português. Ative a [Books API](https://console.cloud.google.com/apis/library/books.googleapis.com) em um projeto do Google Cloud, crie uma chave em [Credenciais](https://console.cloud.google.com/apis/credentials) e adicione `GOOGLE_BOOKS_API_KEY` ao arquivo `.env.local` na pasta `web`. Reinicie o servidor para carregar a chave. A Open Library atende buscas quando o Google Books estiver sem chave, falhar ou não encontrar resultados. Os livros já salvos continuam usando seus identificadores originais.

Para pesquisar no catálogo completo de filmes, preencha `TMDB_API_KEY` no `.env.local` com a chave de API v3 da TMDB e reinicie o servidor. Sem a chave, a busca de filmes usa a seleção local. Se um catálogo estiver indisponível, a busca também consulta essa seleção.

A nota do IMDb na ficha dos filmes vem dos [arquivos públicos do IMDb](https://developer.imdb.com/non-commercial-datasets), liberados para uso pessoal e não comercial. `npm run db:notas-imdb` baixa os arquivos e grava as notas de filmes na tabela `notas_imdb`. O workflow `.github/workflows/notas-imdb.yml` repete a importação todo dia às 6h UTC e também pode ser disparado à mão no GitHub. Ele precisa do segredo `DATABASE_URL` no repositório. Sem a tabela preenchida, a nota do IMDb não aparece.

## Contas e hospedagem

Como visitante, os dados ficam neste navegador. Em **Entrar ou criar conta**, cadastre um e-mail e uma senha. Após entrar, use **Importar dados deste navegador** para copiar o diário local, as listas, os favoritos, os progressos e as metas. A importação preserva a cópia local e os itens já existentes na conta. As alterações feitas durante a sessão são salvas diretamente no servidor. Entre na mesma instância do Grifo em outro navegador para acessar os dados.

Ao criar a conta, a pessoa escolhe um @ único, que dá endereço ao perfil público (`/@usuario`). Contas antigas escolhem o @ ao entrar. O @ pode ser trocado uma vez a cada 30 dias. Perfis privados exigem aprovação para seguir.

As contas e os diários são salvos no Postgres. Ao hospedar, selecione `web` como pasta do projeto e configure `DATABASE_URL` e `GRIFO_ORIGIN` como variáveis do servidor. Use a origem HTTPS pública do site em `GRIFO_ORIGIN`, sem barra final. As sessões expiram após 30 dias.

As fotos de perfil ficam no [Vercel Blob](https://vercel.com/docs/vercel-blob) e o banco guarda só o endereço de cada uma. No painel do projeto na Vercel, abra **Storage**, crie um Blob store público e conecte-o ao projeto; a Vercel cria a variável `BLOB_READ_WRITE_TOKEN`. Copie o mesmo valor para o `.env.local` para salvar fotos ao rodar localmente. Fotos enviadas antes dessa mudança ainda estão no banco: execute `npm run db:migrar-fotos` uma vez para enviá-las ao Blob.

**Esqueci minha senha**, no painel de login, envia um link para o e-mail da conta a partir de uma conta do Gmail. O link vale por 1 hora e só pode ser usado uma vez. Ao trocar a senha, a pessoa entra na conta e as sessões dos outros aparelhos são encerradas. Na conta do Gmail usada para enviar, ative a [verificação em duas etapas](https://myaccount.google.com/signinoptions/twosv), crie uma [senha de app](https://myaccount.google.com/apppasswords) e configure `GMAIL_USUARIO` (o endereço do Gmail) e `GMAIL_SENHA_APP` (a senha de app de 16 letras). O Gmail envia até cerca de 500 e-mails por dia. Em produção, o link usa `GRIFO_ORIGIN` e não é enviado sem ela. Ao rodar localmente sem as duas variáveis, o link aparece no terminal do `npm run dev`.

Para gerar e iniciar a versão de produção, execute `npm run build` e depois `npm start`.
