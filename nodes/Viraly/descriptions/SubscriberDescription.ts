import { INodeProperties } from 'n8n-workflow';
import { returnRawBody } from '../helpers';

const showForSubscriber = { resource: ['subscriber'] };

export const subscriberOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showForSubscriber },
		options: [
			{
				name: 'List',
				value: 'list',
				description: 'List subscribers for a bio link page (paginated)',
				action: 'List bio link subscribers',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/platforms/biolinks/{{$parameter.biolinkId}}/subscribers',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
		],
		default: 'list',
	},
];

export const subscriberFields: INodeProperties[] = [
	{
		displayName: 'Bio Link ID',
		name: 'biolinkId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of the Viraly bio link page. (A dropdown will replace this field once the /api/platforms/biolinks list endpoint ships.).',
		displayOptions: { show: showForSubscriber },
	},
	{
		displayName: 'Page',
		name: 'page',
		type: 'number',
		default: 1,
		description: 'Page number (1-indexed)',
		displayOptions: { show: showForSubscriber },
		routing: { send: { type: 'query', property: 'page' } },
	},
	{
		displayName: 'Page Size',
		name: 'pageSize',
		type: 'number',
		default: 50,
		description: 'Number of subscribers to return per page (max 100)',
		displayOptions: { show: showForSubscriber },
		routing: { send: { type: 'query', property: 'pageSize' } },
	},
	{
		displayName: 'Search',
		name: 'search',
		type: 'string',
		default: '',
		description: 'Filter subscribers by name or email substring',
		displayOptions: { show: showForSubscriber },
		routing: { send: { type: 'query', property: 'search' } },
	},
];
