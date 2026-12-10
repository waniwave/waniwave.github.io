(function () {
  var split = document.querySelector('.diary-split');
  var buttons = document.querySelectorAll('.diary-toggle button');
  if (!split || !buttons.length) return;
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      split.dataset.mode = b.dataset.mode;
      buttons.forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
    });
  });
})();
