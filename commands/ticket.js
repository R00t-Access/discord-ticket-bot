'use strict';

const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  OverwriteType,
} = require('discord.js');
const { parseColor } = require('../utils/config');
const { writeTranscripts } = require('../utils/transcript');
const path = require('path');

function panelEmbed(config) {
  return new EmbedBuilder()
    .setColor(parseColor(config.embedColor, 0x5865f2))
    .setTitle(config.panelTitle || 'Need help?')
    .setDescription(config.panelDescription || 'Click the button below to open a private support ticket.');
}

function panelRow(config) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('ticket:open')
      .setLabel(config.panelButtonLabel || 'Open Ticket')
      .setStyle(ButtonStyle.Primary),
  );
}

function ticketControls(ticketId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`ticket:claim:${ticketId}`).setLabel('Claim').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`ticket:close:${ticketId}`).setLabel('Close').setStyle(ButtonStyle.Danger),
  );
}

function isStaff(member, config) {
  if (!member) return false;
  if (member.permissions?.has(PermissionFlagsBits.ManageGuild)) return true;
  if (config.staffRoleId && member.roles?.cache?.has(config.staffRoleId)) return true;
  return false;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Support ticket tools')
    .addSubcommand((s) => s.setName('panel').setDescription('Post the open-ticket panel in this channel'))
    .addSubcommand((s) => s.setName('close').setDescription('Close the ticket in this channel'))
    .addSubcommand((s) =>
      s
        .setName('claim')
        .setDescription('Claim the ticket in this channel'),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  panelEmbed,
  panelRow,
  ticketControls,
  isStaff,

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const config = interaction.client.config;

    if (sub === 'panel') {
      await interaction.reply({
        embeds: [panelEmbed(config)],
        components: [panelRow(config)],
      });
      return;
    }

    const ticket = interaction.client.tickets.byChannel(interaction.channelId);
    if (!ticket || ticket.status !== 'open') {
      return interaction.reply({ content: 'This channel is not an open ticket.', ephemeral: true });
    }
    if (!isStaff(interaction.member, config)) {
      return interaction.reply({ content: config.messages?.notStaff || 'Only staff can do that.', ephemeral: true });
    }

    if (sub === 'claim') {
      interaction.client.tickets.claim(ticket.id, interaction.user.id);
      const msg = (config.messages?.claimed || 'Ticket claimed by {user}.').replace('{user}', `<@${interaction.user.id}>`);
      return interaction.reply({ content: msg });
    }

    if (sub === 'close') {
      await closeTicketChannel(interaction.client, interaction, ticket);
    }
  },
};

async function closeTicketChannel(client, interaction, ticket) {
  const config = client.config;
  await interaction.deferReply({ ephemeral: true });

  const channel = interaction.channel;
  const messages = [];
  try {
    const fetched = await channel.messages.fetch({ limit: 100 });
    for (const m of [...fetched.values()].reverse()) {
      messages.push({
        authorTag: m.author?.tag || 'unknown',
        authorId: m.author?.id || '',
        content: m.content || (m.attachments?.size ? `[attachments: ${m.attachments.size}]` : ''),
        createdAt: m.createdTimestamp,
      });
    }
  } catch (err) {
    console.error('Failed fetching ticket messages:', err.message);
  }

  writeTranscripts(
    path.join(client.rootDir, 'transcripts'),
    ticket.id,
    messages,
    { ticketId: ticket.id, userId: ticket.userId, guildName: interaction.guild?.name },
    {
      html: config.features?.transcriptHtml !== false,
      txt: config.features?.transcriptTxt !== false,
    },
  );

  client.tickets.close(ticket.id, interaction.user.id);
  await interaction.editReply({ content: config.messages?.closed || 'Ticket closed. A transcript was saved.' });

  setTimeout(() => {
    channel.delete('Ticket closed').catch((err) => console.error('Failed deleting ticket channel:', err.message));
  }, 1500);
}

module.exports.closeTicketChannel = closeTicketChannel;
module.exports.openTicket = async function openTicket(interaction) {
  const client = interaction.client;
  const config = client.config;
  const existing = client.tickets.findOpenByUser(interaction.guildId, interaction.user.id);
  if (existing) {
    const msg = (config.messages?.alreadyOpen || 'You already have an open ticket: {channel}').replace(
      '{channel}',
      `<#${existing.channelId}>`,
    );
    return interaction.reply({ content: msg, ephemeral: true });
  }

  await interaction.deferReply({ ephemeral: true });

  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const prefix = (config.ticketNamePrefix || 'ticket').slice(0, 20);
  const overwrites = [
    { id: interaction.guild.id, deny: ['ViewChannel'], type: OverwriteType.Role },
    {
      id: interaction.user.id,
      allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'AttachFiles'],
      type: OverwriteType.Member,
    },
    {
      id: interaction.client.user.id,
      allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageChannels'],
      type: OverwriteType.Member,
    },
  ];
  if (config.staffRoleId) {
    overwrites.push({
      id: config.staffRoleId,
      allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
      type: OverwriteType.Role,
    });
  }

  const channel = await interaction.guild.channels.create({
    name: `${prefix}-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 90),
    type: ChannelType.GuildText,
    parent: config.ticketCategoryId || undefined,
    permissionOverwrites: overwrites,
    topic: `Ticket ${id} for ${interaction.user.id}`,
  });

  client.tickets.create({
    id,
    guildId: interaction.guildId,
    channelId: channel.id,
    userId: interaction.user.id,
    status: 'open',
    createdAt: Date.now(),
  });

  const embed = new EmbedBuilder()
    .setColor(parseColor(config.embedColor, 0x5865f2))
    .setTitle(`Ticket ${id}`)
    .setDescription(`Hello <@${interaction.user.id}> — describe your issue and staff will help shortly.`);

  await channel.send({
    content: config.staffRoleId ? `<@&${config.staffRoleId}>` : undefined,
    embeds: [embed],
    components: [ticketControls(id)],
  });

  const msg = (config.messages?.opened || 'Ticket created: {channel}').replace('{channel}', `<#${channel.id}>`);
  return interaction.editReply({ content: msg });
};
