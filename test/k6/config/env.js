// Variáveis de ambiente: tudo o que muda entre execuções vem de __ENV,
// com um valor padrão para o teste rodar sem nenhum parâmetro.
// Exemplo: k6 run -e BASE_URL=http://localhost:3000 -e OPEN_PEAK_RATE=50 ...

function num(name, fallback) {
  const value = Number(__ENV[name]);
  return Number.isFinite(value) && __ENV[name] !== '' && __ENV[name] !== undefined ? value : fallback;
}

export const ENV = {
  BASE_URL: (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, ''),

  // Credenciais do administrador usadas na função setup()
  ADMIN_EMAIL: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  ADMIN_PASSWORD: __ENV.ADMIN_PASSWORD || '123456',

  // Qual cenário executar: all | closed | open
  SCENARIO: (__ENV.SCENARIO || 'all').toLowerCase(),

  // Modelo fechado (quantidade de VUs)
  CLOSED_VUS: num('CLOSED_VUS', 15),
  CLOSED_RAMP_UP: __ENV.CLOSED_RAMP_UP || '30s',
  CLOSED_STEADY: __ENV.CLOSED_STEADY || '1m',
  CLOSED_RAMP_DOWN: __ENV.CLOSED_RAMP_DOWN || '20s',

  // Modelo aberto (throughput = iterações iniciadas por segundo)
  OPEN_START_RATE: num('OPEN_START_RATE', 5),
  OPEN_PEAK_RATE: num('OPEN_PEAK_RATE', 40),
  OPEN_RAMP_UP: __ENV.OPEN_RAMP_UP || '40s',
  OPEN_STEADY: __ENV.OPEN_STEADY || '1m',
  OPEN_RAMP_DOWN: __ENV.OPEN_RAMP_DOWN || '20s',
  OPEN_PRE_VUS: num('OPEN_PRE_VUS', 30),
  OPEN_MAX_VUS: num('OPEN_MAX_VUS', 80),

  // Think time (segundos) entre ações do usuário
  THINK_MIN: num('THINK_MIN', 0.5),
  THINK_MAX: num('THINK_MAX', 2),

  // SLO definido no enunciado
  SLO_AVG_MS: num('SLO_AVG_MS', 400),
  SLO_ERROR_RATE: num('SLO_ERROR_RATE', 0.01),
};
