/* =====================================================================
   O. ABAYOMI & ASSOCIATES
   Bind layer: paints the page from window.OA_CONTENT.
   Every element that carries data-oa is filled from the content object.
   Run this before the page settles, and again whenever the portal saves.
   ===================================================================== */
(function () {
  'use strict';

  var DRAFT = null;                     /* set only when the portal pushes a draft */
  function C() {
    if (DRAFT) return DRAFT;
    /* a published page carries its own content: that always wins over any
       stale browser storage the visitor happens to have */
    if (window.OA_BOOTSTRAP) return window.OA_BOOTSTRAP;
    if (window.OA && window.OA.load) { try { return window.OA.load(); } catch (e) {} }
    return window.OA_CONTENT || {};
  }
  function get(path) {
    var o = C();
    var parts = path.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (o == null) return '';
      o = o[parts[i]];
    }
    return o === undefined || o === null ? '' : o;
  }

  /* set text, keeping any markup the template already decided on */
  function setText(el, value) {
    if (value === '' || value === undefined) return;
    el.textContent = String(value);
  }

  /* two-line headings: "Line one," + "line two." */
  function setTitle(el, l1, l2) {
    if (!el) return;
    if (!l1 && !l2) return;
    el.innerHTML = '';
    if (l1) el.appendChild(document.createTextNode(l1));
    if (l2) {
      if (l1) el.appendChild(document.createElement('br'));
      var em = document.createElement('em');
      em.textContent = l2;
      el.appendChild(em);
    }
  }

  function phoneHref(p) {
    return 'tel:' + String(p || '').replace(/[^\d+]/g, '');
  }
  function waHref(p) {
    return 'https://wa.me/' + String(p || '').replace(/[^\d]/g, '');
  }

  function fill() {
    var d = C();

    /* ---------- head ---------- */
    if (d.meta) {
      if (d.meta.title) document.title = d.meta.title;
      var md = document.querySelector('meta[name="description"]');
      if (md && d.meta.description) md.setAttribute('content', d.meta.description);
      var ogt = document.querySelector('meta[property="og:title"]');
      if (ogt && d.meta.title) ogt.setAttribute('content', d.meta.title);
      var ogd = document.querySelector('meta[property="og:description"]');
      if (ogd && d.meta.description) ogd.setAttribute('content', d.meta.description);
    }

    /* ---------- brand ---------- */
    document.querySelectorAll('[data-oa="brand.name"]').forEach(function (el) { setText(el, get('brand.name')); });
    document.querySelectorAll('[data-oa="brand.descriptor"]').forEach(function (el) { setText(el, get('brand.descriptor')); });
    document.querySelectorAll('[data-oa="brand.monogram"]').forEach(function (el) { setText(el, get('brand.monogram')); });

    /* ---------- nav ---------- */
    var navBox = document.querySelector('[data-oa-nav]');
    if (navBox && d.nav && d.nav.links) {
      navBox.innerHTML = '';
      d.nav.links.forEach(function (l, i) {
        var a = document.createElement('a');
        a.href = l.href || '#';
        a.textContent = l.label || '';
        a.setAttribute('role', 'menuitem');
        if (i === 0) a.className = 'active';
        navBox.appendChild(a);
      });
    }
    document.querySelectorAll('[data-oa="nav.cta"]').forEach(function (el) {
      setText(el, get('nav.cta'));
      if (get('nav.ctaHref')) el.setAttribute('href', get('nav.ctaHref'));
    });

    /* ---------- hero ---------- */
    document.querySelectorAll('[data-oa="hero.eyebrow"]').forEach(function (el) { setText(el, get('hero.eyebrow')); });
    document.querySelectorAll('[data-oa="hero.eyebrowMobile"]').forEach(function (el) { setText(el, get('hero.eyebrowMobile')); });
    setTitle(document.querySelector('[data-oa-title="hero"]'), get('hero.titleLine1'), get('hero.titleLine2'));
    document.querySelectorAll('[data-oa="hero.body"]').forEach(function (el) { setText(el, get('hero.body')); });
    document.querySelectorAll('[data-oa="hero.primaryLabel"]').forEach(function (el) {
      setText(el, get('hero.primaryLabel')); if (get('hero.primaryHref')) el.setAttribute('href', get('hero.primaryHref'));
    });
    document.querySelectorAll('[data-oa="hero.secondaryLabel"]').forEach(function (el) {
      setText(el, get('hero.secondaryLabel')); if (get('hero.secondaryHref')) el.setAttribute('href', get('hero.secondaryHref'));
    });
    document.querySelectorAll('[data-oa="hero.location"]').forEach(function (el) { setText(el, get('hero.location')); });
    document.querySelectorAll('[data-oa="hero.scrollLabel"]').forEach(function (el) { setText(el, get('hero.scrollLabel')); });

    /* ---------- firm ---------- */
    document.querySelectorAll('[data-oa="firm.label"]').forEach(function (el) { setText(el, get('firm.label')); });
    setTitle(document.querySelector('[data-oa-title="firm"]'), get('firm.titleLine1'), get('firm.titleLine2'));
    document.querySelectorAll('[data-oa="firm.subtitle"]').forEach(function (el) { setText(el, get('firm.subtitle')); });
    document.querySelectorAll('[data-oa="firm.body"]').forEach(function (el) { setText(el, get('firm.body')); });
    document.querySelectorAll('[data-oa="firm.body2"]').forEach(function (el) { setText(el, get('firm.body2')); });
    var fmeta = document.querySelector('[data-oa-list="firm.meta"]');
    if (fmeta && d.firm && d.firm.meta) {
      fmeta.innerHTML = '';
      d.firm.meta.forEach(function (m) {
        var item = document.createElement('div');
        item.className = 'firm-meta-item';
        var lab = document.createElement('span');
        lab.className = 'firm-meta-label'; lab.textContent = m.label || '';
        var val = document.createElement('span');
        val.className = 'firm-meta-value';
        String(m.value || '').split('|').forEach(function (line, i) {
          if (i) val.appendChild(document.createElement('br'));
          val.appendChild(document.createTextNode(line));
        });
        item.appendChild(lab); item.appendChild(val);
        fmeta.appendChild(item);
      });
    }

    /* ---------- practice ---------- */
    document.querySelectorAll('[data-oa="practice.label"]').forEach(function (el) { setText(el, get('practice.label')); });
    setTitle(document.querySelector('[data-oa-title="practice"]'), get('practice.titleLine1'), get('practice.titleLine2'));
    document.querySelectorAll('[data-oa="practice.subtitle"]').forEach(function (el) { setText(el, get('practice.subtitle')); });
    var plist = document.querySelector('[data-oa-list="practice.items"]');
    if (plist && d.practice && d.practice.items) {
      plist.innerHTML = '';
      d.practice.items.forEach(function (p, i) {
        var row = document.createElement('div');
        row.className = 'practice-row reveal in';

        var num = document.createElement('span');
        num.className = 'practice-number';
        num.textContent = ('0' + (i + 1)).slice(-2);

        var info = document.createElement('div');
        info.className = 'practice-info';
        var h = document.createElement('h3');
        h.className = 'practice-title';
        h.appendChild(document.createTextNode(p.title || ''));
        if (p.title && p.title.indexOf('&') > -1) { h.innerHTML = ''; h.textContent = p.title; }
        info.appendChild(h);
        var desc = document.createElement('p');
        desc.className = 'practice-description';
        desc.textContent = p.description || '';
        info.appendChild(desc);
        if (p.pills && p.pills.length) {
          var ul = document.createElement('ul');
          ul.className = 'practice-sub';
          p.pills.forEach(function (t) {
            if (!String(t).trim()) return;
            var li = document.createElement('li');
            li.textContent = t;
            ul.appendChild(li);
          });
          if (ul.children.length) info.appendChild(ul);
        }

        var arrow = document.createElement('a');
        arrow.className = 'practice-arrow';
        arrow.href = '#contact';
        arrow.setAttribute('aria-label', 'Enquire about ' + (p.title || 'this service'));
        var ai = document.createElement('i');
        ai.className = 'fa-solid fa-arrow-right';
        ai.setAttribute('aria-hidden', 'true');
        arrow.appendChild(ai);

        row.appendChild(num); row.appendChild(info); row.appendChild(arrow);
        plist.appendChild(row);
      });
    }

    /* ---------- why ---------- */
    document.querySelectorAll('[data-oa="why.label"]').forEach(function (el) { setText(el, get('why.label')); });
    setTitle(document.querySelector('[data-oa-title="why"]'), get('why.titleLine1'), get('why.titleLine2'));
    var wlist = document.querySelector('[data-oa-list="why.items"]');
    if (wlist && d.why && d.why.items) {
      wlist.innerHTML = '';
      d.why.items.forEach(function (w, i) {
        var a = document.createElement('article');
        a.className = 'why-item reveal in';
        var n = document.createElement('span');
        n.className = 'why-num'; n.textContent = ('0' + (i + 1)).slice(-2);
        var h = document.createElement('h3');
        h.className = 'why-title'; h.textContent = w.title || '';
        var p = document.createElement('p');
        p.className = 'why-copy'; p.textContent = w.copy || '';
        a.appendChild(n); a.appendChild(h); a.appendChild(p);
        wlist.appendChild(a);
      });
    }

    /* ---------- statement band ---------- */
    document.querySelectorAll('[data-oa="statement.label"]').forEach(function (el) { setText(el, get('statement.label')); });
    document.querySelectorAll('[data-oa="statement.title"]').forEach(function (el) { setText(el, get('statement.title')); });
    document.querySelectorAll('[data-oa="statement.copy"]').forEach(function (el) { setText(el, get('statement.copy')); });
    document.querySelectorAll('[data-oa="statement.linkLabel"]').forEach(function (el) {
      setText(el, get('statement.linkLabel')); if (get('statement.linkHref')) el.setAttribute('href', get('statement.linkHref'));
    });

    /* ---------- dispute ---------- */
    document.querySelectorAll('[data-oa="dispute.label"]').forEach(function (el) { setText(el, get('dispute.label')); });
    setTitle(document.querySelector('[data-oa-title="dispute"]'), get('dispute.titleLine1'), get('dispute.titleLine2'));
    document.querySelectorAll('[data-oa="dispute.subtitle"]').forEach(function (el) { setText(el, get('dispute.subtitle')); });
    var dlist = document.querySelector('[data-oa-list="dispute.items"]');
    if (dlist && d.dispute && d.dispute.items) {
      dlist.innerHTML = '';
      d.dispute.items.forEach(function (x, i) {
        var panel = document.createElement('div');
        panel.className = 'dispute-panel reveal in' + (i === 1 ? ' reveal-delay-2' : '');
        panel.setAttribute('role', 'article');
        var ic = document.createElement('i');
        ic.className = 'fa-solid ' + (i === 0 ? 'fa-scale-balanced' : i === 1 ? 'fa-gavel' : 'fa-scale-balanced') + ' dispute-panel-icon';
        ic.setAttribute('aria-hidden', 'true');
        var h = document.createElement('h3');
        h.className = 'dispute-panel-title'; h.textContent = x.title || '';
        var p = document.createElement('p');
        p.className = 'dispute-panel-copy'; p.textContent = x.copy || '';
        panel.appendChild(ic); panel.appendChild(h); panel.appendChild(p);
        dlist.appendChild(panel);
      });
    }

    /* ---------- capacities strip ---------- */
    document.querySelectorAll('[data-oa="capacities.label"]').forEach(function (el) { setText(el, get('capacities.label')); });
    var strip = document.querySelector('[data-oa-list="capacities.items"]');
    if (strip && d.capacities && d.capacities.items) {
      strip.innerHTML = '';
      /* duplicated twice for the marquee effect */
      d.capacities.items.concat(d.capacities.items).forEach(function (t) {
        var s = document.createElement('span');
        s.textContent = t || '';
        strip.appendChild(s);
      });
    }

    /* ---------- team ---------- */
    document.querySelectorAll('[data-oa="team.label"]').forEach(function (el) { setText(el, get('team.label')); });
    document.querySelectorAll('[data-oa="team.title"]').forEach(function (el) { setText(el, get('team.title')); });
    document.querySelectorAll('[data-oa="team.subtitle"]').forEach(function (el) { setText(el, get('team.subtitle')); });
    var tlist = document.querySelector('[data-oa-list="team.members"]');
    if (tlist && d.team && d.team.members) {
      tlist.innerHTML = '';
      d.team.members.forEach(function (m) {
        var card = document.createElement('article');
        card.className = 'team-card reveal in';

        var port = document.createElement('div');
        port.className = 'team-portrait';
        port.setAttribute('aria-hidden', 'true');
        var mono = document.createElement('span');
        mono.textContent = m.monogram || '';
        port.appendChild(mono);

        var nm = document.createElement('h3');
        nm.className = 'team-name'; nm.textContent = m.name || '';
        var role = document.createElement('p');
        role.className = 'team-role'; role.textContent = m.role || '';
        var bio = document.createElement('p');
        bio.className = 'team-bio'; bio.textContent = m.bio || '';

        card.appendChild(port); card.appendChild(nm); card.appendChild(role); card.appendChild(bio);

        if (m.bioMore && String(m.bioMore).trim()) {
          var btn = document.createElement('button');
          btn.className = 'team-more';
          btn.type = 'button';
          btn.setAttribute('aria-expanded', 'false');
          btn.textContent = get('team.moreLabel') || 'View More';
          var extra = document.createElement('div');
          extra.className = 'team-extra';
          extra.hidden = true;
          String(m.bioMore).split(/\n\n+/).forEach(function (para) {
            var p = document.createElement('p');
            p.textContent = para;
            extra.appendChild(p);
          });
          btn.addEventListener('click', function () {
            var open = extra.hidden;
            extra.hidden = !open;
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            btn.textContent = open ? (get('team.lessLabel') || 'View Less') : (get('team.moreLabel') || 'View More');
          });
          card.appendChild(btn);
          card.appendChild(extra);
        }
        tlist.appendChild(card);
      });
    }

    /* ---------- location ---------- */
    document.querySelectorAll('[data-oa="location.label"]').forEach(function (el) { setText(el, get('location.label')); });
    setTitle(document.querySelector('[data-oa-title="location"]'), get('location.titleLine1'), get('location.titleLine2'));
    document.querySelectorAll('[data-oa="location.subtitle"]').forEach(function (el) { setText(el, get('location.subtitle')); });
    document.querySelectorAll('[data-oa="location.sub"]').forEach(function (el) { setText(el, get('location.sub')); });
    document.querySelectorAll('[data-oa="location.marker"]').forEach(function (el) { setText(el, get('location.marker')); });
    document.querySelectorAll('[data-oa="location.hoursTitle"]').forEach(function (el) { setText(el, get('location.hoursTitle')); });
    /* the office map: built from the address the firm enters, so changing
       the address in the portal moves the map with it */
    var mapFrame = document.querySelector('[data-oa-map]');
    if (mapFrame) {
      var mq = get('location.mapQuery');
      if (mq) {
        var zoom = get('location.mapZoom') || '16';
        var want = 'https://maps.google.com/maps?q=' + encodeURIComponent(mq) + '&z=' + encodeURIComponent(zoom) + '&output=embed';
        if (mapFrame.getAttribute('src') !== want) mapFrame.setAttribute('src', want);
      }
      /* when the firm supplies the exact map link, pin the map to the place
         Google holds for them rather than to a street-level guess */
      var mapsLink = get('location.mapLink');
      var pin = /[?&](?:cid|place_id|query_place_id)=([^&]+)/.exec(mapsLink || '');
      if (pin) {
        var pinned = 'https://maps.google.com/maps?cid=' + pin[1] + '&z=' + (get('location.mapZoom') || '16') + '&output=embed';
        if (mapFrame.getAttribute('src') !== pinned) mapFrame.setAttribute('src', pinned);
      }
    }
    var openLink = document.querySelector('[data-oa-map-link]');
    if (openLink) {
      var mq2 = get('location.mapQuery');
      if (mq2) {
        openLink.setAttribute('href', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(mq2));
        openLink.setAttribute('aria-label', (get('location.mapLinkLabel') || 'Open in Google Maps') + ': ' + mq2);
      }
    }
    document.querySelectorAll('[data-oa-map-label]').forEach(function (el) { setText(el, get('location.mapLabel')); });
    document.querySelectorAll('[data-oa-map-link-label]').forEach(function (el) { setText(el, get('location.mapLinkLabel')); });

    document.querySelectorAll('[data-oa="location.directionsLabel"]').forEach(function (el) {
      setText(el, get('location.directionsLabel'));
      if (get('location.directionsHref')) el.setAttribute('href', get('location.directionsHref'));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    });
    var addr = document.querySelector('[data-oa-list="location.addressLines"]');
    if (addr && d.location && d.location.addressLines) {
      addr.innerHTML = '';
      d.location.addressLines.forEach(function (line, i) {
        var s = document.createElement('span');
        s.className = 'address-line';
        s.textContent = line || '';
        addr.appendChild(s);
        if (i < d.location.addressLines.length - 1) addr.appendChild(document.createElement('br'));
      });
    }
    var hours = document.querySelector('[data-oa-list="location.hours"]');
    if (hours && d.location && d.location.hours) {
      hours.innerHTML = '';
      d.location.hours.forEach(function (h) {
        var row = document.createElement('div');
        row.className = 'hours-row';
        var d1 = document.createElement('span'); d1.className = 'hours-day'; d1.textContent = h.day || '';
        var d2 = document.createElement('span');
        d2.className = 'hours-time' + (/closed/i.test(h.time || '') ? ' closed' : '');
        d2.textContent = h.time || '';
        row.appendChild(d1); row.appendChild(d2);
        hours.appendChild(row);
      });
    }

    /* ---------- contact ---------- */
    document.querySelectorAll('[data-oa="contact.label"]').forEach(function (el) { setText(el, get('contact.label')); });
    setTitle(document.querySelector('[data-oa-title="contact"]'), get('contact.titleLine1'), get('contact.titleLine2'));
    document.querySelectorAll('[data-oa="contact.subtitle"]').forEach(function (el) { setText(el, get('contact.subtitle')); });
    document.querySelectorAll('[data-oa="contact.copy"]').forEach(function (el) { setText(el, get('contact.copy')); });
    document.querySelectorAll('[data-oa="contact.noscriptTitle"]').forEach(function (el) { setText(el, get('contact.noscriptTitle')); });
    document.querySelectorAll('[data-oa="contact.noscriptBody"]').forEach(function (el) { setText(el, get('contact.noscriptBody')); });

    document.querySelectorAll('[data-oa="contact.email"]').forEach(function (el) {
      setText(el, get('contact.emailLabel'));
      el.setAttribute('href', 'mailto:' + get('contact.email'));
    });
    document.querySelectorAll('[data-oa="contact.call"]').forEach(function (el) {
      setText(el, (get('contact.callLabel') || 'CALL') + ' ' + get('contact.phone'));
      el.setAttribute('href', phoneHref(get('contact.phone')));
    });
    document.querySelectorAll('[data-oa="contact.whatsapp"]').forEach(function (el) {
      setText(el, get('contact.whatsappLabel'));
      el.setAttribute('href', waHref(get('contact.whatsapp')));
    });

    /* form labels, placeholders, errors, options */
    var f = (d.contact && d.contact.form) || {};
    var fieldMap = [
      ['name', f.nameLabel, f.namePlaceholder, f.nameError],
      ['phone', f.phoneLabel, f.phonePlaceholder, f.phoneError],
      ['email', f.emailLabel, f.emailPlaceholder, f.emailError],
      ['service', f.serviceLabel, null, f.serviceError],
      ['message', f.messageLabel, f.messagePlaceholder, f.messageError]
    ];
    fieldMap.forEach(function (row) {
      var key = row[0];
      var lab = document.querySelector('[data-oa-label="' + key + '"]');
      if (lab && row[1]) lab.textContent = row[1];
      var field = document.querySelector('[data-field="' + key + '"]');
      if (field && row[2]) field.setAttribute('placeholder', row[2]);
      var err = document.querySelector('[data-oa-error="' + key + '"]');
      if (err && row[3]) err.textContent = row[3];
    });
    var sel = document.querySelector('[data-field="service"]');
    if (sel && f.options) {
      var current = sel.value;
      sel.innerHTML = '';
      var first = document.createElement('option');
      first.value = ''; first.textContent = f.serviceDefault || 'Select an area of law';
      sel.appendChild(first);
      f.options.forEach(function (o) {
        var op = document.createElement('option');
        op.value = o; op.textContent = o;
        sel.appendChild(op);
      });
      if (current) sel.value = current;
    }
    document.querySelectorAll('[data-oa="contact.form.submitLabel"]').forEach(function (el) { setText(el, f.submitLabel); });
    document.querySelectorAll('[data-oa="contact.form.note"]').forEach(function (el) { setText(el, f.note); });
    document.querySelectorAll('[data-oa="contact.form.title"]').forEach(function (el) { setText(el, f.title); });
    document.querySelectorAll('[data-oa="contact.successTitle"]').forEach(function (el) { setText(el, get('contact.successTitle')); });
    document.querySelectorAll('[data-oa="contact.successBody"]').forEach(function (el) { setText(el, get('contact.successBody')); });
    document.querySelectorAll('[data-oa="contact.failTitle"]').forEach(function (el) { setText(el, get('contact.failTitle')); });
    document.querySelectorAll('[data-oa="contact.failBody"]').forEach(function (el) { setText(el, get('contact.failBody')); });

    /* ---------- footer ---------- */
    document.querySelectorAll('[data-oa="footer.blurb"]').forEach(function (el) { setText(el, get('footer.blurb')); });
    document.querySelectorAll('[data-oa="footer.navHeading"]').forEach(function (el) { setText(el, get('footer.navHeading')); });
    document.querySelectorAll('[data-oa="footer.officeHeading"]').forEach(function (el) { setText(el, get('footer.officeHeading')); });
    document.querySelectorAll('[data-oa="footer.contactHeading"]').forEach(function (el) { setText(el, get('footer.contactHeading')); });
    document.querySelectorAll('[data-oa="footer.socialHeading"]').forEach(function (el) { setText(el, get('footer.socialHeading')); });
    document.querySelectorAll('[data-oa="footer.copyright"]').forEach(function (el) { setText(el, get('footer.copyright')); });
    document.querySelectorAll('[data-oa="footer.notice"]').forEach(function (el) { setText(el, get('footer.notice')); });
    document.querySelectorAll('[data-oa="footer.barCallLabel"]').forEach(function (el) { setText(el, get('footer.barCallLabel')); });
    document.querySelectorAll('[data-oa="footer.barWhatsappLabel"]').forEach(function (el) { setText(el, get('footer.barWhatsappLabel')); });
    var hlines = document.querySelector('[data-oa-list="footer.hoursLines"]');
    if (hlines && d.footer && d.footer.hoursLines) {
      hlines.innerHTML = '';
      d.footer.hoursLines.forEach(function (l) {
        var s = document.createElement('span'); s.textContent = l || ''; hlines.appendChild(s);
      });
    }
    var soc = document.querySelector('[data-oa-list="footer.socials"]');
    if (soc && d.footer && d.footer.socials) {
      soc.innerHTML = '';
      d.footer.socials.forEach(function (s) {
        var a = document.createElement('a');
        a.href = s.href || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.textContent = s.label || '';
        soc.appendChild(a);
      });
    }
    document.querySelectorAll('[data-oa-footphone]').forEach(function (el) {
      el.textContent = get('contact.phone');
      el.setAttribute('href', phoneHref(get('contact.phone')));
    });
    document.querySelectorAll('[data-oa-footemail]').forEach(function (el) {
      el.textContent = get('contact.email');
      el.setAttribute('href', 'mailto:' + get('contact.email'));
    });
    document.querySelectorAll('[data-oa-footoffice]').forEach(function (el) {
      el.innerHTML = '';
      (get('location.addressLines') || []).forEach(function (line, i) {
        if (i) el.appendChild(document.createElement('br'));
        el.appendChild(document.createTextNode(line));
      });
    });

    /* ---------- accessible labels ---------- */
    document.querySelectorAll('[data-oa="access.skipLink"]').forEach(function (el) { setText(el, get('access.skipLink')); });
    var heroImg = document.querySelector('[data-oa-alt="hero"]');
    if (heroImg && get('access.heroAlt')) heroImg.setAttribute('alt', get('access.heroAlt'));
    var officeImg = document.querySelector('[data-oa-alt="office"]');
    if (officeImg && get('access.officeAlt')) officeImg.setAttribute('alt', get('access.officeAlt'));

    /* ---------- office open / closed indicator ---------- */
    updateOpenState();

    /* the sticky bars carry the same number */
    document.querySelectorAll('[data-oa-barphone]').forEach(function (el) {
      el.setAttribute('href', phoneHref(get('contact.phone')));
    });
    document.querySelectorAll('[data-oa-barwa]').forEach(function (el) {
      el.setAttribute('href', waHref(get('contact.whatsapp')));
    });
  }

  function updateOpenState() {
    var badge = document.querySelector('[data-oa-openstate]');
    if (!badge) return;
    var hours = get('location.hours') || [];
    var now = new Date();
    var day = now.getDay();                 /* 0 Sun .. 6 Sat */
    var mins = now.getHours() * 60 + now.getMinutes();
    var isOpen = false;
    hours.forEach(function (h) {
      if (!h.opens || !h.closes) return;
      var days = h.days || [];
      if (days.indexOf(day) === -1) return;
      var a = h.opens.split(':'); var b = h.closes.split(':');
      var from = (+a[0]) * 60 + (+a[1]);
      var to = (+b[0]) * 60 + (+b[1]);
      if (mins >= from && mins < to) isOpen = true;
    });
    badge.textContent = isOpen ? (get('location.openLabel') || 'OPEN NOW') : (get('location.closedLabel') || 'CLOSED NOW');
    badge.classList.toggle('is-open', isOpen);
  }

  /* paint now, and repaint if the portal saves while this tab is open */
  function boot() {
    try { fill(); } catch (e) { console.error('[OA] content paint failed', e); }
    if (window.OA && window.OA.onChange) {
      window.OA.onChange(function () { window.OA_CONTENT = window.OA.load(); fill(); });
    }
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && window.OA) { window.OA_CONTENT = window.OA.load(); fill(); }
    });
    setInterval(updateOpenState, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();


  /* the Content Manager can push a draft into this window while it is open */
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'oa-content') return;
    DRAFT = e.data.content;
    /* this window is being edited: the published copy must never paint
       over unsaved work */
    window.OA_EDIT_MODE = true;
    try { fill(); } catch (err) {}
  });


  /* the Content Manager asks for the current content when it first loads */
  window.addEventListener('message', function (e) {
    if (!e.data || e.data.type !== 'oa-request') return;
    try {
      e.source.postMessage({ type: 'oa-content-current', content: C() }, '*');
    } catch (err) {}
  });

  window.OA_RENDER = fill;
})();
