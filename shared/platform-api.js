/**
 * Reusable helpers for the Viraly Platform API.
 *
 * These helpers accept a `requestFn` callback instead of depending on
 * any specific HTTP client (Zapier's z.request, Make's fetch, etc.).
 *
 * The callback signature is:
 *   requestFn(method, path, options?) → Promise<responseBody>
 *
 * Each integration adapter creates its own requestFn wrapper.
 * See zapier/lib/request.js for the Zapier implementation.
 */

/**
 * Looks up a channel's platform type by its ID.
 *
 * @param {Function} requestFn - Platform-agnostic HTTP request function.
 * @param {string}   channelId - The channel ID to look up.
 * @returns {Promise<string|null>} The channel type (e.g. 'Facebook') or null.
 */
const getChannelType = async (requestFn, channelId) => {
  const channels = await requestFn('GET', '/api/platforms/channels');
  const channel = channels.find((ch) => ch.id === channelId);
  return channel ? channel.type : null;
};

module.exports = { getChannelType };
