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
  var SUPABASE = window.OA_CONFIG || null;
  if (SUPABASE && SUPABASE.key && !SUPABASE.anonKey) SUPABASE.anonKey = SUPABASE.key;

  var SESSION_KEY = 'oa_session';      /* access + refresh token, this browser only */
  var DRAFT_TTL = 900;                 /* seconds between saves on the server */

  var state = {
    content: null,      /* the draft being edited */
    published: null,    /* what the public site is showing */
    tab: 'brand',
    dirty: false,
    authed: false,
    user: null,         /* { id, email } */
    role: 'editor',
    aal: 'aal1',
    saveTimer: null,
    saving: false,
    lastSavedAt: null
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
  function deepMerge(base, patch) {
    Object.keys(patch || {}).forEach(function (k) {
      var v = patch[k];
      if (v && typeof v === 'object' && !Array.isArray(v) &&
          base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
        deepMerge(base[k], v);
      } else {
        base[k] = v;
      }
    });
    return base;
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

  function setStatus(text, pending) {
    var b = $('#statusBadge');
    if (!b) return;
    b.classList.toggle('dirty', !!pending);
    var t = $('#statusText');
    if (t) t.textContent = text;
  }

  /* every edit path in the portal calls this, so this is where the
     automatic save is scheduled. Nothing is left only in the browser. */
  function markDirty() {
    state.dirty = true;
    setStatus('Unsaved changes', true);
    var sa = $('#savedAt');
    if (sa) sa.textContent = 'Saving shortly';
    queueSave();
    var el = $('#publishState');
    if (el) {
      el.textContent = 'This version has changes that are not on the website yet.';
      el.className = 'publish-state is-behind';
    }
  }

  function markSaved() {
    state.dirty = false;
    setStatus('Saved', false);
    var sa = $('#savedAt');
    if (sa) {
      var when = state.lastSavedAt || (state.draftAt ? new Date(state.draftAt) : new Date());
      sa.textContent = 'Saved to the server at ' +
        when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    markPublished();
  }

  /* stable stringify: key order must not decide whether we say "live" */
  function stable(o) {
    if (o === null || typeof o !== 'object') return JSON.stringify(o);
    if (Array.isArray(o)) return '[' + o.map(stable).join(',') + ']';
    return '{' + Object.keys(o).sort().filter(function (k) {
      return k !== 'addressLinesText' && k !== 'hoursLinesText';   /* editor-only helpers */
    }).map(function (k) { return JSON.stringify(k) + ':' + stable(o[k]); }).join(',') + '}';
  }

  /* a clear signal of whether the public site matches the draft */
  function markPublished() {
    var el = $('#publishState');
    if (!el) return;
    var same = state.published && stable(state.published) === stable(state.content);
    el.textContent = same
      ? 'The website is showing this version.'
      : 'The website is showing an earlier version. Press Publish to update it.';
    el.className = 'publish-state ' + (same ? 'is-live' : 'is-behind');
  }

  /* ------------------------------------------------------------------ */
  /* storage                                                             */
  /* ------------------------------------------------------------------ */
  /* the starting text, from the site's own defaults */
  function defaults() { return clone(window.OA_DEFAULTS || {}); }

  /* ------------------------------------------------------------------ */
  /* account and server                                                  */
  /* ------------------------------------------------------------------ */
  function api(path, opts) {
    opts = opts || {};
    var h = opts.headers || {};
    h.apikey = SUPABASE.anonKey;
    h['Content-Type'] = 'application/json';
    if (state.tokens && state.tokens.access_token) {
      h.Authorization = 'Bearer ' + state.tokens.access_token;
    } else {
      h.Authorization = 'Bearer ' + SUPABASE.anonKey;
    }
    if (opts.prefer) h.Prefer = opts.prefer;
    return fetch(SUPABASE.url + path, {
      method: opts.method || 'GET',
      headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) {
          var err = new Error((j && (j.message || j.msg || j.error_description)) || ('Request failed (' + r.status + ')'));
          err.status = r.status;
          err.body = j;
          throw err;
        }
        return j;
      });
    });
  }

  function readSession() {
    try {
      var s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      if (!s || !s.access_token) return null;
      state.tokens = s;
      return s;
    } catch (e) { return null; }
  }
  function writeSession(t) {
    state.tokens = t;
    try {
      if (t) localStorage.setItem(SESSION_KEY, JSON.stringify(t));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }
  function endSession() {
    if (state.tokens && state.tokens.access_token) {
      api('/auth/v1/logout', { method: 'POST' }).catch(function () {});
    }
    writeSession(null);
    state.authed = false;
    state.user = null;
  }

  /* sign in: email + password, then a six-digit code if the account has
     two-step verification switched on */
  function signIn(email, pw, errEl) {
    errEl.classList.remove('show');
    return fetch(SUPABASE.url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE.anonKey },
      body: JSON.stringify({ email: email, password: pw })
    }).then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (res) {
      if (!res.ok) {
        var m = (res.j && (res.j.error_description || res.j.msg)) || '';
        errEl.textContent = /invalid/i.test(m)
          ? 'That email and password do not match an account.'
          : (m || 'Sign-in was not accepted.');
        errEl.classList.add('show');
        return false;
      }
      writeSession(res.j);
      return afterSignIn(errEl);
    }).catch(function () {
      errEl.textContent = 'Could not reach the server. Check the connection and try again.';
      errEl.classList.add('show');
      return false;
    });
  }

  function afterSignIn(errEl) {
    return api('/auth/v1/user').then(function (u) {
      state.user = { id: u.id, email: u.email };
      state.factors = u.factors || [];
      state.aal = u.aal || 'aal1';
      return loadStaff();
    }).then(function () {
      return checkMfa();
    }).then(function (needMfa) {
      if (needMfa) {
        $('#mfaStep').style.display = 'block';
        $('#signinBtn').style.display = 'none';
        errEl.classList.remove('show');
        return false;
      }
      return enterApp();
    });
  }

  function checkMfa() {
    var verified = (state.factors || []).filter(function (f) {
      return f.status === 'verified' && f.factor_type === 'totp';
    });
    if (!verified.length) return Promise.resolve(false);
    state.mfaFactorId = verified[0].id;
    return Promise.resolve(true);
  }

  function verifyMfa(code, errEl) {
    errEl.classList.remove('show');
    if (!/^\d{6}$/.test(code)) {
      errEl.textContent = 'Enter the six-digit code from your authenticator app.';
      errEl.classList.add('show');
      return Promise.resolve();
    }
    var challenge;
    return api('/auth/v1/factors/' + state.mfaFactorId + '/challenge', { method: 'POST', body: {} })
      .then(function (c) {
        challenge = c.id;
        return api('/auth/v1/factors/' + state.mfaFactorId + '/verify', {
          method: 'POST',
          body: { challenge_id: challenge, code: code }
        });
      })
      .then(function (res) {
        if (res && res.access_token) writeSession(res);
        $('#mfaStep').style.display = 'none';
        return enterApp();
      })
      .catch(function (e) {
        errEl.textContent = 'That code was not accepted. Check your authenticator app and try again.';
        errEl.classList.add('show');
      });
  }

  /* who is this, and what may they do? */
  function loadStaff() {
    return api('/rest/v1/staff?select=role,full_name,is_active&user_id=eq.' + state.user.id)
      .then(function (rows) {
        var row = rows && rows[0];
        if (!row || !row.is_active) {
          throw new Error('This account is not on the staff list. Ask the administrator to add it.');
        }
        state.role = row.role;
        state.name = row.full_name || state.user.email;
        state.mfaRequired = true;
        return row;
      });
  }

  function enterApp() {
    return loadContent().then(function () {
      state.authed = true;
      showApp();
      return true;
    });
  }

  /* ------------------------------------------------------------------ */
  /* content: draft on the server, published copy beside it              */
  /* ------------------------------------------------------------------ */
  function loadContent() {
    return Promise.all([
      api('/rest/v1/site_content?select=content,updated_at&state=eq.draft'),
      api('/rest/v1/site_content?select=content,updated_at&state=eq.published')
    ]).then(function (res) {
      var d = res[0] && res[0][0];
      var p = res[1] && res[1][0];

      /* layer the stored draft over the shipped defaults so a new field
         added later never turns up blank */
      var base = clone(window.OA_DEFAULTS || {});
      state.content = d ? deepMerge(base, d.content) : base;
      state.published = p ? p.content : clone(state.content);
      state.publishedAt = p ? p.updated_at : null;
      state.draftAt = d ? d.updated_at : null;
      syncListsFromArrays();
      markSaved();
      return state.content;
    }).catch(function (e) {
      toast('Could not load the site content: ' + e.message, true);
      state.content = clone(window.OA_DEFAULTS || {});
      syncListsFromArrays();
      return state.content;
    });
  }

  function saveDraft(reason) {
    if (!state.authed) return Promise.resolve(false);
    state.saving = true;
    setStatus('Saving', true);
    return api('/rest/v1/site_content?state=eq.draft', {
      method: 'PATCH',
      prefer: 'return=representation',
      body: { content: state.content }
    }).then(function (rows) {
      if (!rows || !rows.length) {
        /* no draft row yet: create it */
        return api('/rest/v1/site_content', {
          method: 'POST', prefer: 'return=representation',
          body: [{ state: 'draft', content: state.content }]
        });
      }
      return rows;
    }).then(function () {
      state.dirty = false;
      state.saving = false;
      state.lastSavedAt = new Date();
      state.draftAt = state.lastSavedAt.toISOString();
      markSaved();
      logAction('saved draft', reason || '');
      return true;
    }).catch(function (e) {
      state.saving = false;
      setStatus('Not saved', false);
      toast('The change could not be saved: ' + e.message, true);
      return false;
    });
  }

  function queueSave() {
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(function () { saveDraft('automatic'); }, 1200);
  }

  function logAction(action, detail) {
    if (!state.authed) return;
    api('/rest/v1/audit_log', {
      method: 'POST', prefer: 'return=minimal',
      body: [{ action: action, detail: detail || null, actor_email: state.user ? state.user.email : null }]
    }).catch(function () {});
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
        '<p>The website keeps a copy of every version in the database. Nothing needs to be downloaded or uploaded.</p></header>' +
        '<div class="row"><button class="addbtn" type="button" id="dlBackup">Download a copy of the text (for your own records)</button>' +
        '<p class="help">This is a plain file you can keep. To put a version back on the site, use Version history.</p></div>' +
        '<div class="row"><button class="addbtn" type="button" id="goHistory">Open version history</button></div>' +
        '</div>';
    },

    account: function () {
      return '<div class="panel"><header><h2>My account</h2>' +
        '<p>Signed in as ' + esc(state.user ? state.user.email : '') + '. Role: ' +
        (state.role === 'admin' ? 'administrator' : 'editor') + '.</p></header>' +
        '<div class="row"><label for="pw1">New password</label><input class="in" id="pw1" type="password" autocomplete="new-password"></div>' +
        '<div class="row"><label for="pw2">Repeat it</label><input class="in" id="pw2" type="password" autocomplete="new-password"></div>' +
        '<div class="row"><button class="addbtn" type="button" id="savePw">Save the new password</button></div>' +
        '<p class="help">Use at least eight characters. The new password takes effect immediately and is not written anywhere in this page.</p>' +
        '<div class="row"><h3>Two-step verification</h3>' +
        '<p class="help">Adds a six-digit code from an authenticator app. Once it is switched on, changing the website requires that code as well as the password.</p>' +
        '<button class="addbtn" type="button" id="startMfa">Set up two-step verification</button>' +
        '<div id="mfaSetup"></div></div>' +
        '</div>';
    },

    history: function () {
      return '<div class="panel"><header><h2>Version history</h2>' +
        '<p>Every save is kept. Put an earlier version back in the editor, or send one straight to the website.</p></header>' +
        '<div id="historyList"><p class="help">Loading...</p></div></div>';
    },

    people: function () {
      return '<div class="panel"><header><h2>People and access</h2>' +
        '<p>Administrators can change everything and publish. Editors can prepare text, but cannot put it on the website.</p></header>' +
        '<div id="peopleList"><p class="help">Loading...</p></div>' +
        '<p class="help">To add somebody, create their account in the Supabase dashboard under Authentication, then add them here with the role you want them to have.</p></div>';
    },

    activity: function () {
      return '<div class="panel"><header><h2>Change log</h2>' +
        '<p>A record of who saved, published or changed access, and when.</p></header>' +
        '<div id="activityList"><p class="help">Loading...</p></div></div>';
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
    var gh = $('#goHistory', host);
    if (gh) gh.addEventListener('click', function () { state.tab = 'history'; render(); loadHistory(); });

    /* password */
    var savePw = $('#savePw', host);
    if (savePw) savePw.addEventListener('click', function () {
      var a = $('#pw1').value, b = $('#pw2').value;
      if (a.length < 8) return toast('Use at least eight characters.', true);
      if (a !== b) return toast('The two passwords do not match.', true);
      savePw.disabled = true;
      api('/auth/v1/user', { method: 'PUT', body: { password: a } })
        .then(function () {
          toast('Password changed. It applies from the next sign-in.');
          logAction('changed own password');
          $('#pw1').value = ''; $('#pw2').value = '';
        })
        .catch(function (e) { toast('Could not change the password: ' + e.message, true); })
        .then(function () { savePw.disabled = false; });
    });

    var startMfa = $('#startMfa', host);
    if (startMfa) startMfa.addEventListener('click', function () {
      startMfa.disabled = true;
      api('/auth/v1/factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'Content Manager' } })
        .then(function (f) {
          state.mfaFactorId = f.id;
          var secret = (f.totp && f.totp.secret) || '';
          var uri = (f.totp && f.totp.uri) || '';
          var box = $('#mfaSetup');
          box.innerHTML =
            '<div class="row"><h3>Step 1</h3>' +
            '<p class="help">Open your authenticator app and add a new account with this key:</p>' +
            '<code class="secret" id="mfaSecret">' + esc(secret.replace(/(.{4})/g, '$1 ')) + '</code>' +
            '<p class="help">' + (uri ? 'Or open this link on the phone that has the app: <a href="' + esc(uri) + '">add to authenticator</a>.' : '') + '</p></div>' +
            '<div class="row"><h3>Step 2</h3><label for="mfaConfirm">Enter the six-digit code the app shows</label>' +
            '<input class="in" id="mfaConfirm" inputmode="numeric" maxlength="6" placeholder="000000">' +
            '<button class="addbtn" type="button" id="mfaConfirmBtn">Turn on two-step verification</button></div>';
          $('#mfaConfirmBtn').addEventListener('click', function () {
            var code = $('#mfaConfirm').value.trim();
            api('/auth/v1/factors/' + f.id + '/challenge', { method: 'POST', body: {} })
              .then(function (c) {
                return api('/auth/v1/factors/' + f.id + '/verify', { method: 'POST', body: { challenge_id: c.id, code: code } });
              })
              .then(function (res) {
                if (res && res.access_token) writeSession(res);
                toast('Two-step verification is on. You will be asked for a code at each sign-in.');
                logAction('enabled two-step verification');
                box.innerHTML = '<p class="help">Two-step verification is switched on for this account.</p>';
              })
              .catch(function (e) { toast('That code was not accepted: ' + e.message, true); });
          });
        })
        .catch(function (e) {
          toast('Could not start the setup: ' + e.message, true);
          startMfa.disabled = false;
        });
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

  /* the portal never writes the website itself: every keystroke is a
     draft saved to the database, and the public site only changes when
     somebody presses Publish */
  function save() {
    syncLists();
    pushPreview();
    state.dirty = true;
    markDirty();
    return true;
  }

  function publish() {
    syncLists();
    pushPreview();

    if (state.role !== 'admin') {
      toast('Only an administrator can publish. Your work is saved as a draft.', true);
      return;
    }

    var busy = $('#publishBtn');
    busy.disabled = true;
    busy.textContent = 'Publishing';

    saveDraft('before publish').then(function (ok) {
      if (!ok) throw new Error('the draft could not be saved');
      return api('/rest/v1/site_content?state=eq.published', {
        method: 'PATCH', prefer: 'return=representation',
        body: { content: state.content }
      });
    }).then(function () {
      state.published = clone(state.content);
      state.publishedAt = new Date().toISOString();
      logAction('published', 'site updated');
      markPublished();
      refreshPreviewLive();
      toast('Published. The website is now showing these words.');
      return loadHistory(true);
    }).catch(function (e) {
      toast('Could not publish: ' + e.message, true);
    }).then(function () {
      busy.disabled = false;
      busy.textContent = 'Publish';
    });
  }

  /* reload the public page so the person publishing sees exactly what a
     visitor sees, including anything the database changed */
  function refreshPreviewLive() {
    var f = $('#preview');
    if (f) { f.src = f.src.split('#')[0]; }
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
    var w = $('#whoAmI');
    if (w) w.textContent = (state.name || '') + ' \u00b7 ' + (state.role === 'admin' ? 'Administrator' : 'Editor');
    if (state.role !== 'admin') {
      var pb = $('#publishBtn');
      if (pb) { pb.textContent = 'Ask to publish'; pb.classList.remove('primary'); }
    }
    render();
  }

  function boot() {
    state.content = clone(window.OA_DEFAULTS || {});
    syncListsFromArrays();

    var f = $('#preview');
    if (f) f.addEventListener('load', function () {
      /* the editor owns the draft: paint it into the frame on every load,
         so the preview shows saved work and unsaved work alike. It is sent
         twice because the frame may still be settling when the load event
         fires on a slow connection. */
      if (!state.authed || !state.content) return;
      pushPreview();
      setTimeout(pushPreview, 350);
    });

    /* resume an earlier session if the token is still good */
    if (readSession()) {
      api('/auth/v1/user').then(function (u) {
        state.user = { id: u.id, email: u.email };
        state.factors = u.factors || [];
        state.aal = u.aal || 'aal1';
        return loadStaff().then(function () {
          var verified = state.factors.filter(function (x) {
            return x.status === 'verified' && x.factor_type === 'totp';
          });
          if (!verified.length) return enterApp();
          state.mfaFactorId = verified[0].id;
          if (state.aal === 'aal2') return enterApp();
          /* the password was accepted but the second step was not done */
          $('#signin').style.display = '';
          $('#mfaStep').style.display = 'block';
          $('#signinBtn').style.display = 'none';
          var e = $('#signinError');
          e.textContent = 'Enter the six-digit code from your authenticator app to continue.';
          e.classList.add('show');
        });
      }).catch(function () {
        endSession();
      });
    } else {
      api('/rest/v1/site_content?select=state&state=eq.published')
        .then(function () { $('#signinHint').textContent = 'Access is limited to staff accounts. Forgotten passwords are reset by an administrator.'; })
        .catch(function () {
          $('#signinHint').textContent = 'The content service could not be reached. Check the connection and reload this page.';
        });
    }

    $('#signinForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var email = $('#email').value.trim();
      var pw = $('#password').value;
      var err = $('#signinError');
      err.classList.remove('show');
      if (!email) { err.textContent = 'Enter your email address.'; err.classList.add('show'); return; }
      if (!pw) { err.textContent = 'Enter your password.'; err.classList.add('show'); return; }
      var btn = $('#signinBtn');
      btn.disabled = true; btn.textContent = 'Signing in';
      signIn(email, pw, err).then(function () {
        btn.disabled = false; btn.textContent = 'Sign in';
      });
    });

    var mb = $('#mfaBtn');
    if (mb) mb.addEventListener('click', function () {
      verifyMfa($('#mfaCode').value.trim(), $('#signinError'));
    });

    $$('#sideNav button[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.tab = b.dataset.tab;
        render();
        if (state.tab === 'history') loadHistory();
        if (state.tab === 'people') loadPeople();
        if (state.tab === 'activity') loadActivity();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    $('#publishBtn').addEventListener('click', function () {
      if (state.role !== 'admin') {
        toast('Only an administrator can publish. Your work is saved as a draft and an administrator can publish it.', true);
        return;
      }
      confirmBox('Publish these words?',
        'The public website will show this version as soon as you confirm. A copy of the previous version is kept in the version history.',
        'Publish now').then(function (ok) { if (ok) publish(); });
    });

    $('#previewBtn').addEventListener('click', function () {
      pushPreview();
      toast('Preview refreshed.');
    });

    $('#signoutBtn').addEventListener('click', function () {
      clearTimeout(state.saveTimer);
      if (state.dirty) saveDraft('on sign out');
      endSession();
      setTimeout(function () { location.reload(); }, 250);
    });

    window.addEventListener('beforeunload', function (e) {
      if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
    });

    /* save immediately when the tab is hidden, so nothing is ever lost */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.dirty) { clearTimeout(state.saveTimer); saveDraft('tab hidden'); }
    });
  }

  /* ------------------------------------------------------------------ */
  /* version history / people / change log                               */
  /* ------------------------------------------------------------------ */
  var historyCache = [];
  function loadHistory() {
    return api('/rest/v1/site_content_history?select=id,state,saved_at,saved_by,note&order=saved_at.desc&limit=40')
      .then(function (rows) {
        historyCache = rows || [];
        var host = $('#historyList');
        if (!host) return;
        if (!historyCache.length) { host.innerHTML = '<p class="help">No saved versions yet.</p>'; return; }
        host.innerHTML = historyCache.map(function (r) {
          var when = new Date(r.saved_at).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
          var label = r.state === 'published' ? 'Published version' : 'Draft saved';
          return '<div class="hist-row">' +
            '<div><strong>' + esc(label) + '</strong><span class="muted">' + esc(when) + '</span></div>' +
            '<div class="hist-actions">' +
              (state.role === 'admin'
                ? '<button class="addbtn small" type="button" data-restore="' + r.id + '">Put back in editor</button>' +
                  '<button class="addbtn small primary" type="button" data-republish="' + r.id + '">Publish this version</button>'
                : '') +
            '</div></div>';
        }).join('');

        $$('[data-restore]', host).forEach(function (b) {
          b.addEventListener('click', function () {
            api('/rest/v1/rpc/restore_version', { method: 'POST', body: { p_history_id: Number(b.dataset.restore) } })
              .then(function (content) {
                state.content = deepMerge(clone(window.OA_DEFAULTS || {}), content);
                syncListsFromArrays();
                render(); pushPreview(); markSaved();
                toast('That version is back in the editor. Press Publish to make it live.');
                logAction('restored version', 'history id ' + b.dataset.restore);
              })
              .catch(function (e) { toast('Could not restore: ' + e.message, true); });
          });
        });
        $$('[data-republish]', host).forEach(function (b) {
          b.addEventListener('click', function () {
            confirmBox('Publish this version?', 'The version saved at that time will go live immediately.', 'Publish it').then(function (ok) {
              if (!ok) return;
              api('/rest/v1/rpc/publish_version', { method: 'POST', body: { p_history_id: Number(b.dataset.republish) } })
                .then(function (content) {
                  state.content = deepMerge(clone(window.OA_DEFAULTS || {}), content);
                  state.published = clone(state.content);
                  syncListsFromArrays(); render(); refreshPreviewLive();
                  markSaved();
                  toast('That version is now live.');
                  logAction('published old version', 'history id ' + b.dataset.republish);
                })
                .catch(function (e) { toast('Could not publish: ' + e.message, true); });
            });
          });
        });
      })
      .catch(function (e) {
        var host = $('#historyList');
        if (host) host.innerHTML = '<p class="help">Could not load the history: ' + esc(e.message) + '</p>';
      });
  }

  function loadPeople() {
    var host = $('#peopleList');
    if (!host) return;
    if (state.role !== 'admin') { host.innerHTML = '<p class="help">Only an administrator can see this page.</p>'; return; }
    api('/rest/v1/staff?select=user_id,email,full_name,role,is_active,created_at&order=created_at')
      .then(function (rows) {
        host.innerHTML = (rows || []).map(function (r) {
          var me = state.user && r.user_id === state.user.id;
          return '<div class="hist-row"><div><strong>' + esc(r.full_name || r.email) + '</strong>' +
            '<span class="muted">' + esc(r.email) + (me ? ' (you)' : '') + '</span></div>' +
            '<div class="hist-actions">' +
            '<select data-role="' + r.user_id + '"' + (me ? ' disabled' : '') + '>' +
              '<option value="editor"' + (r.role === 'editor' ? ' selected' : '') + '>Editor</option>' +
              '<option value="admin"' + (r.role === 'admin' ? ' selected' : '') + '>Administrator</option>' +
            '</select>' +
            (me ? '' : '<button class="addbtn small" type="button" data-toggle="' + r.user_id + '" data-active="' + r.is_active + '">' +
              (r.is_active ? 'Suspend access' : 'Restore access') + '</button>') +
            '</div></div>';
        }).join('');
        $$('[data-role]', host).forEach(function (sel) {
          sel.addEventListener('change', function () {
            api('/rest/v1/staff?user_id=eq.' + sel.dataset.role, { method: 'PATCH', prefer: 'return=minimal', body: { role: sel.value } })
              .then(function () { toast('Role updated.'); logAction('changed role', sel.dataset.role + ' -> ' + sel.value); })
              .catch(function (e) { toast('Could not change the role: ' + e.message, true); });
          });
        });
        $$('[data-toggle]', host).forEach(function (b) {
          b.addEventListener('click', function () {
            var next = b.dataset.active !== 'true';
            api('/rest/v1/staff?user_id=eq.' + b.dataset.toggle, { method: 'PATCH', prefer: 'return=minimal', body: { is_active: next } })
              .then(function () { loadPeople(); toast(next ? 'Access restored.' : 'Access suspended.'); })
              .catch(function (e) { toast('Could not update: ' + e.message, true); });
          });
        });
      })
      .catch(function (e) {
        host.innerHTML = '<p class="help">Could not load the list: ' + esc(e.message) + '</p>';
      });
  }

  function loadActivity() {
    var host = $('#activityList');
    if (!host) return;
    if (state.role !== 'admin') { host.innerHTML = '<p class="help">Only an administrator can see this page.</p>'; return; }
    api('/rest/v1/audit_log?select=at,actor_email,action,detail&order=at.desc&limit=60')
      .then(function (rows) {
        if (!rows || !rows.length) { host.innerHTML = '<p class="help">Nothing recorded yet.</p>'; return; }
        host.innerHTML = rows.map(function (r) {
          var when = new Date(r.at).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
          return '<div class="hist-row"><div><strong>' + esc(r.actor_email || 'unknown') + '</strong>' +
            '<span class="muted">' + esc(r.action) + (r.detail ? ' \u00b7 ' + esc(r.detail) : '') + '</span></div>' +
            '<div class="hist-actions muted">' + esc(when) + '</div></div>';
        }).join('');
      })
      .catch(function (e) { host.innerHTML = '<p class="help">Could not load the log: ' + esc(e.message) + '</p>'; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
