import { ALL_ENDPOINTS } from '../config/endpoints.js';
import { ENV } from '../config/env.js';

// Monta, no fim do teste, um relatório por endpoint comparando com o SLO.
// Gera: resumo no terminal, reports/summary.json e reports/endpoints-slo.md

function fmt(n, d = 1) {
  return typeof n === 'number' && Number.isFinite(n) ? n.toFixed(d) : '-';
}

function endpointRows(data) {
  const m = data.metrics;
  return ALL_ENDPOINTS.map((ep) => {
    const dur = m[`http_req_duration{endpoint:${ep}}`]?.values || {};
    const err = m[`app_errors{endpoint:${ep}}`]?.values || {};
    const reqs = m[`http_reqs{endpoint:${ep}}`]?.values || {};
    const errRate = typeof err.rate === 'number' ? err.rate : 0;
    const latencyKo = (dur.avg || 0) > ENV.SLO_AVG_MS;
    const errorKo = errRate > ENV.SLO_ERROR_RATE;
    return {
      endpoint: ep,
      requests: reqs.count || 0,
      avg: dur.avg,
      p95: dur['p(95)'],
      max: dur.max,
      errRate,
      latencyKo,
      errorKo,
    };
  }).filter((r) => r.requests > 0);
}

function markdown(rows, data) {
  const lines = [];
  lines.push('# Resultado por endpoint x SLO');
  lines.push('');
  lines.push(`SLO: latência média <= ${ENV.SLO_AVG_MS} ms e erros da aplicação (5xx) <= ${ENV.SLO_ERROR_RATE * 100}%`);
  lines.push(`Execução: ${new Date().toISOString()} | BASE_URL: ${ENV.BASE_URL} | cenário: ${ENV.SCENARIO}`);
  lines.push('');
  lines.push('| Endpoint | Requests | Média (ms) | p95 (ms) | Máx (ms) | Erros app | Situação |');
  lines.push('|---|---:|---:|---:|---:|---:|---|');
  for (const r of rows) {
    const status = r.latencyKo || r.errorKo
      ? `❌ ${[r.latencyKo ? 'latência' : null, r.errorKo ? 'erros' : null].filter(Boolean).join(' + ')}`
      : '✅ OK';
    lines.push(`| ${r.endpoint} | ${r.requests} | ${fmt(r.avg)} | ${fmt(r.p95)} | ${fmt(r.max)} | ${fmt(r.errRate * 100, 2)}% | ${status} |`);
  }
  const total = data.metrics.http_reqs?.values?.count;
  lines.push('');
  lines.push(`Total de requests: ${total}`);
  return lines.join('\n') + '\n';
}

function terminal(rows, data) {
  const pad = (s, n) => String(s).padEnd(n);
  const lpad = (s, n) => String(s).padStart(n);
  const out = [];
  out.push('');
  out.push('================= RESULTADO POR ENDPOINT x SLO =================');
  out.push(`${pad('Endpoint', 24)}${lpad('Reqs', 7)}${lpad('Média', 10)}${lpad('p95', 10)}${lpad('Erros', 9)}  Situação`);
  for (const r of rows) {
    const status = r.latencyKo || r.errorKo
      ? `FORA DO SLO (${[r.latencyKo ? 'latência' : null, r.errorKo ? 'erros' : null].filter(Boolean).join(' + ')})`
      : 'ok';
    out.push(`${pad(r.endpoint, 24)}${lpad(r.requests, 7)}${lpad(fmt(r.avg) + 'ms', 10)}${lpad(fmt(r.p95) + 'ms', 10)}${lpad(fmt(r.errRate * 100, 2) + '%', 9)}  ${status}`);
  }
  out.push('');
  out.push('--- Thresholds ---');
  const names = Object.keys(data.metrics).sort();
  for (const name of names) {
    const metric = data.metrics[name];
    if (!metric.thresholds) continue;
    if (name.startsWith('http_reqs{')) continue;
    for (const [expr, res] of Object.entries(metric.thresholds)) {
      out.push(`${res.ok ? '  ✓' : '  ✗'} ${name}: ${expr}`);
    }
  }
  const c = data.metrics.checks?.values;
  out.push('');
  out.push(`checks: ${fmt((c?.rate || 0) * 100, 2)}% (${c?.passes} ok / ${c?.fails} falhas)`);
  out.push(`http_reqs: ${data.metrics.http_reqs?.values?.count} | iterações: ${data.metrics.iterations?.values?.count}`);
  out.push(`usuários cadastrados: ${data.metrics.users_registered?.values?.count || 0} | pedidos criados: ${data.metrics.orders_created?.values?.count || 0} | produtos criados: ${data.metrics.products_created?.values?.count || 0}`);
  out.push('');
  return out.join('\n');
}

export function buildSummary(data) {
  const rows = endpointRows(data);
  return {
    stdout: terminal(rows, data),
    'reports/summary.json': JSON.stringify(data, null, 2),
    'reports/endpoints-slo.md': markdown(rows, data),
  };
}
