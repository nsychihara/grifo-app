import { createTransport, type Transporter } from "nodemailer";

let carteiro: Transporter;
const serifa = "'Source Serif 4',Georgia,'Times New Roman',serif";
const letra = "'DM Sans',Arial,Helvetica,sans-serif";

function mensagem(link: string, comLogo: boolean) {
  const origem = new URL(link).origin;
  const marca = comLogo ? `<img src="cid:grifo-assinatura" width="120" height="48" alt="Grifo" style="display:block;border:0;color:#ffaf08;font-family:${serifa};font-size:30px;font-weight:700">` :
    `<span style="color:#ffaf08;font-family:${serifa};font-size:30px;font-weight:700">Grifo</span>`;
  return {
    text: "Vamos criar uma nova senha\n\nRecebemos um pedido para redefinir a senha da sua conta no Grifo. Seu diário, suas listas e suas resenhas continuam do jeito que você deixou.\n\n" +
      "Para criar uma nova senha, abra este link. Ele vale por 1 hora e só funciona uma vez:\n" + link +
      "\n\nNão foi você? Pode ignorar este e-mail. Sua senha continua a mesma.\n\nGrifo · Diário de livros e filmes\n" + origem,
    html: `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Redefinir sua senha do Grifo</title></head>
<body style="margin:0;padding:0;background:#faf4e9">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">O link para criar uma nova senha vale por 1 hora.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#faf4e9" style="background:#faf4e9">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background:#fffcf6;border:1px solid #dfd1c6;border-radius:12px;border-collapse:separate;overflow:hidden">
<tr><td bgcolor="#300423" style="background:#300423;padding:24px 32px;border-radius:11px 11px 0 0">${marca}</td></tr>
<tr><td style="padding:32px 32px 0;font-family:${letra};color:#30182b">
<h1 style="margin:0 0 14px;font-family:${serifa};font-size:28px;line-height:1.2;font-weight:600;color:#30182b">Vamos criar uma nova senha</h1>
<p style="margin:0 0 26px;font-size:16px;line-height:1.55">Recebemos um pedido para redefinir a senha da sua conta no Grifo. Seu diário, suas listas e suas resenhas continuam do jeito que você deixou.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#ffaf08" style="background:#ffaf08;border-radius:8px">
<a href="${link}" style="display:inline-block;padding:13px 22px;font-family:${letra};font-size:15px;font-weight:700;color:#300423;text-decoration:none;border-radius:8px">Criar nova senha</a>
</td></tr></table>
<p style="margin:26px 0 0;font-size:14px;line-height:1.5;color:#6c5964">O link vale por 1 hora e só funciona uma vez. Se o botão não abrir, copie este endereço no navegador:<br>
<a href="${link}" style="color:#783d13;word-break:break-all">${link}</a></p>
</td></tr>
<tr><td style="padding:24px 32px 32px;font-family:${letra}">
<p style="margin:0;padding-top:20px;border-top:1px solid #dfd1c6;font-size:14px;line-height:1.5;color:#6c5964">Não foi você? Pode ignorar este e-mail. Sua senha continua a mesma.</p>
</td></tr>
</table>
<p style="margin:20px 0 0;font-family:${letra};font-size:13px;line-height:1.5;color:#6c5964">Grifo · Diário de livros e filmes<br>
<a href="${origem}" style="color:#783d13">${origem.replace(/^https?:\/\//, "")}</a></p>
</td></tr></table>
</body></html>`,
  };
}

export async function enviarRedefinicao(email: string, link: string) {
  const usuario = process.env.GMAIL_USUARIO;
  const senha = process.env.GMAIL_SENHA_APP?.replace(/\s/g, "");
  if (!usuario || !senha) {
    console.error("Configure GMAIL_USUARIO e GMAIL_SENHA_APP para enviar e-mails do Grifo.");
    if (process.env.NODE_ENV !== "production") console.info("Link de redefinição para " + email + ": " + link);
    return;
  }
  carteiro ??= createTransport({host:"smtp.gmail.com", port:465, secure:true, auth:{user:usuario, pass:senha}});
  const logo = await fetch(new URL("/grifo-assinatura.png", link)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  try {
    await carteiro.sendMail({
      from: {name: "Grifo", address: usuario},
      to: email,
      subject: "Redefinir sua senha do Grifo",
      ...mensagem(link, !!logo),
      attachments: logo ? [{filename: "grifo.png", content: Buffer.from(logo), cid: "grifo-assinatura", contentDisposition: "inline"}] : [],
    });
  } catch (falha) {
    console.error("Falha ao enviar o e-mail de redefinição:", falha instanceof Error ? falha.message : "erro desconhecido");
  }
}
