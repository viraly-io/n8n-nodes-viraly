// Package entry. n8n loads credentials and nodes from the `n8n` section of
// package.json, so this file exists mostly to give the TypeScript compiler a
// root file and to enable `require('n8n-nodes-viraly')` imports during tests.

export { ViralyOAuth2Api } from './credentials/ViralyOAuth2Api.credentials';
export { Viraly } from './nodes/Viraly/Viraly.node';
export { ViralyTrigger } from './nodes/ViralyTrigger/ViralyTrigger.node';
