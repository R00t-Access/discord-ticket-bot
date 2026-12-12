'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  createEmptyStore,
  createTicket,
  findOpenByUser,
  claimTicket,
  closeTicket,
  getTicketByChannel,
} = require('../utils/ticketStore');

describe('ticketStore', () => {
  it('creates and finds open tickets by user', () => {
    const store = createEmptyStore();
    createTicket(store, {
      id: 't1',
      guildId: 'g1',
      channelId: 'c1',
      userId: 'u1',
      status: 'open',
      createdAt: 1,
    });
    assert.equal(findOpenByUser(store, 'g1', 'u1').id, 't1');
    assert.equal(findOpenByUser(store, 'g1', 'u2'), undefined);
  });

  it('claims and closes', () => {
    const store = createEmptyStore();
    createTicket(store, { id: 't1', guildId: 'g', channelId: 'c', userId: 'u', status: 'open', createdAt: 1 });
    assert.equal(claimTicket(store, 't1', 'staff1').claimedBy, 'staff1');
    assert.equal(closeTicket(store, 't1', 'staff1').status, 'closed');
    assert.equal(findOpenByUser(store, 'g', 'u'), undefined);
  });

  it('looks up by channel', () => {
    const store = createEmptyStore();
    createTicket(store, { id: 't1', guildId: 'g', channelId: 'c9', userId: 'u', status: 'open', createdAt: 1 });
    assert.equal(getTicketByChannel(store, 'c9').id, 't1');
  });
});
