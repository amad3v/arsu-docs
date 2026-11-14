// The theme, before anything is painted: the visitor's choice if they made
// one, else the system's. Loaded as a blocking script from <head> (a file,
// not inline, so the Content Security Policy needs no exception for it).
// ThemeToggle keeps it up to date afterwards.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch (_) {
    // Storage blocked: follow the system.
  }
  var dark =
    saved === 'dark' || (saved !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
})();
