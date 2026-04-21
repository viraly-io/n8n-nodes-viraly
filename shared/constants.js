/**
 * Shared constants for all Viraly integration platforms (Zapier, Make, n8n).
 *
 * Changes here propagate to every integration automatically.
 */

const API_BASE = 'https://api.viraly.io';
const APP_BASE = 'https://app.viraly.io';

/** OAuth scopes requested by integrations. */
const OAUTH_SCOPES = [
  'posts:read',
  'posts:write',
  'channels:read',
  'analytics:read',
  'biolinks:read',
  'subscribers:read',
  'workspace:read',
  'social_sets:read',
  'media:write',
];

const OAUTH_SCOPE_STRING = OAUTH_SCOPES.join(' ');

/**
 * PostStatus enum values — matches the C# PostStatus enum.
 * The API serializes these as strings (JsonStringEnumConverter).
 */
const PostStatus = {
  Draft: 'Draft',
  PendingApproval: 'PendingApproval',
  Scheduled: 'Scheduled',
  ProcessingEnqueued: 'ProcessingEnqueued',
  Processing: 'Processing',
  Processed: 'Processed',
  ProcessingFailed: 'ProcessingFailed',
  PublishingEnqueued: 'PublishingEnqueued',
  Publishing: 'Publishing',
  Published: 'Published',
  PublishFailed: 'PublishFailed',
};

module.exports = {
  API_BASE,
  APP_BASE,
  OAUTH_SCOPES,
  OAUTH_SCOPE_STRING,
  PostStatus,
};
