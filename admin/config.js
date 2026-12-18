// GBM Console settings. Nothing secret lives here.
// The GitHub key is pasted into the console and kept only in that
// browser (localStorage, keys starting with "gbmfamily.").
window.GBM_CONSOLE_CONFIG = {
  owner: 'gbmfamily',          // GitHub account that owns the repository
  repo: 'gbm-website',         // repository name
  branch: 'main',              // branch GitHub Pages builds from
  siteUrl: 'https://gbmfamily.org',
  storagePrefix: 'gbmfamily.', // different from the GBMSF console ("gbmsf.")
  uploadDir: 'assets/img/uploads',
  // Update files made by tools/make-update.js (Console → Updates)
  updateFormat: 'gbm-update',
  updateExtension: '.gbm',
  // Files the console edits. An update never replaces an existing one
  // of these unless the owner ticks it. Keep in step with tools/make-update.js.
  contentPaths: [/^_data\/(home|about|settings|leadership|weekly_schedule|calendar)\.json$/, /^_(assemblies|fellowships|programmes|posts|people)\//, /^assets\/img\/uploads\//]
};
