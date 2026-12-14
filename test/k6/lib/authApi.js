import { check } from 'k6';
import { EP } from '../config/endpoints.js';
import { request, safeJson } from './httpClient.js';
import { loginDuration, usersRegistered } from '../metrics/customMetrics.js';

export function register(user) {
  const res = request('POST', '/auth/register', { body: user, endpoint: EP.REGISTER });
  const ok = check(res, {
    'register: status 201': (r) => r.status === 201,
    'register: retorna o e-mail cadastrado': (r) => safeJson(r)?.user?.email === user.email,
  });
  if (ok) usersRegistered.add(1);
  return ok;
}

// Retorna o token JWT, que será reaproveitado nas próximas requests
export function login(email, password) {
  const res = request('POST', '/auth/login', { body: { email, password }, endpoint: EP.LOGIN });
  loginDuration.add(res.timings.duration);
  const token = safeJson(res)?.token;
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: token JWT retornado': () => typeof token === 'string' && token.split('.').length === 3,
  });
  return token;
}

export function me(token) {
  const res = request('GET', '/auth/me', { token, endpoint: EP.ME });
  check(res, { 'auth/me: status 200': (r) => r.status === 200 });
  return safeJson(res)?.user;
}
