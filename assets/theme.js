(function () {
  var KEY = 'waniwave-theme';
  var root = document.documentElement;

  function getTheme() {
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return 'dark';
  }

  function applyTheme(theme) {
    if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.setAttribute('data-theme', 'dark');
    }
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      var isLight = theme === 'light';
      b.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      b.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      b.textContent = isLight ? 'LIGHT' : 'DARK';
    }
  }

  var initial = getTheme();
  if (initial === 'light') {
    root.setAttribute('data-theme', 'light');
  } else {
    root.setAttribute('data-theme', 'dark');
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(getTheme());
    var btns = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        try { localStorage.setItem(KEY, next); } catch (e) {}
        applyTheme(next);
      });
    }
  });
})();
