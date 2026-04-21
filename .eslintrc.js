module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    sourceType: 'module',
    ecmaVersion: 2020,
  },
  plugins: ['n8n-nodes-base'],
  extends: ['plugin:n8n-nodes-base/nodes', 'plugin:n8n-nodes-base/credentials'],
  // The following rules are aimed at nodes shipped inside n8n's own monorepo
  // where `documentationUrl` is a slug into docs.n8n.io. Community nodes either
  // omit the field or use a full external URL — both styles are fine here.
  rules: {
    'n8n-nodes-base/cred-class-field-documentation-url-missing': 'off',
    'n8n-nodes-base/cred-class-field-documentation-url-miscased': 'off',
    'n8n-nodes-base/cred-class-field-documentation-url-not-http-url': 'off',
  },
  ignorePatterns: ['dist/**', 'node_modules/**', 'shared/**', 'scripts/**', 'gulpfile.js', '.eslintrc.js'],
};
