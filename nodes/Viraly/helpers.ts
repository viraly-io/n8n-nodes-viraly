import {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	IN8nHttpFullResponse,
	IDataObject,
	NodeOperationError,
} from 'n8n-workflow';
import { DateTime } from 'luxon';

/**
 * Load the tenant's social sets as dropdown options for the `socialSetId` field.
 *
 * Used by the Post, Channel (filter), and Subscriber operations, plus the
 * Trigger node's event-filter dropdown.
 */
export async function listSocialSets(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const sets = (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
		method: 'GET',
		url: 'https://api.viraly.io/api/platforms/social-sets',
		json: true,
	})) as Array<{ id: string; name: string }>;

	return sets.map((s) => ({ name: s.name, value: s.id }));
}

/**
 * Load channels for the picked social set. If no social set is selected we
 * return all channels the tenant has access to — Viraly's Platform API
 * returns the flat list when `socialSetId` is omitted.
 */
export async function listChannels(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	const socialSetId = this.getCurrentNodeParameter('socialSetId') as string | undefined;
	const qs: IDataObject = socialSetId ? { socialSetId } : {};

	const channels = (await this.helpers.requestWithAuthentication.call(this, 'viralyOAuth2Api', {
		method: 'GET',
		url: 'https://api.viraly.io/api/platforms/channels',
		qs,
		json: true,
	})) as Array<{ id: string; name: string; type: string }>;

	return channels.map((c) => ({
		name: `${c.name} (${c.type})`,
		value: c.id,
	}));
}

/**
 * Load bio link pages as dropdown options.
 *
 * NOTE: The `/api/platforms/biolinks` list endpoint is not yet implemented.
 * Until it ships, we return an empty list and the Subscriber operations
 * fall back to a text input. Delete this stub once the endpoint is live.
 */
export async function listBioLinks(
	this: ILoadOptionsFunctions,
): Promise<INodePropertyOptions[]> {
	return [];
}

/**
 * Post-receive hook: unwrap the raw response body into n8n-shaped items.
 *
 * The Viraly Platform API returns a plain JSON array (or a single object) —
 * no `data` envelope. This helper normalises both shapes so downstream
 * `itemsLookup` expressions work.
 */
export async function returnRawBody(
	this: IExecuteSingleFunctions,
	_items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	const body = response.body;
	if (Array.isArray(body)) {
		return body.map((item) => ({ json: item as IDataObject }));
	}
	if (body && typeof body === 'object') {
		return [{ json: body as IDataObject }];
	}
	return [{ json: { result: body as unknown } as IDataObject }];
}

/**
 * Pre-send hook for post:create — assembles the Viraly simplified payload
 * and drops any optional fields the user left blank.
 */
export async function buildCreatePostBody(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const body = (requestOptions.body ?? {}) as IDataObject;

	// Remove empty optional fields so the API doesn't reject them.
	const cleaned: IDataObject = {};
	for (const [k, v] of Object.entries(body)) {
		if (v === '' || v === null || v === undefined) continue;
		cleaned[k] = v;
	}

	// If scheduleAction is not 'Schedule', scheduledAt is optional — drop if empty.
	const scheduleAction = cleaned.scheduleAction as string | undefined;
	if (scheduleAction && scheduleAction !== 'Schedule') {
		delete cleaned.scheduledAt;
	}

	// Normalise scheduledAt to a UTC ISO string ('Z' suffix). The n8n dateTime
	// picker and expression values can produce naive or offset-bearing strings,
	// which the Viraly API rejects — it expects UTC. Offset/Z values convert
	// exactly; naive wall-clock values are interpreted in the request's own
	// `timezone` field (NOT the n8n host zone, which the user can't see).
	if (cleaned.scheduledAt !== undefined) {
		const raw = String(cleaned.scheduledAt);
		const zone = typeof cleaned.timezone === 'string' && cleaned.timezone !== '' ? cleaned.timezone : 'UTC';
		let parsed = DateTime.fromISO(raw, { zone, setZone: true });
		if (!parsed.isValid) {
			// Non-ISO expression output (e.g. RFC 2822, JS Date toString) — fall
			// back to the JS parser, which always carries an explicit zone here.
			const fallback = new Date(raw);
			if (Number.isNaN(fallback.getTime())) {
				throw new NodeOperationError(
					this.getNode(),
					`"Scheduled At" is not a valid date/time: "${raw}"`,
				);
			}
			parsed = DateTime.fromJSDate(fallback);
		}
		cleaned.scheduledAt = parsed.toUTC().toJSDate().toISOString();
	}

	requestOptions.body = cleaned;
	return requestOptions;
}

/**
 * Pre-send hook for post:list — normalises the Start/End Date query params to
 * the yyyy-MM-dd format the API expects, and fails fast with a clear error for
 * missing or unparseable input (the API requires both parameters).
 */
export async function normalizePostListDates(
	this: IExecuteSingleFunctions,
	requestOptions: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const qs = (requestOptions.qs ?? {}) as IDataObject;

	for (const [property, label] of [
		['startDate', 'Start Date'],
		['endDate', 'End Date'],
	] as const) {
		const raw = qs[property];
		const value = raw === undefined || raw === null ? '' : String(raw).trim();
		if (value === '') {
			throw new NodeOperationError(
				this.getNode(),
				`"${label}" is required and must be a date in YYYY-MM-DD format`,
			);
		}

		// Already in the expected format — pass through untouched.
		if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
			qs[property] = value;
			continue;
		}

		const parsed = new Date(value);
		if (Number.isNaN(parsed.getTime())) {
			throw new NodeOperationError(
				this.getNode(),
				`"${label}" is not a valid date: "${value}". Use YYYY-MM-DD.`,
			);
		}
		qs[property] = parsed.toISOString().slice(0, 10);
	}

	requestOptions.qs = qs;
	return requestOptions;
}
