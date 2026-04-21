import {
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
	Icon,
} from 'n8n-workflow';

/**
 * Viraly OAuth 2.0 credential for n8n.
 *
 * Uses Authorization Code with PKCE. Viraly's OAuth provider is the same
 * endpoint used by Zapier, Make, and Pabbly integrations — PKCE is
 * negotiated transparently by n8n core when `grantType: 'pkce'` is set.
 *
 * Client ID and Client Secret are baked in as hidden fields so users never
 * have to configure them manually. This is safe because PKCE is enabled —
 * the S256 code-verifier is what actually proves possession at the token
 * exchange, not the baked secret. This matches how every shared-OAuth-client
 * n8n community node (Linear, Notion, etc.) ships.
 *
 * The test request calls GET /api/platforms/workspace which returns the
 * workspace name + plan tier, validating both the access token and the
 * workspace:read scope in a single probe.
 */

const VIRALY_OAUTH_SCOPES = [
	'posts:read',
	'posts:write',
	'channels:read',
	'analytics:read',
	'biolinks:read',
	'subscribers:read',
	'workspace:read',
	'social_sets:read',
	'media:write',
].join(' ');

const VIRALY_CLIENT_ID = 'n8n_viraly_prod';

// Baked-in client secret. Safe to ship publicly because PKCE negotiates the
// actual proof-of-possession via code_verifier at token exchange. The hash of
// this value lives in the OAuthClients table (see
// viraly-api/Viraly.Database/Migrations/*_SeedN8nOAuthClient.cs).
const VIRALY_CLIENT_SECRET = '76c7ff9ed8eee9ca572b95617065ee18f210402cf0ad8cc6877390ae148e3905';

export class ViralyOAuth2Api implements ICredentialType {
	name = 'viralyOAuth2Api';

	displayName = 'Viraly OAuth2 API';

	extends = ['oAuth2Api'];

	icon: Icon = 'file:viraly.svg';

	properties: INodeProperties[] = [
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'pkce',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: 'https://app.viraly.io/oauth/authorize',
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: 'https://api.viraly.io/api/oauth/token',
		},
		{
			displayName: 'Client ID',
			name: 'clientId',
			type: 'hidden',
			default: VIRALY_CLIENT_ID,
		},
		{
			displayName: 'Client Secret',
			name: 'clientSecret',
			type: 'hidden',
			typeOptions: { password: true },
			default: VIRALY_CLIENT_SECRET,
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: VIRALY_OAUTH_SCOPES,
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'body',
		},
	];

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://api.viraly.io',
			url: '/api/platforms/workspace',
			method: 'GET',
		},
	};
}
