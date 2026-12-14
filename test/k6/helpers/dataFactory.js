// Geração dinâmica de dados para cadastros.
// E-mail (usuário) e nome (produto) não podem se repetir, então combinamos:
// id do VU + número da iteração + timestamp + UUID aleatório.

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos'];
const LAST_NAMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Costa', 'Ferreira', 'Almeida', 'Ribeiro', 'Gomes'];
const PRODUCT_TYPES = ['Mouse', 'Teclado', 'Monitor', 'Webcam', 'Headset', 'SSD', 'Cadeira', 'Luminária'];

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick(list) {
  return list[randomInt(0, list.length - 1)];
}

function uuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

export function uniqueSuffix() {
  return `${__VU}-${__ITER}-${Date.now()}-${uuid().slice(0, 8)}`;
}

export function newUser() {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const suffix = uniqueSuffix();
  return {
    name: `${first} ${last}`,
    email: `${first}.${last}.${suffix}@perf.test`.toLowerCase(),
    password: `Senha@${randomInt(100000, 999999)}`,
  };
}

export function newProduct(categoryId) {
  return {
    name: `${pick(PRODUCT_TYPES)} Perf ${uniqueSuffix()}`,
    description: 'Produto criado dinamicamente pelo teste de performance',
    categoryId,
    price: Number((randomInt(1000, 500000) / 100).toFixed(2)),
    stock: randomInt(10, 500),
  };
}
