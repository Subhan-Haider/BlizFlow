import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { FieldValue } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { shouldUseMailHub, sendMailHubEmail } from '@/lib/mailhub';
import { renderPlainTextEmail } from '@/lib/utils/premium-email';
import { verifyTotp } from '@/lib/totp';

const COOKIE = 'blizflow_two_factor';
const SESSION_AGE = 14 * 24 * 60 * 60;
const CODE_AGE = 10 * 60 * 1000;
const SEND_INTERVAL = 60 * 1000;
const MAX_ATTEMPTS = 5;

function reply(data: object, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

function matches(actual: unknown, expected: string) {
  return typeof actual === 'string' && /^[0-9a-f]{64}$/.test(actual) &&
    timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

function hasVerifiedSession(
  session: FirebaseFirestore.DocumentData | undefined,
  version: number,
  proof: string | undefined,
  now: number,
) {
  return !!proof && session?.version === version && session.verifiedUntil > now &&
    matches(session.proofHash, hash(proof));
}

async function sendCode(to: string, code: string) {
  const subject = 'Your BlizFlow sign-in code';
  const text = `Your sign-in code is ${code}. It expires in 10 minutes. If you did not try to sign in, you can ignore this email.`;
  const message = { to, subject, text, html: renderPlainTextEmail(subject, text) };
  if (shouldUseMailHub()) {
    await sendMailHubEmail(message);
    return;
  }
  const { SMTP_USER, SMTP_PASS, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_REQUIRE_TLS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) throw new Error('Email delivery is unavailable');
  const port = Number(SMTP_PORT || 587);
  await nodemailer.createTransport({
    host: SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: SMTP_SECURE === 'true' || port === 465,
    requireTLS: port !== 465 && SMTP_REQUIRE_TLS !== 'false',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  }).sendMail({ ...message, from: SMTP_USER });
}

export async function POST(request: NextRequest) {
  const db = adminDb;
  if (!adminAuth || !db) return reply({ error: 'Two-factor verification is temporarily unavailable.' }, 503);
  const bearer = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!bearer) return reply({ error: 'Please sign in again.' }, 401);

  let identity;
  try {
    identity = await adminAuth.verifyIdToken(bearer, true);
  } catch {
    return reply({ error: 'Please sign in again.' }, 401);
  }
  const body = await request.json().catch(() => null);
  const action = body?.action;
  if (!['status', 'send', 'verify', 'enable-app', 'disable'].includes(action)) {
    return reply({ error: 'Invalid verification request.' }, 400);
  }

  const profile = db.doc(`users/${identity.uid}`);
  const configRef = profile.collection('security').doc('twoFactor');
  const secretRef = db.collection('privateTwoFactorSecrets').doc(identity.uid);
  const session = db.collection('privateTwoFactorSessions').doc(hash(`${identity.uid}:${identity.auth_time}`));
  const proof = request.cookies.get(COOKIE)?.value;
  try {
    if (action === 'disable') {
      const disabled = await db.runTransaction(async transaction => {
        const config = await transaction.get(configRef);
        const enabled = config.exists
          ? config.data()?.enabled === true
          : (await transaction.get(profile)).data()?.twoFactorEnabled === true;
        if (!enabled) return true;

        const current = (await transaction.get(session)).data();
        if (!hasVerifiedSession(current, config.updateTime?.toMillis() ?? 0, proof, Date.now())) return false;

        transaction.set(configRef, { enabled: false, disabledAt: FieldValue.serverTimestamp() });
        transaction.set(profile, { twoFactorEnabled: false }, { merge: true });
        transaction.delete(secretRef);
        transaction.delete(session);
        return true;
      });
      if (!disabled) return reply({ error: 'Verify your current sign-in before turning off two-factor authentication.' }, 403);

      const response = reply({ success: true, required: false });
      response.cookies.set(COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 0 });
      return response;
    }

    let config = await configRef.get();
    let settings = config.data();
    if (action === 'enable-app') {
      const code = typeof body.code === 'string' ? body.code : '';
      if (settings?.enabled || !verifyTotp(settings?.secret, code)) {
        return reply({ error: 'Enter the current code from your authenticator.' }, 400);
      }
      const batch = db.batch();
      batch.set(secretRef, { secret: settings?.secret });
      batch.update(configRef, {
        enabled: true,
        method: 'app',
        enabledAt: FieldValue.serverTimestamp(),
        secret: FieldValue.delete(),
      }, { lastUpdateTime: config.updateTime! });
      await batch.commit();
      return reply({ success: true });
    }

    const enabled = config.exists ? settings?.enabled === true : (await profile.get()).data()?.twoFactorEnabled === true;
    if (!enabled) return reply({ required: false, verified: true });
    const method = !config.exists || settings?.method === 'email' ? 'email' : 'app';
    if (method === 'app' && typeof settings?.secret === 'string') {
      await db.runTransaction(async transaction => {
        const legacy = (await transaction.get(configRef)).data();
        if (legacy?.enabled === true && legacy.method !== 'email' && typeof legacy.secret === 'string') {
          transaction.set(secretRef, { secret: legacy.secret });
          transaction.update(configRef, { secret: FieldValue.delete() });
        }
      });
      config = await configRef.get();
      settings = config.data();
    }
    const version = config.updateTime?.toMillis() ?? 0;
    const now = Date.now();
    const current = (await session.get()).data();
    const verified = hasVerifiedSession(current, version, proof, now);
    if (action === 'status' || verified) return reply({ required: true, verified, method });

    if (action === 'send') {
      if (method !== 'email' || !identity.email) return reply({ error: 'Email verification is unavailable for this account.' }, 400);
      const code = randomInt(0, 1000000).toString().padStart(6, '0');
      const nonce = randomBytes(16).toString('hex');
      const codeHash = hash(nonce + code);
      const sent = await db.runTransaction(async transaction => {
        const previous = (await transaction.get(session)).data();
        if (previous?.version === version && previous.sentAt > now - SEND_INTERVAL) return false;
        transaction.set(session, { version, nonce, codeHash, sentAt: now, attempts: 0, expiresAt: now + CODE_AGE });
        return true;
      });
      if (!sent) return reply({ error: 'A code was sent recently. Check your inbox or try again in a minute.' }, 429);
      try {
        await sendCode(identity.email, code);
      } catch (error) {
        await db.runTransaction(async transaction => {
          if ((await transaction.get(session)).data()?.codeHash === codeHash) transaction.delete(session);
        });
        console.error('Two-factor email delivery failed:', error);
        return reply({ error: 'Could not send the code. Try again shortly.' }, 502);
      }
      return reply({ success: true });
    }

    const code = typeof body.code === 'string' ? body.code : '';
    if (!/^\d{6}$/.test(code)) return reply({ error: 'Enter a six-digit code.' }, 400);
    const authenticatorSecret = method === 'app' ? (await secretRef.get()).data()?.secret : undefined;
    const sessionProof = randomBytes(32).toString('hex');
    const result = await db.runTransaction(async transaction => {
      const data = (await transaction.get(session)).data();
      const withinWindow = data?.version === version && data.expiresAt > now;
      if (method === 'email' && !withinWindow) return 'expired';
      const attempts = withinWindow ? data.attempts : 0;
      if (attempts >= MAX_ATTEMPTS) return 'limited';
      const correct = method === 'email'
        ? matches(data?.codeHash, hash(String(data?.nonce) + code))
        : verifyTotp(authenticatorSecret, code, now);
      if (!correct) {
        transaction.set(session, { version, attempts: attempts + 1, expiresAt: withinWindow ? data.expiresAt : now + CODE_AGE }, { merge: true });
        return 'incorrect';
      }
      transaction.set(session, { version, verifiedUntil: now + SESSION_AGE * 1000, proofHash: hash(sessionProof) });
      return 'success';
    });

    if (result === 'expired') return reply({ error: 'This challenge has expired. Request a new email code or sign in again.' }, 400);
    if (result === 'limited') return reply({ error: 'Too many attempts. Wait 10 minutes or request a new email code.' }, 429);
    if (result !== 'success') return reply({ error: 'That code is incorrect. Try the latest code.' }, 400);
    const response = reply({ required: true, verified: true, method });
    response.cookies.set(COOKIE, sessionProof, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_AGE,
    });
    return response;
  } catch (error) {
    console.error('Two-factor verification failed:', error);
    return reply({ error: 'Two-factor verification is temporarily unavailable.' }, 503);
  }
}
