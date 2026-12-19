// Aviso por e-mail para o administrador (Resend: resend.com, plano gratuito).
// Só funciona se o segredo RESEND_API_KEY estiver configurado no Cloudflare.
// Sem o segredo, não faz nada (o site segue normal).
// Destino: AVISO_EMAIL (segredo opcional) ou o e-mail do guia.
// Remetente: onboarding@resend.dev, que o Resend permite enquanto o guia não tem domínio próprio
// (nesse modo ele só entrega para o e-mail da própria conta do Resend).
const DESTINO_PADRAO = 'guiamartinsrn@gmail.com';

export async function enviarAviso(env, assunto, linhas) {
  if (!env || !env.RESEND_API_KEY) return false;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const texto = linhas.filter(Boolean).join('\n');
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222">' +
    linhas.filter(Boolean).map((l) => /^https?:\/\//.test(l) ? `<p><a href="${esc(l)}">${esc(l)}</a></p>` : `<p>${esc(l).replace(/\n/g, '<br>')}</p>`).join('') +
    '<p style="color:#888;font-size:12px">Aviso automático do Guia Martins.</p></div>';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.AVISO_REMETENTE || 'Guia Martins <onboarding@resend.dev>', to: [env.AVISO_EMAIL || DESTINO_PADRAO], subject: assunto, text: texto, html })
    });
    return r.ok;
  } catch (e) { return false; }
}
