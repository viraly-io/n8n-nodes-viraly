import { INodeProperties } from 'n8n-workflow';
import { returnRawBody } from '../helpers';

const showForChannel = { resource: ['channel'] };

export const channelOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showForChannel },
		options: [
			{
				name: 'Get',
				value: 'get',
				description: 'Fetch a channel by ID',
				action: 'Get a channel',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/platforms/channels/{{$parameter.channelId}}',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'List',
				value: 'list',
				description: 'List all channels (optionally filtered by social set)',
				action: 'List channels',
				routing: {
					request: {
						method: 'GET',
						url: '/api/platforms/channels',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
		],
		default: 'list',
	},
];

export const channelFields: INodeProperties[] = [
	// ---------------- get (by ID) -----------------------------------------------------
	{
		displayName: 'Channel ID',
		name: 'channelId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of the Viraly channel',
		displayOptions: { show: { resource: ['channel'], operation: ['get'] } },
	},

	// ---------------- list (optional social set filter) -------------------------------
	{
		displayName: 'Social Set Name or ID',
		name: 'socialSetId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'listSocialSets' },
		default: '',
		description:
			'Only return channels that belong to this social set. Leave empty to list all channels. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { resource: ['channel'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'socialSetId' } },
	},
];
