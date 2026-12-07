// A moderação passou para o painel (/painel/), com login e sessão protegidos.
const json = (d, s) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const onRequest = () => json({ erro: 'movido', para: '/painel/' }, 410);
