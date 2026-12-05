// Envio de e-mail de recuperação de senha via SMTP (nodemailer).
// Só funciona se SMTP_* estiver configurado no .env — sem isso, o
// endpoint de "esqueci a senha" não envia nada e a tela avisa
// honestamente (nunca simula envio e nunca mostra o token na tela).
import nodemailer from "nodemailer";

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS,
  );
}

export async function sendPasswordResetEmail(
  toEmail: string,
  resetUrl: string,
  userName: string,
): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject: "Lovebank — Recuperação de senha",
    text: `Olá, ${userName}!\n\nVocê pediu para redefinir a senha do Lovebank. Use o link abaixo (válido por 1 hora):\n\n${resetUrl}\n\nSe não foi você, ignore este e-mail — sua senha não muda.`,
    html: `<p>Olá, ${userName}!</p><p>Você pediu para redefinir a senha do Lovebank. Use o link abaixo (válido por 1 hora):</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Se não foi você, ignore este e-mail — sua senha não muda.</p>`,
  });
}
