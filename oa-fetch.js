/* =====================================================================
   O. ABAYOMI & ASSOCIATES
   Published-content loader.

   The website paints instantly from the copy embedded in the page, then
   asks the database for the currently published version. If the firm has
   published an update since the page was last built, the page repaints
   with it. The database is read-only for the public and returns nothing
   but the published version.

   If the request fails (offline, blocked, slow), the embedded copy stays
   on screen. A visitor never sees an empty page.
   ===================================================================== */
(function () {
  'use strict';

  var CFG = window.OA_CONFIG;
  if (!CFG || !CFG.url) return;

  /* only this page's own README: skip the fetch when the tab is hidden */
  function fetchPublished() {
    var url = CFG.url + '/rest/v1/site_content?state=eq.published&select=content,updated_at';
    var headers = { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key };

    var ctrl = null;
    var timer = null;
    try { ctrl = new AbortController(); } catch (e) {}

    var opts = { headers: headers, cache: 'no-store' };
    if (ctrl) {
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, 6000);
    }

    return fetch(url, opts)
      .then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (rows) {
        var row = rows && rows[0];
        if (!row || !row.content || typeof row.content !== 'object') return null;
        if (!Object.keys(row.content).length) return null;
        return row;
      });
  }

  function apply(row) {
    /* the content manager preview owns this window while it is being
       edited: never replace a draft that is on screen */
    if (window.OA_EDIT_MODE) return;
    var incoming = row.content;

    /* never let a published update blank out a section: merge over what
       the page already holds, so a missing key cannot erase a heading */
    var merged = window.OA_BOOTSTRAP
      ? deepMerge(JSON.parse(JSON.stringify(window.OA_BOOTSTRAP)), incoming)
      : incoming;

    window.OA_BOOTSTRAP = merged;
    window.OA_CONTENT = merged;
    window.OA_PUBLISHED_AT = row.updated_at || null;

    if (typeof window.OA_RENDER === 'function') {
      try { window.OA_RENDER(); } catch (e) {}
    }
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

  /* remember the last good answer so repeat visits repaint instantly */
  try {
    var cached = localStorage.getItem('oa_published_cache');
    if (cached) {
      var pc = JSON.parse(cached);
      if (pc && pc.content && typeof pc.content === 'object') {
        apply(pc);
        window.OA_CACHE_HIT = true;
      }
    }
  } catch (e) {}

  fetchPublished().then(function (row) {
    if (!row) return;
    apply(row);
    try {
      localStorage.setItem('oa_published_cache', JSON.stringify({
        content: row.content,
        updated_at: row.updated_at
      }));
    } catch (e) {}
  }).catch(function () { /* keep whatever is already painted */ });
})();
