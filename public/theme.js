// Runs before the page is drawn, so a dark screen never flashes white.
(function () {
  var saved = null
  try { saved = localStorage.getItem('theme') } catch { /* storage is blocked */ }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', dark)
})()
