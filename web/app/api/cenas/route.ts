type Cena = { file_path: string };

export async function GET(request: Request) {
  const id = /^tmdb:([1-9]\d{0,9})$/.exec(new URL(request.url).searchParams.get("id") ?? "");
  if (!id || !process.env.TMDB_API_KEY) return Response.json({ cenas: [] });

  const url = new URL("https://api.themoviedb.org/3/movie/" + id[1] + "/images");
  url.searchParams.set("api_key", process.env.TMDB_API_KEY);
  try {
    const resposta = await fetch(url, { signal: AbortSignal.timeout(4000), next: { revalidate: 900 } });
    if (!resposta.ok) return Response.json({ cenas: [] });
    const dados: { backdrops?: Cena[] } = await resposta.json();
    const cenas = (dados.backdrops ?? [])
      .filter(cena => /^\/[\w-]+\.(jpg|png)$/i.test(cena.file_path))
      .map(cena => "https://image.tmdb.org/t/p/w780" + cena.file_path);
    return Response.json({ cenas: [...new Set(cenas)].slice(0, 5) });
  } catch {
    return Response.json({ cenas: [] });
  }
}
