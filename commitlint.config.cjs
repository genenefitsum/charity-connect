/**
 * Conventional Commits, enforced by the commit-msg hook.
 * Scope is the module id from the design chapter, e.g. feat(FM-10): ... (FR-104)
 * See docs/conventions.md.
 */
module.exports = {
  extends: ['@commitlint/config-conventional'],
};
