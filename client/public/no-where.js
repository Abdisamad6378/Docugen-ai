// Browsers without :where() (Chrome < 88, Safari < 14) drop Tailwind rules that use it.
// The built CSS has plain copies of those rules that only apply under html.no-where.
try {
  document.querySelector(':where(html)');
} catch (e) {
  document.documentElement.className += ' no-where';
}
