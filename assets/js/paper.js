/* Paper story pages: build the table of contents, highlight the current section, copy BibTeX. */
(function () {
  'use strict';

  // --- Table of contents from h2/h3 in the article body ---
  var body = document.querySelector('.paper-body');
  var nav = document.getElementById('paper-toc');
  if (body && nav) {
    var heads = body.querySelectorAll('h2[id], h3[id]');
    var ul = document.createElement('ul');
    var links = [];
    Array.prototype.forEach.call(heads, function (h) {
      var li = document.createElement('li');
      li.className = 'toc-' + h.tagName.toLowerCase();
      var a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      li.appendChild(a);
      ul.appendChild(li);
      links.push({ a: a, h: h });
    });
    nav.appendChild(ul);
    if (!links.length) {
      var aside = nav.closest('.paper-toc');
      if (aside) aside.style.display = 'none';
    }

    // Scrollspy
    if ('IntersectionObserver' in window && links.length) {
      var active = null;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var hit = links.filter(function (l) { return l.h === en.target; })[0];
            if (hit && hit !== active) {
              if (active) active.a.classList.remove('is-active');
              hit.a.classList.add('is-active');
              active = hit;
            }
          }
        });
      }, { rootMargin: '0px 0px -70% 0px', threshold: 0 });
      links.forEach(function (l) { io.observe(l.h); });
    }
  }

  // --- Copy BibTeX ---
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-target]'), function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!el) return;
      var done = function () {
        var old = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i> Copied';
        setTimeout(function () { btn.innerHTML = old; }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(el.textContent).then(done);
      else {
        var r = document.createRange(); r.selectNodeContents(el);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        document.execCommand('copy'); s.removeAllRanges(); done();
      }
    });
  });
})();
