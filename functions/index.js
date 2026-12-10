/* Sola — funções do Firebase para conectar o Strava.
   A chave secreta do Strava fica no Secret Manager e os tokens ficam em stravaTokens/{uid},
   coleção que o app não consegue ler (as regras do Firestore só liberam users/{uid}). */
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions/v2");
const { defineSecret, defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");
const crypto = require("crypto");

admin.initializeApp();
setGlobalOptions({ region: "southamerica-east1", maxInstances: 2 });

const SECRET = defineSecret("STRAVA_CLIENT_SECRET");
const CLIENT_ID = defineString("STRAVA_CLIENT_ID");
const db = () => admin.firestore();
const TOKEN_URL = "https://www.strava.com/oauth/token";
const ORIGINS = /^https:\/\/([a-z0-9-]+\.web\.app|[a-z0-9-]+\.firebaseapp\.com)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const project = () => process.env.GCLOUD_PROJECT || JSON.parse(process.env.FIREBASE_CONFIG || "{}").projectId;
const callbackUrl = () => `https://${project()}.firebaseapp.com/strava/callback`;
const metaRef = uid => db().doc(`users/${uid}/meta/strava`);
const tokenRef = uid => db().doc(`stravaTokens/${uid}`);
const needAuth = req => { if (!req.auth) throw new HttpsError("unauthenticated", "Entre na sua conta primeiro."); return req.auth.uid; };

async function stravaToken(body) {
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ client_id: CLIENT_ID.value(), client_secret: SECRET.value() }, body))
  });
  if (!r.ok) return null;
  return r.json();
}

/* 1. O app pede o link de autorização; o "state" liga a volta do Strava a este usuário */
exports.stravaStart = onCall(async req => {
  const uid = needAuth(req);
  if (!/^\d+$/.test(CLIENT_ID.value())) throw new HttpsError("failed-precondition", "Falta o Client ID do Strava em functions/.env.");
  const origin = String(req.data && req.data.origin || "");
  const state = crypto.randomBytes(24).toString("hex");
  await db().doc(`stravaStates/${state}`).set({ uid, exp: Date.now() + 10 * 60 * 1000, origin: ORIGINS.test(origin) ? origin : "" });
  const q = new URLSearchParams({
    client_id: CLIENT_ID.value(), response_type: "code", redirect_uri: callbackUrl(),
    approval_prompt: "auto", scope: "read,activity:read_all", state
  });
  return { url: "https://www.strava.com/oauth/authorize?" + q.toString() };
});

/* 2. O Strava volta para /strava/callback (rota do Hosting); a função troca o código pelos tokens */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function page(res, ok, title, msg, origin) {
  const back = origin || `https://${project()}.firebaseapp.com`;
  res.status(ok ? 200 : 400).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "no-store").send(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Sola</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#262628;color:#f3f0ea;font:17px/1.5 system-ui,sans-serif}
.c{max-width:340px;margin:24px;padding:28px 24px;background:#ece6d8;color:#141414;transform:rotate(-1.5deg);box-shadow:0 14px 30px rgba(0,0,0,.45)}
h1{margin:0 0 8px;font-size:30px;line-height:1.1}p{margin:0}a{display:block;margin-top:22px;padding:14px;border-radius:99px;background:${ok ? "#2f9bff" : "#ff4d2e"};color:#04121f;text-align:center;font-weight:700;text-decoration:none}</style></head>
<body><div class="c"><h1>${esc(title)}</h1><p>${esc(msg)}</p><a href="${esc(back)}/#hoje">Voltar ao Sola</a></div></body></html>`);
}
exports.stravaCallback = onRequest({ secrets: [SECRET] }, async (req, res) => {
  const { code, state, error, scope } = req.query;
  if (error) return page(res, false, "Conexão cancelada", "Você não autorizou o Sola no Strava. Pode tentar de novo pelo Perfil.");
  if (!code || !state || !/^[a-f0-9]{48}$/.test(String(state))) return page(res, false, "Link inválido", "Comece a conexão de novo pelo Perfil do Sola.");
  const ref = db().doc(`stravaStates/${state}`);
  const snap = await ref.get();
  if (!snap.exists) return page(res, false, "Link expirado", "Comece a conexão de novo pelo Perfil do Sola.");
  const st = snap.data();
  await ref.delete();
  if (Date.now() > st.exp) return page(res, false, "Link expirado", "Passaram mais de 10 minutos. Comece de novo pelo Perfil.", st.origin);
  if (!/activity:read/.test(String(scope || ""))) return page(res, false, "Falta uma permissão", "Na tela do Strava, deixe marcada a opção de ver suas atividades e tente de novo.", st.origin);
  const t = await stravaToken({ code: String(code), grant_type: "authorization_code" });
  if (!t || !t.access_token) return page(res, false, "Não deu certo", "O Strava recusou a conexão. Tente de novo em alguns minutos.", st.origin);
  await tokenRef(st.uid).set({ access: t.access_token, refresh: t.refresh_token, expiresAt: t.expires_at, athlete: t.athlete ? t.athlete.id : null, scope: String(scope), upd: Date.now() });
  const name = t.athlete ? [t.athlete.firstname, t.athlete.lastname].filter(Boolean).join(" ") : "";
  await metaRef(st.uid).set({ name, since: Date.now(), last: 0 });
  return page(res, true, "Strava conectado", "Pode voltar ao Sola. Suas corridas vão aparecer lá.", st.origin);
});

/* tokens válidos (renova quando faltar menos de 1 minuto para vencer) */
async function fresh(uid) {
  const snap = await tokenRef(uid).get();
  if (!snap.exists) throw new HttpsError("failed-precondition", "O Strava não está conectado.");
  let t = snap.data();
  if (t.expiresAt * 1000 < Date.now() + 60000) {
    const n = await stravaToken({ grant_type: "refresh_token", refresh_token: t.refresh });
    if (!n || !n.access_token) { await forget(uid); throw new HttpsError("permission-denied", "O acesso ao Strava foi revogado. Conecte de novo."); }
    t = Object.assign({}, t, { access: n.access_token, refresh: n.refresh_token, expiresAt: n.expires_at, upd: Date.now() });
    await tokenRef(uid).set(t);
  }
  return t;
}
async function forget(uid) { await Promise.all([tokenRef(uid).delete(), metaRef(uid).delete()]); }

/* 3. Busca as corridas desde "after" (segundos) e devolve só o que o app precisa */
exports.stravaSync = onCall({ secrets: [SECRET] }, async req => {
  const uid = needAuth(req);
  const t = await fresh(uid);
  const now = Math.floor(Date.now() / 1000);
  let after = Math.floor(Number(req.data && req.data.after) || 0);
  if (!after || after < now - 365 * 86400) after = now - 60 * 86400;
  const runs = [];
  for (let p = 1; p <= 3; p++) {
    const r = await fetch(`https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100&page=${p}`, { headers: { Authorization: `Bearer ${t.access}` } });
    if (r.status === 401) { await forget(uid); throw new HttpsError("permission-denied", "O acesso ao Strava foi revogado. Conecte de novo."); }
    if (r.status === 429) throw new HttpsError("resource-exhausted", "Muitas consultas ao Strava agora. Tente de novo em 15 minutos.");
    if (!r.ok) throw new HttpsError("unavailable", "O Strava não respondeu. Tente de novo daqui a pouco.");
    const list = await r.json();
    for (const a of list) {
      const type = String(a.sport_type || a.type || "");
      if (!/Run$/.test(type) || !a.distance || !a.moving_time) continue;
      runs.push({ id: String(a.id), name: String(a.name || "").slice(0, 80), date: String(a.start_date_local || "").slice(0, 10),
        km: Math.round(a.distance / 10) / 100, sec: Math.round(a.moving_time), elapsed: Math.round(a.elapsed_time || a.moving_time), type });
    }
    if (list.length < 100) break;
  }
  await metaRef(uid).set({ last: Date.now() }, { merge: true });
  return { runs };
});

/* 4. Desconectar: avisa o Strava e apaga os tokens */
exports.stravaDisconnect = onCall({ secrets: [SECRET] }, async req => {
  const uid = needAuth(req);
  const snap = await tokenRef(uid).get();
  if (snap.exists) {
    try { await fetch("https://www.strava.com/oauth/deauthorize", { method: "POST", headers: { Authorization: `Bearer ${snap.data().access}` } }); } catch (e) { /* segue mesmo assim */ }
  }
  await forget(uid);
  return { ok: true };
});
