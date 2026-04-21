/**
 * Builds platform-specific PostConfig objects for the Viraly Platform API.
 *
 * The Viraly API requires a `config` object on every post that contains
 * platform-specific content options nested under the platform key
 * (e.g. `config.facebook.contentOptions.message`).
 *
 * This module is the single source of truth for building these configs.
 * It mirrors the structure used by the WordPress plugin (viraly-plugin-wp/viraly.php,
 * build_post_config method) and the React SPA post composers.
 *
 * Shared across: Zapier, Make, n8n, and any future integration.
 */

const crypto = require('crypto');

/**
 * Generates a random UUID for threaded content instances.
 * Uses Node's built-in crypto module.
 */
const uuid = () => crypto.randomUUID();

/**
 * Creates a threaded-content instance used by Twitter, Threads, Bluesky, and Mastodon.
 * These platforms support multi-post threads — even for single posts,
 * the API expects an `instances` array.
 */
const threadInstance = (captionField, caption) => ({
  id: uuid(),
  index: 0,
  systemPostType: 'TextPost',
  [captionField]: caption,
  attachmentIds: [],
});

/**
 * Builds a platform-specific PostConfig for the Viraly API.
 *
 * @param {string} channelType - The platform name (e.g. 'Facebook', 'Instagram').
 *                               Must match the ChannelType enum values from the API.
 * @param {string} caption     - The post caption/text content.
 * @param {object} [extras]    - Platform-specific extra fields (e.g. { boardId } for Pinterest).
 * @returns {object}           - The config object ready to include in a CreatePostViewModel.
 */
const buildConfig = (channelType, caption, extras = {}) => {
  const config = { channelType };

  switch (channelType) {
    case 'Facebook':
      config.facebook = {
        contentOptions: {
          postType: 'Post',
          systemPostType: 'TextPost',
          message: caption,
        },
      };
      break;

    case 'Instagram':
      config.instagram = {
        contentOptions: {
          postType: 'Post',
          systemPostType: 'ImagePost',
          caption,
        },
      };
      break;

    case 'Twitter':
      config.twitter = {
        contentOptions: {
          instances: [{ ...threadInstance('caption', caption) }],
        },
      };
      break;

    case 'LinkedIn':
      config.linkedIn = {
        contentOptions: {
          systemPostType: 'TextPost',
          commentary: caption,
        },
      };
      break;

    case 'TikTok':
      config.tikTok = {
        contentOptions: {
          systemPostType: 'Video',
          title: caption,
          privacyStatus: 'PUBLIC_TO_EVERYONE',
          comment: false,
          duet: false,
          stitch: false,
          commercialContent: false,
          promotionalContent: false,
          paidPartnership: false,
          aiGenerated: false,
          autoAddMusic: false,
          coverImageIndex: 0,
        },
      };
      break;

    case 'Pinterest':
      config.pinterest = {
        contentOptions: {
          systemPostType: 'ImagePin',
          title: caption.substring(0, 100),
          description: caption,
          boardId: extras.boardId || '',
        },
      };
      break;

    case 'YouTube':
      config.youTube = {
        contentOptions: {
          postType: 'Video',
          systemPostType: 'Video',
          title: caption.substring(0, 100),
          description: caption,
          categoryId: '22',
          privacyStatus: 'public',
          license: 'youtube',
          notifySubscribers: true,
          embeddable: true,
          madeForKids: false,
        },
      };
      break;

    case 'Threads':
      config.threads = {
        contentOptions: {
          instances: [{ ...threadInstance('message', caption) }],
        },
      };
      break;

    case 'Bluesky':
      config.bluesky = {
        contentOptions: {
          instances: [{ ...threadInstance('caption', caption) }],
        },
      };
      break;

    case 'Mastodon':
      config.mastodon = {
        contentOptions: {
          instances: [
            { ...threadInstance('caption', caption), sensitive: false },
          ],
        },
      };
      break;

    // GoogleBusiness or unknown — pass minimal config, let the API validate
    default:
      break;
  }

  return config;
};

module.exports = { buildConfig };
