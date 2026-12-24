/* WD Insurance Agency: site behaviour (no framework, no build step) */
(function () {
  'use strict';

  var cfg = window.WD_CONFIG || {};
  var WHATSAPP = cfg.whatsappNumber || '254740899012';

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- Mobile menu ---------- */
  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  if (header && toggle) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('is-open')) {
        header.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ---------- Product filter (products.html) ---------- */
  var filterButtons = document.querySelectorAll('[data-filter]');
  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var wanted = btn.getAttribute('data-filter');
      filterButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      document.querySelectorAll('[data-category]').forEach(function (card) {
        card.hidden = !(wanted === 'all' || card.getAttribute('data-category') === wanted);
      });
    });
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) {
      // stagger siblings a little so rows appear one after another
      var index = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = Math.min(index, 4) * 90 + 'ms';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Quote forms ---------- */
  var MOTOR_COVER = /^(motor|boda|matatu)/i;

  function normalisePhone(value) {
    var digits = value.replace(/[\s\-().]/g, '');
    var m = digits.match(/^(?:\+?254|0)([17]\d{8})$/);
    return m ? '254' + m[1] : null;
  }

  function makeReference() {
    var alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var bytes = new Uint8Array(6);
    (window.crypto || window.msCrypto).getRandomValues(bytes);
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += alphabet[bytes[i] % alphabet.length];
    return 'WD-' + out;
  }

  function collect(form) {
    var get = function (name) {
      var el = form.elements[name];
      return el ? String(el.value || '').trim() : '';
    };
    return {
      fullName: get('fullName'),
      phone: get('phone'),
      cover: get('cover'),
      logbook: get('logbook'),
      nationalId: get('nationalId'),
      kraPin: get('kraPin').toUpperCase(),
      message: get('message'),
      consent: !!(form.elements.consent && form.elements.consent.checked)
    };
  }

  function validate(form, d) {
    var errors = {};
    var isMotor = MOTOR_COVER.test(d.cover);

    if (form.elements.fullName && d.fullName.length < 2) errors.fullName = 'Please enter your full name.';
    if (!normalisePhone(d.phone)) errors.phone = 'Enter a Kenyan mobile number, e.g. 0740 899 012.';
    if (form.elements.cover && !d.cover) errors.cover = 'Please choose a cover.';

    if (isMotor && !/^[A-Za-z0-9 \-]{5,20}$/.test(d.logbook)) {
      errors.logbook = 'Enter the logbook ID or vehicle registration, e.g. KDG 123A.';
    } else if (d.logbook && !/^[A-Za-z0-9 \-]{5,20}$/.test(d.logbook)) {
      errors.logbook = 'Use letters and numbers only, e.g. KDG 123A.';
    }

    if (isMotor && !/^\d{7,8}$/.test(d.nationalId)) {
      errors.nationalId = 'Enter your national ID number (7 or 8 digits).';
    } else if (d.nationalId && !/^\d{7,8}$/.test(d.nationalId)) {
      errors.nationalId = 'A national ID number has 7 or 8 digits.';
    }

    if (d.kraPin && !/^[AP]\d{9}[A-Z]$/.test(d.kraPin)) {
      errors.kraPin = 'A KRA PIN looks like A123456789B. You can leave this blank.';
    }
    if (d.message.length > 1000) errors.message = 'Please keep your message under 1,000 characters.';
    if (!d.consent) errors.consent = 'Please tick the box so we can use your details for your quote.';
    return errors;
  }

  function showErrors(form, errors) {
    var first = null;
    Array.prototype.forEach.call(form.querySelectorAll('[data-field]'), function (wrap) {
      var name = wrap.getAttribute('data-field');
      var input = form.elements[name];
      var out = wrap.querySelector('.field-error');
      if (!input || !out) return;
      var msg = errors[name] || '';
      out.textContent = msg;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) {
        input.setAttribute('aria-describedby', out.id);
        if (!first) first = input;
      } else {
        input.removeAttribute('aria-describedby');
      }
    });
    return first;
  }

  var clientPromise = null;
  function getSupabase() {
    if (!clientPromise) {
      clientPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm').then(function (mod) {
        return mod.createClient(cfg.supabase.url, cfg.supabase.anonKey);
      });
    }
    return clientPromise;
  }

  function saveQuote(d, reference) {
    var s = cfg.supabase || {};
    if (!s.url || !s.anonKey) {
      console.warn('[WD] Supabase is not set up yet, so this quote request was validated but NOT stored. See README.md, step 3.');
      return Promise.resolve();
    }
    return getSupabase().then(function (client) {
      return client.from('quote_requests').insert({
        reference: reference,
        full_name: d.fullName || null,
        phone: normalisePhone(d.phone),
        cover_type: d.cover,
        logbook_id: d.logbook || null,
        national_id: d.nationalId || null,
        kra_pin: d.kraPin || null,
        message: d.message || null,
        consent: true,
        source_page: location.pathname
      });
    }).then(function (res) {
      if (res && res.error) throw res.error;
    });
  }

  function whatsappLink(d, reference) {
    // Sensitive details (national ID, KRA PIN, logbook) are never put in this link.
    var lines = ["Hello WD Insurance Agency, I'd like a quote."];
    if (d.fullName) lines.push('Name: ' + d.fullName);
    lines.push('Cover: ' + d.cover);
    lines.push('Reference: ' + reference);
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function initQuoteForm(form) {
    var status = form.querySelector('[data-status]');
    var button = form.querySelector('button[type="submit"]');
    var success = document.getElementById(form.getAttribute('data-success'));

    // Preselect the cover from ?cover=... (links from the products page)
    var wantedCover = new URLSearchParams(location.search).get('cover');
    if (wantedCover && form.elements.cover && form.elements.cover.tagName === 'SELECT') {
      Array.prototype.forEach.call(form.elements.cover.options, function (o) {
        if (o.value === wantedCover) form.elements.cover.value = wantedCover;
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.elements.website && form.elements.website.value) return; // spam trap

      var d = collect(form);
      var errors = validate(form, d);
      var firstBad = showErrors(form, errors);
      if (firstBad) {
        status.textContent = 'Please fix the highlighted fields.';
        firstBad.focus();
        return;
      }
      status.textContent = '';
      button.disabled = true;
      var originalLabel = button.textContent;
      button.textContent = 'Sending…';

      var reference = makeReference();
      saveQuote(d, reference).then(function () {
        var link = whatsappLink(d, reference);
        if (success) {
          success.querySelector('[data-ref]').textContent = reference;
          success.querySelector('[data-wa-link]').setAttribute('href', link);
          var nameEl = success.querySelector('[data-name]');
          if (nameEl) nameEl.textContent = d.fullName ? ', ' + d.fullName.split(' ')[0] : '';
          form.hidden = true;
          success.hidden = false;
          var heading = success.querySelector('h3');
          if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus(); }
        }
        setTimeout(function () { window.location.href = link; }, 2500);
      }).catch(function (err) {
        console.error(err);
        button.disabled = false;
        button.textContent = originalLabel;
        status.textContent = 'Sorry, we could not send your details just now. Please message us on WhatsApp or call 0740 899 012.';
      });
    });
  }

  document.querySelectorAll('form[data-quote-form]').forEach(initQuoteForm);
})();
