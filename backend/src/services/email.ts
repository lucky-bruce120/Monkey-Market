import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transport = env.smtpUrl ? nodemailer.createTransport(env.smtpUrl) : null;

export async function sendEmail(to: string, subject: string, html: string) {
  if (transport) {
    await transport.sendMail({ from: env.mailFrom, to, subject, html });
    return { delivered: true };
  }
  if (env.nodeEnv !== 'production') {
    console.info(`\n[email:dev] To: ${to}\nSubject: ${subject}\n${html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}\n`);
    return { delivered: false, devMode: true };
  }
  throw new Error('No SMTP transport configured. Set SMTP_URL before going live.');
}

const cta = (url: string, label: string) => `<p><a href="${url}" style="background:#f97316;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">${label}</a></p>`;
const shell = (title: string, body: string) => `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto"><h1 style="color:#111">🐒 Monkey Market</h1><h2>${title}</h2>${body}<hr><small>Shop Smart. Trade Global.</small></div>`;

export const sendVerification = (to: string, token: string) =>
  sendEmail(to, 'Verify your Monkey Market account', shell('Confirm your email', `Welcome! Confirm your address to start shopping.${cta(`${env.webUrl}/verify-email?token=${token}`, 'Verify email')}`));

export const sendPasswordReset = (to: string, token: string) =>
  sendEmail(to, 'Reset your Monkey Market password', shell('Password reset', `Use this link within 60 minutes. If you did not request it, ignore this email.${cta(`${env.webUrl}/reset-password?token=${token}`, 'Reset password')}`));

export const sendOrderConfirmation = (to: string, orderNumber: string, total: number) =>
  sendEmail(to, `Order ${orderNumber} confirmed`, shell('Thank you for your order', `<p>Your order <strong>${orderNumber}</strong> for $${total.toFixed(2)} has been received.</p>${cta(`${env.webUrl}/orders/${orderNumber}`, 'Track order')}`));

export const sendSellerPending = (to: string) =>
  sendEmail(to, 'Seller application received', shell('Application received', '<p>Our team will review your store. You will receive an email once it is approved.</p>'));

export const sendVerificationCode = (to: string, code: string) =>
  sendEmail(to, 'Your Monkey Market verification code', shell('Verification code', `<p>Enter this code to verify your account:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>The code expires with the next verification request.</p>`));
