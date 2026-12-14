import { sleep } from 'k6';
import { ENV } from '../config/env.js';

// Think time: pausa aleatória que simula o usuário lendo a página
// antes da próxima ação. Sem isso, cada VU dispararia requests em loop
// sem intervalo, o que não representa um usuário real.
export function thinkTime(min = ENV.THINK_MIN, max = ENV.THINK_MAX) {
  sleep(min + Math.random() * (max - min));
}
