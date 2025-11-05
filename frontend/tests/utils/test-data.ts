// Test data utilities for generating test scenarios

export const USERS = ['eric', 'sid', 'utkarsh', 'farid'];

export const MERCHANTS = ['topaz', 'top_guinee', 'diwalgui'];

export const AGENTS = [
  'conakry',
  'kindia',
  'boke',
  'labe',
  'mamou',
  'faranah',
  'kankan',
  'nzerekore'
];

export const PROVINCES = [
  'Conakry',
  'Kindia',
  'Boké',
  'Labé',
  'Mamou',
  'Faranah',
  'Kankan',
  'Nzérékoré'
];

export function randomUser(): string {
  return `users:${USERS[Math.floor(Math.random() * USERS.length)]}`;
}

export function randomMerchant(): string {
  return `merchants:${MERCHANTS[Math.floor(Math.random() * MERCHANTS.length)]}`;
}

export function randomAgent(): string {
  return `agents:${AGENTS[Math.floor(Math.random() * AGENTS.length)]}`;
}

export function randomProvince(): string {
  return PROVINCES[Math.floor(Math.random() * PROVINCES.length)];
}

export function randomAmount(min: number = 1000, max: number = 100000): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function getTwoRandomUsers(): [string, string] {
  const users = [...USERS];
  const sender = users[Math.floor(Math.random() * users.length)];
  const recipientUsers = users.filter(u => u !== sender);
  const recipient = recipientUsers[Math.floor(Math.random() * recipientUsers.length)];
  return [`users:${sender}`, `users:${recipient}`];
}
