/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://www.dhanavel.com/',
  generateRobotsTxt: true,
  sitemapSize: 5000,
  exclude: ['/secret-page'],
  // Search engines ignore these hints; leave them out rather than claim the pages change daily.
  changefreq: null,
  priority: null,
  additionalPaths: async (config) => [
    // await config.transform(config, '/custom-page'),
  ],
};
