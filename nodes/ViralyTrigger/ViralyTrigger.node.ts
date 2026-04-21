import {
	IDataObject,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	IPollFunctions,
	ILoadOptionsFunctions,
} from 'n8n-workflow';

const VIRALY_API = 'https://api.viraly.io';

type PollEvent = 'postPublished' | 'postScheduled' | 'postFailed' | 'newChannel' | 'newSubscriber';

const EVENT_TO_POST_STATUS: Record<Exclude<PollEvent, 'newChannel' | 'newSubscriber'>, string> = {
	postPublished: 'Published',
	postScheduled: 'Scheduled',
	postFailed: 'PublishFailed',
};

async function loadSocialSets(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const sets = (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
		method: 'GET',
		url: `${VIRALY_API}/api/platforms/social-sets`,
		json: true,
	})) as Array<{ id: string; name: string }>;
	return sets.map((s) => ({ name: s.name, value: s.id }));
}

function isoDateDaysFromNow(offsetDays: number): string {
	const d = new Date();
	d.setUTCDate(d.getUTCDate() + offsetDays);
	return d.toISOString().split('T')[0];
}

async function fetchForEvent(
	this: IPollFunctions,
	event: PollEvent,
): Promise<IDataObject[]> {
	if (event === 'newSubscriber') {
		const biolinkId = this.getNodeParameter('biolinkId') as string;
		return (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
			method: 'GET',
			url: `${VIRALY_API}/api/platforms/biolinks/${encodeURIComponent(biolinkId)}/subscribers`,
			qs: { page: 1, pageSize: 50 },
			json: true,
		})) as IDataObject[];
	}

	if (event === 'newChannel') {
		const socialSetId = this.getNodeParameter('socialSetId') as string;
		return (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
			method: 'GET',
			url: `${VIRALY_API}/api/platforms/channels`,
			qs: socialSetId ? { socialSetId } : {},
			json: true,
		})) as IDataObject[];
	}

	const socialSetId = this.getNodeParameter('socialSetId') as string;
	const postStatus = EVENT_TO_POST_STATUS[event];

	// For Published / PublishFailed, the window ends "now"; for Scheduled we look
	// 30 days into the future. Always start 30 days in the past so newly picked
	// items (backfill) are visible on the first run.
	const startDate = isoDateDaysFromNow(-30);
	const endDate = event === 'postScheduled' ? isoDateDaysFromNow(30) : isoDateDaysFromNow(0);

	return (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
		method: 'GET',
		url: `${VIRALY_API}/api/platforms/posts`,
		qs: {
			socialSetId,
			startDate,
			endDate,
			timezoneOffset: 0,
			postStatus,
		},
		json: true,
	})) as IDataObject[];
}

/**
 * Viraly Trigger — polling trigger node for Viraly events.
 *
 * Polling is chosen (rather than webhooks) because Viraly doesn't yet expose
 * a per-tenant outbound webhook endpoint for the Platform API. n8n's
 * scheduler ticks this `poll()` method every N minutes (user-configurable).
 *
 * Dedup is handled per workflow via `this.getWorkflowStaticData('node').lastSeen`.
 * We store the maximum dedup timestamp seen so far and on each poll return
 * only items strictly newer than it.
 */
export class ViralyTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Viraly Trigger',
		name: 'viralyTrigger',
		icon: 'file:viraly.svg',
		group: ['trigger'],
		version: 1,
		polling: true,
		description: 'Starts a workflow when something happens in Viraly',
		defaults: { name: 'Viraly Trigger' },
		inputs: [],
		outputs: ['main'],
		credentials: [{ name: 'viralyOAuth2Api', required: true }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				required: true,
				options: [
					{
						name: 'New Bio Link Subscriber',
						value: 'newSubscriber',
						description: 'Someone submitted the email capture form on a bio link page',
					},
					{
						name: 'New Channel',
						value: 'newChannel',
						description: 'A new social channel was connected',
					},
					{
						name: 'New Post Published',
						value: 'postPublished',
						description: 'A post was successfully published to a social platform',
					},
					{
						name: 'New Post Scheduled',
						value: 'postScheduled',
						description: 'A post was scheduled',
					},
					{
						name: 'Post Failed',
						value: 'postFailed',
						description: 'A post failed to publish',
					},
				],
				default: 'postPublished',
			},
			{
				displayName: 'Social Set Name or ID',
				name: 'socialSetId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'listSocialSets' },
				default: '',
				required: true,
				description:
					'The social set to watch. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				displayOptions: {
					show: { event: ['postPublished', 'postScheduled', 'postFailed'] },
				},
			},
			{
				displayName: 'Social Set Name or ID',
				name: 'socialSetId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'listSocialSets' },
				default: '',
				description:
					'Leave empty to watch all channels in the workspace. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				displayOptions: { show: { event: ['newChannel'] } },
			},
			{
				displayName: 'Bio Link ID',
				name: 'biolinkId',
				type: 'string',
				default: '',
				required: true,
				description:
					'The bio link page to watch for new subscribers. A dropdown will replace this field once the /api/platforms/biolinks list endpoint ships.',
				displayOptions: { show: { event: ['newSubscriber'] } },
			},
		],
	};

	methods = {
		loadOptions: {
			listSocialSets: loadSocialSets,
		},
	};

	async poll(this: IPollFunctions): Promise<INodeExecutionData[][] | null> {
		const event = this.getNodeParameter('event') as PollEvent;
		const staticData = this.getWorkflowStaticData('node');
		const lastSeen = (staticData.lastSeen as string | undefined) ?? '';

		const items = await fetchForEvent.call(this, event);
		if (!Array.isArray(items) || items.length === 0) {
			return null;
		}

		const dedupKey =
			event === 'newSubscriber' || event === 'newChannel' ? 'createdAt' : 'scheduledAt';

		const fresh = lastSeen
			? items.filter((i) => {
					const v = i[dedupKey] as string | undefined;
					return typeof v === 'string' && v > lastSeen;
				})
			: items;

		if (fresh.length === 0) {
			return null;
		}

		const maxSeen = fresh.reduce<string>((acc, i) => {
			const v = (i[dedupKey] as string | undefined) ?? '';
			return v > acc ? v : acc;
		}, lastSeen);

		staticData.lastSeen = maxSeen;

		// Emit newest-first (reverse chronological), matching the Zapier/Make behaviour.
		const sorted = [...fresh].sort((a, b) => {
			const av = (a[dedupKey] as string | undefined) ?? '';
			const bv = (b[dedupKey] as string | undefined) ?? '';
			return av < bv ? 1 : av > bv ? -1 : 0;
		});

		return [this.helpers.returnJsonArray(sorted)];
	}
}
