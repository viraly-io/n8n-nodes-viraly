import { INodeProperties } from 'n8n-workflow';
import { returnRawBody } from '../helpers';

const showForSocialSet = { resource: ['socialSet'] };

export const socialSetOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showForSocialSet },
		options: [
			{
				name: 'List',
				value: 'list',
				description: 'List all social sets in the workspace',
				action: 'List social sets',
				routing: {
					request: {
						method: 'GET',
						url: '/api/platforms/social-sets',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
		],
		default: 'list',
	},
];

export const socialSetFields: INodeProperties[] = [];
