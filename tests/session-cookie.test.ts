import test from "node:test";
import assert from "node:assert/strict";
import {
  COOKIE_NAME,
  HTTP_COOKIE_NAME,
  sessionCookieForRequest,
} from "../src/shared/server/auth/crypto.ts";

test("sessão usa cookie aceito pelo navegador no acesso interno HTTP", () => {
  const request = new Request("http://srv-a01:48173/api/auth/login/", {
    headers: { origin: "http://srv-a01:48173" },
  });
  assert.deepEqual(sessionCookieForRequest(request), {
    name: HTTP_COOKIE_NAME,
    secure: false,
  });
});

test("sessão preserva cookie seguro no acesso HTTPS", () => {
  const request = new Request("http://internal/api/auth/login/", {
    headers: { origin: "https://gestao.example.com" },
  });
  assert.deepEqual(sessionCookieForRequest(request), {
    name: COOKIE_NAME,
    secure: true,
  });
});
