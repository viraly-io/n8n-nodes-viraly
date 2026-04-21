import { INodeType, INodeTypeDescription } from 'n8n-workflow';

import { postFields, postOperations } from './descriptions/PostDescription';
import { channelFields, channelOperations } from './descriptions/ChannelDescription';
import { socialSetFields, socialSetOperations } from './descriptions/SocialSetDescription';
import { subscriberFields, subscriberOperations } from './descriptions/SubscriberDescription';
import { listBioLinks, listChannels, listSocialSets } from './helpers';

/**
 * Viraly — main action/search node.
 *
 * Declarative-style: every operation's HTTP request is expressed through
 * `routing.request` on the property descriptions. No `execute()` method is
 * needed — n8n core dispatches each operation via its routing config.
 *
 * Platform-specific PostConfig building is handled server-side by Viraly's
 * `IntegrationPostConfigBuilderService`. The node sends only the simplified
 * `{channelId, caption, scheduledAt, ...}` payload and the API materialises
 * the correct Facebook / Instagram / Twitter / ... config for you.
 */
export class Viraly implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Viraly',
		name: 'viraly',
		icon: 'file:viraly.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Schedule, publish, and manage social media posts via Viraly',
		defaults: { name: 'Viraly' },
		inputs: ['main'],
		outputs: ['main'],
		credentials: [{ name: 'viralyOAuth2Api', required: true }],
		requestDefaults: {
			baseURL: 'https://api.viraly.io',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Post', value: 'post' },
					{ name: 'Channel', value: 'channel' },
					{ name: 'Social Set', value: 'socialSet' },
					{ name: 'Subscriber', value: 'subscriber' },
				],
				default: 'post',
			},

			...postOperations,
			...postFields,

			...channelOperations,
			...channelFields,

			...socialSetOperations,
			...socialSetFields,

			...subscriberOperations,
			...subscriberFields,
		],
	};

	methods = {
		loadOptions: {
			listSocialSets,
			listChannels,
			listBioLinks,
		},
	};
}
