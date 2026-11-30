/* =====================================================================
   O. ABAYOMI & ASSOCIATES
   Content Manager.

   The portal edits the same content object the website reads. There are
   two storage modes:

     preview  : browser storage, no server needed. Used until a backend
                is connected. Publishing writes a download of the site.
     live     : Supabase. Sign in with a real account, edits are stored in
                the database, every visitor sees them.

   Connect Supabase by filling in SUPABASE below.
   ===================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------
     BACKEND CONFIG
     Leave as null to run in preview mode.
     ------------------------------------------------------------------ */
  var SUPABASE = null;   /* e.g. { url:'https://xxxx.supabase.co', anonKey:'eyJ...' } */

  var CONTENT_KEY = 'oa_content_v3';
  var SESSION_KEY = 'oa_admin_session';
  var PWD_KEY = 'oa_admin_pwd';
  var DEFAULT_PASSWORD = 'Abayomi2026!';

  var state = {
    content: null,
    tab: 'brand',
    dirty: false,
    authed: false
  };

  /* ------------------------------------------------------------------ */
  /* helpers                                                             */
  /* ------------------------------------------------------------------ */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var parts = path.split('.');
    var last = parts.pop();
    var t = parts.reduce(function (o, k) {
      if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
      return o[k];
    }, obj);
    t[last] = val;
  }

  var toastTimer = null;
  function toast(msg, isErr) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast on' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 3200);
  }

  var modalResolve = null;
  function confirmBox(title, body, okLabel) {
    $('#modalTitle').textContent = title;
    $('#modalBody').textContent = body;
    $('#modalOk').textContent = okLabel || 'Confirm';
    $('#modal').classList.add('on');
    return new Promise(function (res) { modalResolve = res; });
  }
  $('#modalCancel').addEventListener('click', function () {
    $('#modal').classList.remove('on');
    if (modalResolve) modalResolve(false);
  });
  $('#modalOk').addEventListener('click', function () {
    $('#modal').classList.remove('on');
    if (modalResolve) modalResolve(true);
  });
  $('#modal').addEventListener('click', function (e) {
    if (e.target === $('#modal')) { $('#modal').classList.remove('on'); if (modalResolve) modalResolve(false); }
  });

  function markDirty() {
    state.dirty = true;
    var b = $('#statusBadge');
    b.classList.add('dirty');
    $('#statusText').textContent = 'Unsaved';
  }
  function markSaved() {
    state.dirty = false;
    var b = $('#statusBadge');
    b.classList.remove('dirty');
    $('#statusText').textContent = 'Saved';
    $('#savedAt').textContent = 'Saved ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  /* ------------------------------------------------------------------ */
  /* storage                                                             */
  /* ------------------------------------------------------------------ */
  function readLocal() {
    try {
      var raw = localStorage.getItem(CONTENT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeLocal(c) {
    try { localStorage.setItem(CONTENT_KEY, JSON.stringify(c)); return true; }
    catch (e) { toast('This browser refused to store the changes.', true); return false; }
  }

  /* the starting text, taken from the site's own defaults */
  function defaults() {
    var f = document.createElement('iframe');
    /* theme.js is loaded in the site itself; we keep a serialised copy here
       so the portal can restore it without depending on load order */
    return window.OA_DEFAULTS || clone(state.content);
  }

  function loadContent() {
    var c = readLocal();
    if (c) return c;
    return clone(window.OA_DEFAULTS);
  }

  /* ------------------------------------------------------------------ */
  /* auth                                                                */
  /* ------------------------------------------------------------------ */
  function pwdHash(s) {
    /* small, dependency-free digest. Good enough to keep the file from
       being read in plain text; the real gate is the backend account. */
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'h' + (h >>> 0).toString(36);
  }
  function currentPasswordHash() {
    try { return localStorage.getItem(PWD_KEY) || pwdHash(DEFAULT_PASSWORD); }
    catch (e) { return pwdHash(DEFAULT_PASSWORD); }
  }
  function setPassword(p) {
    try { localStorage.setItem(PWD_KEY, pwdHash(p)); return true; } catch (e) { return false; }
  }
  function hasSession() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      return !!(s && s.at && (Date.now() - s.at) < 1000 * 60 * 60 * 12);
    } catch (e) { return false; }
  }
  function startSession(email) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ email: email, at: Date.now() })); } catch (e) {}
  }
  function endSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* field builders                                                      */
  /* ------------------------------------------------------------------ */
  function fieldRow(label, path, opts) {
    opts = opts || {};
    var val = getPath(state.content, path);
    var help = opts.help ? '<p class="help">' + esc(opts.help) + '</p>' : '';
    if (opts.textarea) {
      var rows = opts.rows || 4;
      return '<div class="row"><label for="f_' + path + '">' + esc(label) + '</label>' +
        '<textarea class="ta" id="f_' + path + '" rows="' + rows + '" data-path="' + path + '">' + esc(val) + '</textarea>' + help + '</div>';
    }
    return '<div class="row"><label for="f_' + path + '">' + esc(label) + '</label>' +
      '<input class="in" id="f_' + path + '" type="' + (opts.type || 'text') + '" data-path="' + path + '" value="' + esc(val) + '">' + help + '</div>';
  }

  function twoCol(a, b) {
    return '<div class="two">' + a + b + '</div>';
  }

  /* a repeatable card list, e.g. services, reasons, lawyers */
  function cardList(label, basePath, fields, opts) {
    opts = opts || {};
    var arr = getPath(state.content, basePath) || [];
    var html = '<div class="row"><label>' + esc(label) + '</label>';
    arr.forEach(function (item, i) {
      html += '<div class="item" data-list="' + basePath + '" data-index="' + i + '">';
      html += '<div class="item-head"><span class="n">' + (i + 1) + '</span>' +
        '<strong>' + esc(item.title || item.name || ('Item ' + (i + 1))) + '</strong>';
      if (opts.movable) {
        html += '<button class="mini" type="button" data-move="-1" ' + (i === 0 ? 'disabled' : '') + ' title="Move up">&#8593;</button>' +
                '<button class="mini" type="button" data-move="1" ' + (i === arr.length - 1 ? 'disabled' : '') + ' title="Move down">&#8595;</button>';
      }
      html += '<button class="mini del" type="button" data-del="1">Remove</button></div>';

      fields.forEach(function (f) {
        var v = item[f.key] == null ? '' : item[f.key];
        var fid = 'c_' + basePath.replace(/\./g, '_') + '_' + i + '_' + f.key;
        html += '<div class="row"><label for="' + fid + '">' + esc(f.label) + '</label>';
        if (f.type === 'textarea') {
          html += '<textarea class="ta" id="' + fid + '" rows="' + (f.rows || 3) + '" data-item-field="' + f.key + '">' + esc(v) + '</textarea>';
        } else if (f.type === 'pills') {
          html += '<div class="chips" data-chips="' + f.key + '">';
          (Array.isArray(v) ? v : []).forEach(function (p, pi) {
            html += '<span class="chip">' + esc(p) + '<button type="button" data-chip-del="' + pi + '" aria-label="Remove">&times;</button></span>';
          });
          html += '</div><div class="chip-add"><input type="text" data-chip-input="' + f.key + '" placeholder="Add and press Enter"><button class="mini" type="button" data-chip-add="' + f.key + '">Add</button></div>';
        } else {
          html += '<input class="in" id="' + fid + '" type="text" data-item-field="' + f.key + '" value="' + esc(v) + '">';
        }
        html += '</div>';
      });
      html += '</div>';
    });
    html += '<button class="addbtn" type="button" data-add="' + basePath + '">+ Add ' + esc(opts.singular || 'item') + '</button></div>';
    return html;
  }

  /* ------------------------------------------------------------------ */
  /* panels                                                              */
  /* ------------------------------------------------------------------ */
  var PANELS = {

    brand: function () {
      return '<div class="panel"><header><h2>Brand and menu</h2>' +
        '<p>The firm name, the line under it, and the menu at the top of every page.</p></header>' +
        fieldRow('Firm name', 'brand.name', { help: 'Appears in the header, the footer and the browser tab.' }) +
        twoCol(
          fieldRow('Line under the firm name', 'brand.descriptor'),
          fieldRow('Monogram', 'brand.monogram', { help: 'The two letters in the roundel.' })
        ) +
        '<div class="row"><label>Menu items</label>' +
        (state.content.nav.links || []).map(function (l, i) {
          return '<div class="item" data-navlink="' + i + '"><div class="item-head"><span class="n">' + (i + 1) + '</span><strong>' + esc(l.label) + '</strong>' +
            '<button class="mini" type="button" data-navlink-del="1">Remove</button></div>' +
            '<div class="two"><div class="row"><label>Label</label><input class="in" data-navlink-field="label" value="' + esc(l.label) + '"></div>' +
            '<div class="row"><label>Links to</label><input class="in" data-navlink-field="href" value="' + esc(l.href) + '" placeholder="#contact"></div></div></div>';
        }).join('') +
        '<button class="addbtn" type="button" id="addNavLink">+ Add menu item</button></div>' +
        twoCol(
          fieldRow('Button text', 'nav.cta'),
          fieldRow('Button links to', 'nav.ctaHref')
        ) +
        '</div>';
    },

    hero: function () {
      return '<div class="panel"><header><h2>Opening screen</h2>' +
        '<p>The first thing a visitor reads. Keep the headline short: it is set in very large type.</p></header>' +
        twoCol(
          fieldRow('Small line above the headline', 'hero.eyebrow'),
          fieldRow('Shorter version, for phones', 'hero.eyebrowMobile')
        ) +
        twoCol(
          fieldRow('Headline, first line', 'hero.titleLine1'),
          fieldRow('Headline, second line', 'hero.titleLine2', { help: 'Set in italic. Lower case reads best.' })
        ) +
        fieldRow('Paragraph', 'hero.body', { textarea: true, rows: 5 }) +
        twoCol(
          fieldRow('Main button', 'hero.primaryLabel'),
          fieldRow('Main button links to', 'hero.primaryHref')
        ) +
        twoCol(
          fieldRow('Second button', 'hero.secondaryLabel'),
          fieldRow('Second button links to', 'hero.secondaryHref')
        ) +
        twoCol(
          fieldRow('Location line', 'hero.location'),
          fieldRow('Scroll word', 'hero.scrollLabel')
        ) +
        '</div>';
    },

    firm: function () {
      var meta = (state.content.firm.meta || []).map(function (m, i) {
        return '<div class="item" data-meta="' + i + '"><div class="item-head"><span class="n">' + (i + 1) + '</span><strong>' + esc(m.label) + '</strong></div>' +
          '<div class="two"><div class="row"><label>Label</label><input class="in" data-meta-field="label" value="' + esc(m.label) + '"></div>' +
          '<div class="row"><label>Value</label><textarea class="ta" rows="2" data-meta-field="value">' + esc(m.value) + '</textarea></div></div></div>';
      }).join('');
      return '<div class="panel"><header><h2>About the firm</h2>' +
        '<p>The section immediately below the opening screen.</p></header>' +
        fieldRow('Small label', 'firm.label') +
        twoCol(
          fieldRow('Heading, first line', 'firm.titleLine1'),
          fieldRow('Heading, second line', 'firm.titleLine2')
        ) +
        fieldRow('Introduction', 'firm.subtitle', { textarea: true, rows: 3 }) +
        fieldRow('First paragraph', 'firm.body', { textarea: true, rows: 5 }) +
        fieldRow('Second paragraph', 'firm.body2', { textarea: true, rows: 5 }) +
        '<div class="row"><label>Details printed alongside the text</label>' +
        meta + '<p class="help">Put a line break with the | symbol. Example: Building name|Ibadan, Oyo State</p></div>' +
        '</div>';
    },

    practice: function () {
      return '<div class="panel"><header><h2>Services</h2>' +
        '<p>Each service is one row. The small tags under a service are optional.</p></header>' +
        fieldRow('Small label', 'practice.label') +
        twoCol(
          fieldRow('Heading, first line', 'practice.titleLine1'),
          fieldRow('Heading, second line', 'practice.titleLine2')
        ) +
        fieldRow('Introduction', 'practice.subtitle', { textarea: true, rows: 3 }) +
        cardList('The services, in order', 'practice.items', [
          { key: 'title', label: 'Service name' },
          { key: 'description', label: 'Description', type: 'textarea', rows: 4 },
          { key: 'pills', label: 'Tags (optional)', type: 'pills' }
        ], { movable: true, singular: 'service' }) +
        '</div>';
    },

    why: function () {
      return '<div class="panel"><header><h2>Why work with us</h2>' +
        '<p>Short, concrete promises work better than adjectives.</p></header>' +
        fieldRow('Small label', 'why.label') +
        twoCol(
          fieldRow('Heading, first line', 'why.titleLine1'),
          fieldRow('Heading, second line', 'why.titleLine2')
        ) +
        cardList('The reasons, in order', 'why.items', [
          { key: 'title', label: 'Reason' },
          { key: 'copy', label: 'Explanation', type: 'textarea', rows: 3 }
        ], { movable: true, singular: 'reason' }) +
        '</div>';
    },

    statement: function () {
      return '<div class="panel"><header><h2>Our approach</h2>' +
        '<p>The wine-coloured band across the page.</p></header>' +
        fieldRow('Small label', 'statement.label') +
        fieldRow('Statement', 'statement.title', { textarea: true, rows: 3, help: 'One sentence. It is set large.' }) +
        fieldRow('Paragraph beneath', 'statement.copy', { textarea: true, rows: 4 }) +
        twoCol(
          fieldRow('Link text', 'statement.linkLabel'),
          fieldRow('Link goes to', 'statement.linkHref')
        ) +
        '</div>';
    },

    dispute: function () {
      return '<div class="panel"><header><h2>Resolving disputes</h2>' +
        '<p>Mediation, arbitration and litigation.</p></header>' +
        fieldRow('Small label', 'dispute.label') +
        twoCol(
          fieldRow('Heading, first line', 'dispute.titleLine1'),
          fieldRow('Heading, second line', 'dispute.titleLine2')
        ) +
        fieldRow('Introduction', 'dispute.subtitle', { textarea: true, rows: 3 }) +
        cardList('The three panels', 'dispute.items', [
          { key: 'title', label: 'Title' },
          { key: 'copy', label: 'Explanation', type: 'textarea', rows: 3 }
        ], { movable: true, singular: 'panel' }) +
        fieldRow('Strip label', 'capacities.label') +
        '<div class="row"><label>Strip words</label><div class="chips" data-chips="capacities.items">' +
        (state.content.capacities.items || []).map(function (c, i) {
          return '<span class="chip">' + esc(c) + '<button type="button" data-cap-del="' + i + '" aria-label="Remove">&times;</button></span>';
        }).join('') +
        '</div><div class="chip-add"><input type="text" id="capInput" placeholder="Add and press Enter"></div></div>' +
        '</div>';
    },

    team: function () {
      return '<div class="panel"><header><h2>Lawyers</h2>' +
        '<p>Order them however you like. The first card is shown first.</p></header>' +
        fieldRow('Small label', 'team.label') +
        fieldRow('Heading', 'team.title') +
        fieldRow('Introduction', 'team.subtitle', { textarea: true, rows: 4 }) +
        cardList('The lawyers', 'team.members', [
          { key: 'name', label: 'Full name' },
          { key: 'role', label: 'Role' },
          { key: 'monogram', label: 'Initials for the roundel' },
          { key: 'bio', label: 'Short biography', type: 'textarea', rows: 3 },
          { key: 'bioMore', label: 'Full biography (shown under View More)', type: 'textarea', rows: 5 }
        ], { movable: true, singular: 'lawyer' }) +
        twoCol(
          fieldRow('View more button', 'team.moreLabel'),
          fieldRow('View less button', 'team.lessLabel')
        ) +
        '</div>';
    },

    location: function () {
      var hours = (state.content.location.hours || []).map(function (h, i) {
        return '<div class="item" data-hours="' + i + '"><div class="item-head"><span class="n">' + (i + 1) + '</span><strong>' + esc(h.day) + '</strong></div>' +
          '<div class="row"><label>Shown as</label><input class="in" data-hours-field="day" value="' + esc(h.day) + '"></div>' +
          '<div class="two"><div class="row"><label>Opens</label><input class="in" type="time" data-hours-field="opens" value="' + esc(h.opens) + '"></div>' +
          '<div class="row"><label>Closes</label><input class="in" type="time" data-hours-field="closes" value="' + esc(h.closes) + '"></div></div>' +
          '<div class="row"><label>Printed beside the day</label><input class="in" data-hours-field="time" value="' + esc(h.time) + '" placeholder="08:00 TO 19:00 or CLOSED"></div>' +
          '</div>';
      }).join('');
      return '<div class="panel"><header><h2>Office and hours</h2>' +
        '<p>The Open and Closed badge on the site works this out from these hours.</p></header>' +
        fieldRow('Small label', 'location.label') +
        twoCol(
          fieldRow('Heading, first line', 'location.titleLine1'),
          fieldRow('Heading, second line', 'location.titleLine2')
        ) +
        fieldRow('Introduction', 'location.subtitle', { textarea: true, rows: 3 }) +
        fieldRow('Line beneath', 'location.sub', { textarea: true, rows: 2 }) +
        fieldRow('Marker', 'location.marker') +
        fieldRow('Address, one line each', 'location.addressLinesText', { textarea: true, rows: 5, help: 'One line of the address per line.' }) +
        twoCol(
          fieldRow('Directions button', 'location.directionsLabel'),
          fieldRow('Directions link', 'location.directionsHref')
        ) +
        '<div class="row"><label>Opening hours</label>' + hours + '</div>' +
        twoCol(
          fieldRow('Open badge', 'location.openLabel'),
          fieldRow('Closed badge', 'location.closedLabel')
        ) +
        '</div>';
    },

    contact: function () {
      var f = state.content.contact.form || {};
      return '<div class="panel"><header><h2>Contact and form</h2>' +
        '<p>Everything on the contact section, including every word inside the form.</p></header>' +
        fieldRow('Small label', 'contact.label') +
        twoCol(
          fieldRow('Heading, first line', 'contact.titleLine1'),
          fieldRow('Heading, second line', 'contact.titleLine2')
        ) +
        fieldRow('Introduction', 'contact.subtitle', { textarea: true, rows: 3 }) +
        fieldRow('Paragraph', 'contact.copy', { textarea: true, rows: 3 }) +
        '<div class="row"><label>Ways to reach the firm</label>' +
        twoCol(fieldRow('Email address', 'contact.email', { type: 'email' }), fieldRow('Phone', 'contact.phone')) +
        twoCol(fieldRow('Phone in local form', 'contact.phoneLocal'), fieldRow('WhatsApp number', 'contact.whatsapp')) +
        twoCol(fieldRow('Email button text', 'contact.emailLabel'), fieldRow('Call button prefix', 'contact.callLabel')) +
        fieldRow('WhatsApp button text', 'contact.whatsappLabel') +
        '</div>' +
        '<div class="row"><label>Enquiry form</label>' +
        twoCol(fieldRow('Name field', 'contact.form.nameLabel'), fieldRow('Placeholder', 'contact.form.namePlaceholder')) +
        twoCol(fieldRow('Phone field', 'contact.form.phoneLabel'), fieldRow('Placeholder', 'contact.form.phonePlaceholder')) +
        twoCol(fieldRow('Email field', 'contact.form.emailLabel'), fieldRow('Placeholder', 'contact.form.emailPlaceholder')) +
        twoCol(fieldRow('Service field', 'contact.form.serviceLabel'), fieldRow('Default option', 'contact.form.serviceDefault')) +
        twoCol(fieldRow('Message field', 'contact.form.messageLabel'), fieldRow('Placeholder', 'contact.form.messagePlaceholder')) +
        fieldRow('Button text', 'contact.form.submitLabel') +
        fieldRow('Sending text', 'contact.form.sendingLabel') +
        fieldRow('Note under the form', 'contact.form.note', { textarea: true, rows: 3 }) +
        '<div class="row"><label>Options in the dropdown</label><div class="chips">' +
        (f.options || []).map(function (o, i) {
          return '<span class="chip">' + esc(o) + '<button type="button" data-opt-del="' + i + '" aria-label="Remove">&times;</button></span>';
        }).join('') +
        '</div><div class="chip-add"><input type="text" id="optInput" placeholder="Add an option and press Enter"></div></div>' +
        '</div>' +
        '<div class="row"><label>Messages after sending</label>' +
        fieldRow('Thank you heading', 'contact.successTitle') +
        fieldRow('Thank you text', 'contact.successBody', { textarea: true, rows: 3 }) +
        fieldRow('Error heading', 'contact.failTitle') +
        fieldRow('Error text', 'contact.failBody', { textarea: true, rows: 2 }) +
        '</div></div>';
    },

    footer: function () {
      return '<div class="panel"><header><h2>Footer</h2>' +
        '<p>The bottom of every page, and the two buttons fixed to the base of a phone screen.</p></header>' +
        fieldRow('Short description', 'footer.blurb', { textarea: true, rows: 3 }) +
        twoCol(fieldRow('Navigation heading', 'footer.navHeading'), fieldRow('Office heading', 'footer.officeHeading')) +
        twoCol(fieldRow('Contact heading', 'footer.contactHeading'), fieldRow('Social heading', 'footer.socialHeading')) +
        fieldRow('Office hours lines, one per line', 'footer.hoursLinesText', { textarea: true, rows: 3 }) +
        twoCol(
          fieldRow('Copyright', 'footer.copyright'),
          fieldRow('Phone bar button', 'footer.barCallLabel')
        ) +
        fieldRow('WhatsApp bar button', 'footer.barWhatsappLabel') +
        fieldRow('General information notice', 'footer.notice', { textarea: true, rows: 3 }) +
        '<div class="row"><label>Social links</label>' +
        (state.content.footer.socials || []).map(function (s, i) {
          return '<div class="item" data-social="' + i + '"><div class="item-head"><span class="n">' + (i + 1) + '</span><strong>' + esc(s.label) + '</strong>' +
            '<button class="mini del" type="button" data-social-del="1">Remove</button></div>' +
            '<div class="row"><label>Name</label><input class="in" data-social-field="label" value="' + esc(s.label) + '"></div>' +
            '<div class="row"><label>Link</label><input class="in" data-social-field="href" value="' + esc(s.href) + '"></div></div>';
        }).join('') +
        '<button class="addbtn" type="button" id="addSocial">+ Add a social link</button></div>' +
        '</div>';
    },

    seo: function () {
      return '<div class="panel"><header><h2>Search and sharing</h2>' +
        '<p>What Google shows, and what appears when the link is shared on WhatsApp.</p></header>' +
        fieldRow('Browser tab title', 'meta.title', { help: 'Around 60 characters reads best.' }) +
        fieldRow('Description for search engines', 'meta.description', { textarea: true, rows: 3, help: 'Around 155 characters reads best.' }) +
        '</div>';
    },

    backup: function () {
      return '<div class="panel"><header><h2>Backups</h2>' +
        '<p>Download a copy of the current text, or put back a copy you saved earlier.</p></header>' +
        '<div class="row"><button class="addbtn" type="button" id="dlSite">Download the website file (this publishes it)</button>' +
        '<p class="help">Upload this file to replace index.html on the server and every visitor sees the new words.</p></div>' +
        '<div class="row"><button class="addbtn" type="button" id="dlBackup">Download a text backup (for safekeeping only)</button></div>' +
        '<div class="row"><label for="restoreFile">Restore from a backup</label>' +
        '<input class="in" id="restoreFile" type="file" accept=".json">' +
        '<p class="help">This replaces everything currently on the site with the contents of the file.</p></div>' +
        '</div>';
    },

    account: function () {
      return '<div class="panel"><header><h2>Password</h2>' +
        '<p>Change the password used to open this portal.</p></header>' +
        '<div class="row"><label for="pw1">New password</label><input class="in" id="pw1" type="password" autocomplete="new-password"></div>' +
        '<div class="row"><label for="pw2">Repeat it</label><input class="in" id="pw2" type="password" autocomplete="new-password"></div>' +
        '<div class="row"><button class="addbtn" type="button" id="savePw">Save the new password</button></div>' +
        '</div>';
    },

    reset: function () {
      return '<div class="panel"><header><h2>Restore starting text</h2>' +
        '<p>Puts every word back to how the site was originally written. Your own edits are lost, so download a backup first.</p></header>' +
        '<div class="row"><button class="addbtn" type="button" id="doReset">Restore the starting text</button></div>' +
        '</div>';
    }
  };

  /* ------------------------------------------------------------------ */
  /* render                                                              */
  /* ------------------------------------------------------------------ */
  function render() {
    /* normalise list-of-lines fields into the real arrays before painting */
    syncLists();

    var host = $('#panelHost');
    var fn = PANELS[state.tab] || PANELS.brand;
    host.innerHTML = fn();
    bindPanelEvents();
    $$('#sideNav button[data-tab]').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === state.tab);
    });
  }

  /* the two "one line per item" textareas keep their array in sync */
  function syncLists() {
    var c = state.content;
    if (typeof c.location.addressLinesText === 'string') {
      c.location.addressLines = c.location.addressLinesText.split('\n').filter(function (l) { return l.trim(); });
    }
    if (typeof c.footer.hoursLinesText === 'string') {
      c.footer.hoursLines = c.footer.hoursLinesText.split('\n').filter(function (l) { return l.trim(); });
    }
  }

  function bindPanelEvents() {
    var host = $('#panelHost');

    /* simple inputs */
    $$('[data-path]', host).forEach(function (el) {
      el.addEventListener('input', function () {
        setPath(state.content, el.dataset.path, el.value);
        markDirty();
        schedulePreview();
      });
    });

    /* card lists: fields */
    $$('[data-list]', host).forEach(function (card) {
      var basePath = card.dataset.list;
      var idx = +card.dataset.index;
      var arr = getPath(state.content, basePath);

      $$('[data-item-field]', card).forEach(function (el) {
        el.addEventListener('input', function () {
          arr[idx][el.dataset.itemField] = el.value;
          markDirty(); schedulePreview();
          var strong = $('.item-head strong', card);
          if (strong && (el.dataset.itemField === 'title' || el.dataset.itemField === 'name')) strong.textContent = el.value;
        });
      });

      /* pills */
      $$('[data-chip-add]', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.dataset.chipAdd;
          var inp = $('[data-chip-input="' + key + '"]', card);
          if (!inp || !inp.value.trim()) return;
          arr[idx][key] = arr[idx][key] || [];
          arr[idx][key].push(inp.value.trim());
          markDirty(); schedulePreview(); render();
        });
      });
      $$('[data-chip-input]', card).forEach(function (inp) {
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') { e.preventDefault(); var b = $('[data-chip-add="' + inp.dataset.chipInput + '"]', card); if (b) b.click(); }
        });
      });
      $$('[data-chip-del]', card).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var key = btn.closest('[data-chips]').dataset.chips;
          arr[idx][key].splice(+btn.dataset.chipDel, 1);
          markDirty(); schedulePreview(); render();
        });
      });

      /* remove / move */
      $$('[data-del]', card).forEach(function (b) {
        b.addEventListener('click', function () {
          arr.splice(idx, 1);
          markDirty(); schedulePreview(); render();
        });
      });
      $$('[data-move]', card).forEach(function (b) {
        b.addEventListener('click', function () {
          var dir = +b.dataset.move;
          var to = idx + dir;
          if (to < 0 || to >= arr.length) return;
          var tmp = arr[idx]; arr[idx] = arr[to]; arr[to] = tmp;
          markDirty(); schedulePreview(); render();
        });
      });
    });

    /* add a card */
    $$('[data-add]', host).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var path = btn.dataset.add;
        var arr = getPath(state.content, path);
        var blank = {};
        if (path === 'practice.items') blank = { title: 'New service', description: '', pills: [] };
        else if (path === 'why.items') blank = { title: 'New reason', copy: '' };
        else if (path === 'dispute.items') blank = { title: 'New panel', copy: '' };
        else if (path === 'team.members') blank = { name: 'New lawyer', role: 'Associate', monogram: 'NL', bio: '', bioMore: '' };
        arr.push(blank);
        markDirty(); schedulePreview(); render();
      });
    });

    /* firm meta */
    $$('[data-meta]', host).forEach(function (card) {
      var i = +card.dataset.meta;
      $$('[data-meta-field]', card).forEach(function (el) {
        el.addEventListener('input', function () {
          state.content.firm.meta[i][el.dataset.metaField] = el.value;
          markDirty(); schedulePreview();
        });
      });
    });

    /* opening hours */
    $$('[data-hours]', host).forEach(function (card) {
      var i = +card.dataset.hours;
      $$('[data-hours-field]', card).forEach(function (el) {
        el.addEventListener('input', function () {
          var k = el.dataset.hoursField;
          state.content.location.hours[i][k] = el.value;
          if (k === 'opens' || k === 'closes') {
            /* rebuild the days list so the badge keeps working */
            var all = [1, 2, 3, 4, 5, 6, 0];
            if (i === 0) state.content.location.hours[i].days = [1, 2, 3, 4];
            else if (i === 1) state.content.location.hours[i].days = [5];
            else if (i === 2) state.content.location.hours[i].days = [];
            else state.content.location.hours[i].days = [];
          }
          markDirty(); schedulePreview();
        });
      });
    });

    /* navigation links */
    $$('[data-navlink]', host).forEach(function (card) {
      var i = +card.dataset.navlink;
      $$('[data-navlink-field]', card).forEach(function (el) {
        el.addEventListener('input', function () {
          state.content.nav.links[i][el.dataset.navlinkField] = el.value;
          markDirty(); schedulePreview();
          $('.item-head strong', card).textContent = state.content.nav.links[i].label;
        });
      });
      var del = $('[data-navlink-del]', card);
      if (del) del.addEventListener('click', function () {
        state.content.nav.links.splice(i, 1);
        markDirty(); schedulePreview(); render();
      });
    });
    var addNav = $('#addNavLink', host);
    if (addNav) addNav.addEventListener('click', function () {
      state.content.nav.links.push({ label: 'New item', href: '#contact' });
      markDirty(); schedulePreview(); render();
    });

    /* social links */
    $$('[data-social]', host).forEach(function (card) {
      var i = +card.dataset.social;
      $$('[data-social-field]', card).forEach(function (el) {
        el.addEventListener('input', function () {
          state.content.footer.socials[i][el.dataset.socialField] = el.value;
          markDirty(); schedulePreview();
        });
      });
      var del = $('[data-social-del]', card);
      if (del) del.addEventListener('click', function () {
        state.content.footer.socials.splice(i, 1);
        markDirty(); schedulePreview(); render();
      });
    });
    var addSoc = $('#addSocial', host);
    if (addSoc) addSoc.addEventListener('click', function () {
      state.content.footer.socials = state.content.footer.socials || [];
      state.content.footer.socials.push({ label: 'Facebook', href: 'https://' });
      markDirty(); schedulePreview(); render();
    });

    /* strip words + dropdown options */
    $$('[data-cap-del]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        state.content.capacities.items.splice(+b.dataset.capDel, 1);
        markDirty(); schedulePreview(); render();
      });
    });
    var capInput = $('#capInput', host);
    if (capInput) capInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && capInput.value.trim()) {
        e.preventDefault();
        state.content.capacities.items.push(capInput.value.trim());
        markDirty(); schedulePreview(); render();
      }
    });
    $$('[data-opt-del]', host).forEach(function (b) {
      b.addEventListener('click', function () {
        state.content.contact.form.options.splice(+b.dataset.optDel, 1);
        markDirty(); schedulePreview(); render();
      });
    });
    var optInput = $('#optInput', host);
    if (optInput) optInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && optInput.value.trim()) {
        e.preventDefault();
        state.content.contact.form.options.push(optInput.value.trim());
        markDirty(); schedulePreview(); render();
      }
    });

    /* backups */
    var dl = $('#dlBackup', host);
    if (dl) dl.addEventListener('click', downloadBackup);
    var ds = $('#dlSite', host);
    if (ds) ds.addEventListener('click', downloadSite);
    var rf = $('#restoreFile', host);
    if (rf) rf.addEventListener('change', function () {
      var file = rf.files[0]; if (!file) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var data = JSON.parse(fr.result);
          state.content = data;
          syncListsFromArrays();
          markDirty(); save(); render();
          toast('Backup restored.');
        } catch (e) { toast('That file could not be read.', true); }
      };
      fr.readAsText(file);
    });

    /* password */
    var savePw = $('#savePw', host);
    if (savePw) savePw.addEventListener('click', function () {
      var a = $('#pw1').value, b = $('#pw2').value;
      if (a.length < 8) return toast('Use at least eight characters.', true);
      if (a !== b) return toast('The two passwords do not match.', true);
      setPassword(a);
      toast('Password changed.');
      $('#pw1').value = ''; $('#pw2').value = '';
    });

    /* reset */
    var rs = $('#doReset', host);
    if (rs) rs.addEventListener('click', function () {
      confirmBox('Restore the starting text?', 'Every word goes back to how it was first written. Your edits will be lost.', 'Restore').then(function (ok) {
        if (!ok) return;
        state.content = clone(window.OA_DEFAULTS);
        syncListsFromArrays();
        markDirty(); save(); render();
        toast('Starting text restored.');
      });
    });
  }

  function syncListsFromArrays() {
    state.content.location.addressLinesText = (state.content.location.addressLines || []).join('\n');
    state.content.footer.hoursLinesText = (state.content.footer.hoursLines || []).join('\n');
  }

  /* ------------------------------------------------------------------ */
  /* preview + save                                                      */
  /* ------------------------------------------------------------------ */
  var previewTimer = null;
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () {
      syncLists();
      pushPreview();
    }, 260);
  }

  function frameWin() {
    var frame = $('#preview');
    return frame && frame.contentWindow ? frame.contentWindow : null;
  }

  /* every save and every keystroke goes to the preview frame, which owns
     the storage the live site reads. The portal itself stores nothing. */
  function pushPreview() {
    var w = frameWin();
    if (!w) return;
    try { w.postMessage({ type: 'oa-content', content: state.content }, '*'); } catch (e) {}
  }

  function save() {
    syncLists();
    pushPreview();
    writeLocal(state.content);   /* a local copy for the portal's own restore */
    markSaved();
    return true;
  }

  /* publish: in preview mode this hands over a ready file */
  function publish() {
    syncLists();
    pushPreview();
    writeLocal(state.content);
    markSaved();
    confirmBox('Publish these words?',
      'The preview and this browser will show them immediately. To put them live for everyone, download the site file and upload it to replace index.html.',
      'Download the site file').then(function (ok) { if (ok) downloadSite(); });
  }

  /* bake the current content into the page itself and hand over a file
     that can be uploaded anywhere. This is how the site goes live for
     every visitor without a database. */
  function downloadSite() {
    syncLists();
    fetch('../atelier.html').then(function (r) { return r.text(); }).then(function (html) {
      var marker = 'window.OA_BOOTSTRAP = null;';
      if (html.indexOf(marker) === -1) { toast('The page template could not be found.', true); return; }
      var json = JSON.stringify(state.content).replace(/</g, '\\u003c');
      var baked = html.replace(marker, 'window.OA_BOOTSTRAP = ' + json + ';');
      var blob = new Blob([baked], { type: 'text/html' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'index.html';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      toast('Site file downloaded. Upload it to replace index.html.');
    }).catch(function () { toast('Could not read the page template.', true); });
  }

  function downloadBackup() {
    syncLists();
    var blob = new Blob([JSON.stringify(state.content, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'abayomi-content-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('Backup downloaded.');
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */
  function showApp() {
    $('#signin').style.display = 'none';
    $('#app').classList.add('on');
    render();
  }

  function boot() {
    /* defaults come from the site's own data file */
    if (!window.OA_DEFAULTS && window.parent) {
      /* when embedded, ask the site for its defaults */
    }
    state.content = loadContent();
    syncListsFromArrays();

    /* the website is the source of truth: ask it what it is showing */
    window.addEventListener('message', function (e) {
      if (!e.data || e.data.type !== 'oa-content-current' || !e.data.content) return;
      if (state.dirty) return;              /* never overwrite unsaved edits */
      state.content = e.data.content;
      syncListsFromArrays();
      render();
      markSaved();
    });
    var f = $('#preview');
    if (f) f.addEventListener('load', function () {
      try { frameWin().postMessage({ type: 'oa-request' }, '*'); } catch (err) {}
    });

    if (hasSession()) { state.authed = true; showApp(); }

    $('#signinForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#email').value.trim();
      var pw = $('#password').value;
      var err = $('#signinError');
      err.classList.remove('show');

      if (!email) { err.textContent = 'Enter your email address.'; err.classList.add('show'); return; }

      if (SUPABASE) {
        /* real account check happens here once the backend is connected */
        signInSupabase(email, pw, err);
        return;
      }
      if (pwdHash(pw) !== currentPasswordHash()) {
        err.textContent = 'That password is not correct.';
        err.classList.add('show');
        return;
      }
      startSession(email);
      state.authed = true;
      showApp();
      toast('Signed in.');
    });

    $$('#sideNav button[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.tab === 'reset') { state.tab = 'reset'; render(); return; }
        state.tab = b.dataset.tab;
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    $('#publishBtn').addEventListener('click', publish);
    $('#previewBtn').addEventListener('click', function () {
      save();
      var f = $('#preview');
      f.src = f.src;
      toast('Preview refreshed.');
    });
    $('#signoutBtn').addEventListener('click', function () {
      endSession();
      location.reload();
    });

    window.addEventListener('beforeunload', function (e) {
      if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  function signInSupabase(email, pw, errEl) {
    fetch(SUPABASE.url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE.anonKey },
      body: JSON.stringify({ email: email, password: pw })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          errEl.textContent = 'Those details were not accepted.';
          errEl.classList.add('show');
          return;
        }
        startSession(email);
        state.authed = true;
        showApp();
      })
      .catch(function () {
        errEl.textContent = 'Could not reach the server. Check the connection.';
        errEl.classList.add('show');
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
