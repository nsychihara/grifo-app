export function chaveDoGrifo(chave: string) {
  return /^grifo\.(diario\.v1\.[\w-]+|listas\.v1\.(livros|filmes)\.[\w-]+\.(nome|obra\..+)|acompanhamento\.v1\.(livros|filmes)\.(favorito|progresso)\..+|meta\.v1\.(livros|filmes)\.\d{4})$/.test(chave);
}
