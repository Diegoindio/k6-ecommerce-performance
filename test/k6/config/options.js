import { ENV } from './env.js';
import { ALL_ENDPOINTS } from './endpoints.js';

// ---------------------------------------------------------------------------
// Cenários
// ---------------------------------------------------------------------------

// MODELO FECHADO: a carga é definida pela quantidade de usuários virtuais.
// Um VU só começa a próxima iteração quando termina a anterior.
// "stages" faz o ramp-up (0 -> N VUs), mantém a carga e faz o ramp-down (N -> 0).
const closedScenario = {
  executor: 'ramping-vus',
  exec: 'jornadaDeCompra',
  startVUs: 0,
  stages: [
    { duration: ENV.CLOSED_RAMP_UP, target: ENV.CLOSED_VUS },   // ramp-up
    { duration: ENV.CLOSED_STEADY, target: ENV.CLOSED_VUS },    // carga constante
    { duration: ENV.CLOSED_RAMP_DOWN, target: 0 },              // ramp-down
  ],
  gracefulRampDown: '10s',
  tags: { modelo: 'fechado' },
};

// MODELO ABERTO: a carga é definida pelo throughput (iterações por segundo),
// independentemente de quanto o sistema demora para responder. Se a API
// ficar lenta, o k6 aloca mais VUs para manter a taxa de chegada.
const openScenario = {
  executor: 'ramping-arrival-rate',
  exec: 'navegacaoECheckout',
  startRate: ENV.OPEN_START_RATE,
  timeUnit: '1s',
  preAllocatedVUs: ENV.OPEN_PRE_VUS,
  maxVUs: ENV.OPEN_MAX_VUS,
  stages: [
    { duration: ENV.OPEN_RAMP_UP, target: ENV.OPEN_PEAK_RATE },  // ramp-up de throughput
    { duration: ENV.OPEN_STEADY, target: ENV.OPEN_PEAK_RATE },   // throughput constante
    { duration: ENV.OPEN_RAMP_DOWN, target: 0 },                 // ramp-down
  ],
  tags: { modelo: 'aberto' },
};

function closedTotalSeconds() {
  const toSec = (d) => {
    const m = String(d).match(/^(\d+(?:\.\d+)?)(ms|s|m|h)$/);
    if (!m) return 0;
    const mult = { ms: 0.001, s: 1, m: 60, h: 3600 }[m[2]];
    return Number(m[1]) * mult;
  };
  return toSec(ENV.CLOSED_RAMP_UP) + toSec(ENV.CLOSED_STEADY) + toSec(ENV.CLOSED_RAMP_DOWN) + 10;
}

function buildScenarios() {
  if (ENV.SCENARIO === 'closed') return { carga_fechada: closedScenario };
  if (ENV.SCENARIO === 'open') return { carga_aberta: openScenario };
  // "all": roda um depois do outro para os gráficos ficarem separados no dashboard
  return {
    carga_fechada: closedScenario,
    carga_aberta: { ...openScenario, startTime: `${Math.ceil(closedTotalSeconds())}s` },
  };
}

// ---------------------------------------------------------------------------
// Thresholds
// ---------------------------------------------------------------------------
// Globais: SLO do enunciado aplicado ao teste inteiro.
// Por endpoint: o mesmo SLO aplicado a cada endpoint, usando a tag "endpoint".
// Isso faz o resumo do k6 apontar exatamente QUAL endpoint violou o SLO.
function buildThresholds() {
  const t = {
    http_req_duration: [`avg<${ENV.SLO_AVG_MS}`, 'p(95)<1000'],
    http_req_failed: ['rate<0.05'],
    checks: ['rate>0.95'],
    app_errors: [`rate<${ENV.SLO_ERROR_RATE}`],
    checkout_duration: ['p(95)<3000'],
    login_duration: ['avg<300'],
  };
  for (const ep of ALL_ENDPOINTS) {
    t[`http_req_duration{endpoint:${ep}}`] = [`avg<${ENV.SLO_AVG_MS}`];
    t[`app_errors{endpoint:${ep}}`] = [`rate<${ENV.SLO_ERROR_RATE}`];
    // Threshold "sempre verdadeiro" só para o k6 calcular a contagem por endpoint
    t[`http_reqs{endpoint:${ep}}`] = ['count>=0'];
  }
  return t;
}

export const options = {
  scenarios: buildScenarios(),
  thresholds: buildThresholds(),
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)'],
};
