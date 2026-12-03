// Runs before first paint so returning visitors never see the wrong appearance.
// Mirrors useStoredMode/useStoredTheme: allowlisted values only, system preference otherwise.
(function () {
  var root = document.documentElement;
  function stored(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      return null;
    }
  }
  var mode = stored('planora:mode');
  if (mode !== 'dark' && mode !== 'light')
    mode = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.mode = mode;
  root.style.colorScheme = mode;
  root.dataset.theme = stored('planora:theme') === 'sage' ? 'sage' : 'warm';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', mode === 'dark' ? '#1b1522' : '#f8f7f3');
})();
