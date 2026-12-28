// Turns titles into page names, and gives each item a stable ID for saved progress.
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const withSlugs = (list, prefix) => list.map((x, i) => {
  const slug = slugify(x.title);
  return { number: i + 1, slug, id: prefix + ':' + slug, ...x };
});
module.exports = { slugify, withSlugs };
