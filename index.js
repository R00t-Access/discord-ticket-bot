'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, Events, Partials } = require('discord.js');
const { TicketStore } = require('./utils/ticketStore');
const { loadConfig, parseColor } = require('./utils/config');
const ticketCmd = require('./commands/ticket');

const token = process.env.DISCORD_TOKEN;
if (!token) {
  console.error('Missing DISCORD_TOKEN. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const config = loadConfig(__dirname);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel],
});

client.rootDir = __dirname;
client.config = config;
client.embedColor = parseColor(config.embedColor, 0x5865f2);
client.commands = new Collection();
client.tickets = new TicketStore(path.join(__dirname, 'data', 'tickets.json'));

const commandsPath = path.join(__dirname, 'commands');
for (const file of fs.readdirSync(commandsPath).filter((f) => f.endsWith('.js'))) {
  const command = require(path.join(commandsPath, file));
  if (command.data && command.execute) client.commands.set(command.data.name, command);
}

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;
      await command.execute(interaction);
      return;
    }
    if (interaction.isButton()) {
      const parts = interaction.customId.split(':');
      if (parts[0] !== 'ticket') return;
      if (parts[1] === 'open') {
        await ticketCmd.openTicket(interaction);
        return;
      }
      const ticketId = parts[2];
      const ticket = client.tickets.get(ticketId);
      if (!ticket || ticket.status !== 'open') {
        return interaction.reply({ content: 'This ticket is no longer open.', ephemeral: true });
      }
      if (!ticketCmd.isStaff(interaction.member, config)) {
        return interaction.reply({ content: config.messages?.notStaff || 'Only staff can do that.', ephemeral: true });
      }
      if (parts[1] === 'claim') {
        client.tickets.claim(ticketId, interaction.user.id);
        const msg = (config.messages?.claimed || 'Ticket claimed by {user}.').replace(
          '{user}',
          `<@${interaction.user.id}>`,
        );
        return interaction.reply({ content: msg });
      }
      if (parts[1] === 'close') {
        await ticketCmd.closeTicketChannel(client, interaction, ticket);
      }
    }
  } catch (err) {
    console.error(err);
    const payload = { content: 'Something went wrong.', ephemeral: true };
    if (interaction.replied || interaction.deferred) await interaction.followUp(payload).catch(() => {});
    else await interaction.reply(payload).catch(() => {});
  }
});

client.login(token);
