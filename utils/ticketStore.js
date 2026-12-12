'use strict';

const fs = require('fs');
const path = require('path');

function createEmptyStore() {
  return { tickets: {} };
}

function load(filePath) {
  try {
    if (!fs.existsSync(filePath)) return createEmptyStore();
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return createEmptyStore();
  }
}

function save(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function findOpenByUser(store, guildId, userId) {
  return Object.values(store.tickets).find(
    (t) => t.guildId === guildId && t.userId === userId && t.status === 'open',
  );
}

function createTicket(store, ticket) {
  store.tickets[ticket.id] = ticket;
  return ticket;
}

function getTicket(store, id) {
  return store.tickets[id] || null;
}

function getTicketByChannel(store, channelId) {
  return Object.values(store.tickets).find((t) => t.channelId === channelId) || null;
}

function claimTicket(store, id, staffId) {
  const t = store.tickets[id];
  if (!t || t.status !== 'open') return null;
  t.claimedBy = staffId;
  t.claimedAt = Date.now();
  return t;
}

function closeTicket(store, id, closedBy) {
  const t = store.tickets[id];
  if (!t || t.status !== 'open') return null;
  t.status = 'closed';
  t.closedBy = closedBy;
  t.closedAt = Date.now();
  return t;
}

class TicketStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = load(filePath);
  }
  persist() { save(this.filePath, this.data); }
  findOpenByUser(guildId, userId) { return findOpenByUser(this.data, guildId, userId); }
  create(ticket) { const t = createTicket(this.data, ticket); this.persist(); return t; }
  get(id) { return getTicket(this.data, id); }
  byChannel(channelId) { return getTicketByChannel(this.data, channelId); }
  claim(id, staffId) { const t = claimTicket(this.data, id, staffId); if (t) this.persist(); return t; }
  close(id, closedBy) { const t = closeTicket(this.data, id, closedBy); if (t) this.persist(); return t; }
}

module.exports = {
  TicketStore,
  createEmptyStore,
  findOpenByUser,
  createTicket,
  getTicket,
  getTicketByChannel,
  claimTicket,
  closeTicket,
};
