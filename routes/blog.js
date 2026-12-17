const express = require('express');
const router = express.Router();
// Newest first, whatever the order in the file
const blogPosts = require('../data/blog-posts.json').slice().sort((a, b) => new Date(b.date) - new Date(a.date));
const seoData = require('../data/seo.json');

function getSeo(path) {
  return seoData[path] || { title: 'DataHub Blog', description: '', canonical: path };
}

// Blog listing
router.get('/news-blog', (req, res) => {
  const seo = getSeo('/news-blog');
  const activePosts = blogPosts
    .filter(p => new Date(p.date) >= new Date('2024-01-01'))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  const archivedPosts = blogPosts
    .filter(p => new Date(p.date) < new Date('2024-01-01'))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  res.render('pages/blog/index', {
    title: seo.title,
    metaDescription: seo.description,
    canonicalUrl: '/news-blog',
    posts: activePosts,
    archivedPosts: archivedPosts,
    allPosts: [...activePosts, ...archivedPosts]
  });
});

// Individual blog posts
blogPosts.forEach(post => {
  router.get('/' + post.slug, (req, res) => {
    const seo = getSeo('/' + post.slug);
    res.render('pages/blog/post', {
      title: seo.title,
      metaDescription: seo.description,
      canonicalUrl: '/' + post.slug,
      post: post
    });
  });
});

module.exports = router;
