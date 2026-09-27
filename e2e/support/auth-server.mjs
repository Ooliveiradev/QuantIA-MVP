/**
 * Fake Auth provider, bound only to loopback and started only by Playwright.
 * The app uses its real authentication path; there is no runtime auth bypass.
 */
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
const port = Number(process.env.E2E_AUTH_PORT ?? 3101);
const allowedId = "11111111-1111-4111-8111-111111111111";
const sessions = new Map();
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

createServer(async (req, res) => {
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.url === "/health") return send(200, { ok: true });
  if (
    req.url === "/auth/v1/token?grant_type=password" &&
    req.method === "POST"
  ) {
    let raw = "";
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 8192) return send(413, {});
    }
    const { email, password } = JSON.parse(raw);
    if (
      !["beta@example.test", "other@example.test"].includes(email) ||
      password !== "synthetic-password"
    )
      return send(400, {
        code: "invalid_credentials",
        msg: "Invalid credentials",
      });
    const id =
      email === "beta@example.test"
        ? allowedId
        : "22222222-2222-4222-8222-222222222222";
    const user = {
      id,
      email,
      aud: "authenticated",
      role: "authenticated",
      created_at: "2026-09-27T00:00:00Z",
      app_metadata: {},
      user_metadata: {},
    };
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = [
      encode({ alg: "HS256", typ: "JWT" }),
      encode({ sub: id, exp, session_id: randomUUID() }),
      "synthetic",
    ].join(".");
    sessions.set(token, user);
    return send(200, {
      access_token: token,
      refresh_token: randomUUID(),
      expires_in: 3600,
      expires_at: exp,
      token_type: "bearer",
      user,
    });
  }
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  if (req.url === "/auth/v1/user") {
    return sessions.has(token)
      ? send(200, sessions.get(token))
      : send(401, { code: "bad_jwt", msg: "Invalid or expired session" });
  }
  if (req.url?.startsWith("/auth/v1/logout")) {
    sessions.delete(token);
    res.writeHead(204);
    return res.end();
  }
  send(404, {});
}).listen(port, "127.0.0.1");
