import { INodeProperties } from 'n8n-workflow';
import { buildCreatePostBody, normalizePostListDates, returnRawBody } from '../helpers';

const showForPost = { resource: ['post'] };

export const postOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showForPost },
		options: [
			{
				name: 'Create',
				value: 'create',
				description: 'Schedule, draft, or publish a post',
				action: 'Create a post',
				routing: {
					request: {
						method: 'POST',
						url: '/api/platforms/posts',
					},
					send: { preSend: [buildCreatePostBody] },
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Update an existing post',
				action: 'Update a post',
				routing: {
					request: {
						method: 'PUT',
						url: '=/api/platforms/posts/{{$parameter.postId}}',
					},
					send: { preSend: [buildCreatePostBody] },
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'Get',
				value: 'get',
				description: 'Fetch a post by ID',
				action: 'Get a post',
				routing: {
					request: {
						method: 'GET',
						url: '=/api/platforms/posts/{{$parameter.postId}}',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'List',
				value: 'list',
				description: 'List posts matching filters',
				action: 'List posts',
				routing: {
					request: {
						method: 'GET',
						url: '/api/platforms/posts',
					},
					send: { preSend: [normalizePostListDates] },
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'Publish Now',
				value: 'publish',
				description: 'Immediately publish a scheduled or draft post',
				action: 'Publish a post',
				routing: {
					request: {
						method: 'POST',
						url: '=/api/platforms/posts/{{$parameter.postId}}/publish',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				description: 'Delete a post',
				action: 'Delete a post',
				routing: {
					request: {
						method: 'DELETE',
						url: '=/api/platforms/posts/{{$parameter.postId}}',
					},
					output: { postReceive: [returnRawBody] },
				},
			},
		],
		default: 'create',
	},
];

const showForCreateOrUpdate = {
	resource: ['post'],
	operation: ['create', 'update'],
};

const showForByIdOps = {
	resource: ['post'],
	operation: ['update', 'get', 'publish', 'delete'],
};

export const postFields: INodeProperties[] = [
	// --------------------- post ID (update / get / publish / delete) ---------------------
	{
		displayName: 'Post ID',
		name: 'postId',
		type: 'string',
		required: true,
		default: '',
		description: 'The ID of the Viraly post',
		displayOptions: { show: showForByIdOps },
	},

	// --------------------- create & update shared body fields -----------------------------
	{
		displayName: 'Social Set Name or ID',
		name: 'socialSetId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'listSocialSets' },
		default: '',
		description:
			'Pick a social set to scope the channels dropdown below. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: showForCreateOrUpdate },
	},
	{
		displayName: 'Channel Name or ID',
		name: 'channelId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'listChannels', loadOptionsDependsOn: ['socialSetId'] },
		default: '',
		required: true,
		description:
			'The social channel to post to. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'channelId' } },
	},
	{
		displayName: 'Caption',
		name: 'caption',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		required: true,
		description: 'The post caption or text content',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'caption' } },
	},
	{
		displayName: 'Schedule Action',
		name: 'scheduleAction',
		type: 'options',
		options: [
			{ name: 'Save as Draft', value: 'SaveDraft' },
			{ name: 'Publish Now', value: 'PublishNow' },
			{ name: 'Schedule for Later', value: 'Schedule' },
		],
		default: 'Schedule',
		required: true,
		description: 'What to do with the post once created',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'scheduleAction' } },
	},
	{
		displayName: 'Scheduled At',
		name: 'scheduledAt',
		type: 'dateTime',
		default: '',
		description: 'When to publish the post (required when Schedule Action is "Schedule for Later")',
		displayOptions: {
			show: {
				resource: ['post'],
				operation: ['create', 'update'],
				scheduleAction: ['Schedule'],
			},
		},
		routing: { send: { type: 'body', property: 'scheduledAt' } },
	},
	{
		displayName: 'Timezone',
		name: 'timezone',
		type: 'string',
		default: 'UTC',
		description: 'IANA timezone identifier, e.g. America/New_York',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'timezone' } },
	},
	{
		displayName: 'Post Type',
		name: 'postType',
		type: 'options',
		options: [
			{ name: 'Default (Feed, or Keep Current on Update)', value: '' },
			{ name: 'Feed', value: 'Feed' },
			{ name: 'Reel (Facebook/Instagram)', value: 'Reel' },
			{ name: 'Short (YouTube)', value: 'Short' },
			{ name: 'Story (Facebook/Instagram)', value: 'Story' },
		],
		default: '',
		description:
			'Placement of the post. Reels and Stories are supported on Facebook and Instagram, Shorts on YouTube; other platforms are feed only. The default creates a feed post and keeps the existing placement when updating.',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'postType' } },
	},
	{
		displayName: 'Pinterest Board ID',
		name: 'boardId',
		type: 'string',
		default: '',
		description: 'Required only for Pinterest channels — the board to pin to',
		displayOptions: { show: showForCreateOrUpdate },
		routing: { send: { type: 'body', property: 'boardId' } },
	},

	// --------------------- list filters ---------------------------------------------------
	{
		displayName: 'Social Set Name or ID',
		name: 'socialSetId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'listSocialSets' },
		default: '',
		required: true,
		description:
			'The social set to list posts from. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { resource: ['post'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'socialSetId' } },
	},
	{
		displayName: 'Post Status',
		name: 'postStatus',
		type: 'options',
		options: [
			{ name: 'Draft', value: 'Draft' },
			{ name: 'Pending Approval', value: 'PendingApproval' },
			{ name: 'Processing Failed', value: 'ProcessingFailed' },
			{ name: 'Publish Failed', value: 'PublishFailed' },
			{ name: 'Published', value: 'Published' },
			{ name: 'Scheduled', value: 'Scheduled' },
		],
		default: 'Published',
		description: 'Only return posts in this status',
		displayOptions: { show: { resource: ['post'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'postStatus' } },
	},
	{
		displayName: 'Start Date',
		name: 'startDate',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'YYYY-MM-DD',
		description: 'Only return posts with scheduledAt on or after this date',
		displayOptions: { show: { resource: ['post'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'startDate' } },
	},
	{
		displayName: 'End Date',
		name: 'endDate',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'YYYY-MM-DD',
		description: 'Only return posts with scheduledAt on or before this date',
		displayOptions: { show: { resource: ['post'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'endDate' } },
	},
	{
		displayName: 'Timezone Offset',
		name: 'timezoneOffset',
		type: 'number',
		default: 0,
		description: 'Minutes offset from UTC for date filtering (0 = UTC)',
		displayOptions: { show: { resource: ['post'], operation: ['list'] } },
		routing: { send: { type: 'query', property: 'timezoneOffset' } },
	},
];
