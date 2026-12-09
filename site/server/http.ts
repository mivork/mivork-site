/** JSON で返すときの共通処理 */
export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });

/** 決められた大きさまでしか本文を読まない（巨大な送信でメモリを使い切らないため） */
export const readLimitedText = async (request: Request, maxBytes: number): Promise<string | null> => {
  const declared = Number(request.headers.get('Content-Length') ?? '0');
  if (declared > maxBytes) return null;
  const buffer = await request.arrayBuffer();
  if (buffer.byteLength > maxBytes) return null;
  return new TextDecoder().decode(buffer);
};
