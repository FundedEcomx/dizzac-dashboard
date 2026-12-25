// Live feed: read-only viewer for public.live_feed_events.
// Loaded last (after 04-feed-ui.js and 06-render-shell.js).
//
// Safety rules for this file:
//   - Rows are held in memory only. Nothing is written back to the table.
//   - state.liveFeed is never modified, so this cannot leak into dashboard_state
//     or trigger a sync. This file does not call the cloud save function.
//   - If the table is missing or the caller cannot read it, nothing is defined
//     and the dashboard behaves exactly as it does today.

(function () {
  'use strict';

  const POLL_MS = 60000;          // every 60 seconds
  const PAGE_SIZE = 50;
  const MAX_ROWS = 100;
  const SEEN_KEY = 'dz_feed_seen';

  let rows = [];
  let seen = Object.create(null);
  let lastSeenAt = null;
  let ready = false;
  let loading = false;
  let retryTimer = null;
  let intervalStarted = false;

  function rowKey(row) {
    if (!row) return null;
    if (row.id !== null && row.id !== undefined) return 'id:' + row.id;
    if (row.external_id) return 'ext:' + row.source + ':' + row.external_id;
    return null;
  }

  function toView(row) {
    const meta = row.meta || {};
    const extraSources = Array.isArray(meta.sources) ? meta.sources : [];
    return {
      time: row.created_at,
      type: row.event_type === 'price' ? 'price' : (row.event_type === 'news' ? 'news' : 'system'),
      headline: row.headline,
      message: row.headline,
      summary: row.summary || '',
      link: row.link || '',
      sources: row.link ? [{ url: row.link, title: row.source || 'Live feed' }] : [],
      socials: Array.isArray(row.socials) ? row.socials : [],
      source: row.source || 'Live feed',
      externalId: row.external_id || null,
      remoteId: row.id !== null && row.id !== undefined ? row.id : null,
      importance: Number(meta.importance || 0),
      aiSummary: meta.ai_summary || '',
      sourceNames: extraSources,
      sourceCount: Number(meta.source_count || 1),
      merged: !!meta.merged
    };
  }

  // Merged newest-first view used by renderFeedBody(). Falls back to local
  // items when the remote table is unavailable or has nothing new.
  function mergedItems() {
    const local = (typeof state !== 'undefined' && Array.isArray(state.liveFeed))
      ? state.liveFeed.slice()
      : [];
    const remote = rows.map(toView);
    if (!remote.length) return local.slice(0, 100);

    const localOnly = local.filter(item => {
      const t = new Date(item.time || 0).getTime();
      return !remote.some(r => r.headline === item.headline &&
        Math.abs(new Date(r.time || 0).getTime() - t) < 5000);
    });

    return remote.concat(localOnly)
      .sort((a, b) => (Number(b.importance || 0) - Number(a.importance || 0))
        || new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime())
      .slice(0, MAX_ROWS);
  }

  function fetchRows(after) {
    const params = new URLSearchParams();
    params.set('select', 'id,created_at,event_type,headline,summary,link,socials,source,external_id');
    params.set('order', 'created_at.desc');
    params.set('limit', String(PAGE_SIZE));
    if (after) params.set('created_at', 'gt.' + after);

    return apiFetch('live_feed_events?' + params.toString()).then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json().then(data => Array.isArray(data) ? data : []);
    });
  }

  function init() {
    if (ready || loading) return;
    if (typeof getSession !== 'function' || !getSession()) return;

    loading = true;
    fetchRows(null).then(first => {
      rows = first.slice(0, MAX_ROWS);
      seen = Object.create(null);
      rows.forEach(row => {
        const key = rowKey(row);
        if (key) seen[key] = true;
      });
      lastSeenAt = rows.length ? rows[0].created_at : null;

      // First load: everything already in the table counts as seen, so the
      // badge does not flood and nothing pops up. Mark the newest row time.
      try { localStorage.setItem(SEEN_KEY, lastSeenAt || new Date().toISOString()); } catch (e) {}

      ready = true;
      loading = false;
      window.getLiveFeedItems = mergedItems;
      if (typeof renderFeedBody === 'function') renderFeedBody();
    }).catch(err => {
      loading = false;
      const msg = String(err && err.message ? err.message : err);
      // Missing table, no grant, or no session: stay quiet, keep the dashboard
      // running exactly as before, and stop retrying so we do not hammer it.
      if (/PGRST205|HTTP 404|HTTP 401|HTTP 403/.test(msg)) {
        console.warn('[live-feed] disabled:', msg);
        return;
      }
      console.warn('[live-feed] load failed, will retry:', msg);
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(init, 60000);
    });
  }

  function poll() {
    if (!ready || loading) return;
    if (typeof getSession !== 'function' || !getSession()) return;
    if (document.visibilityState === 'hidden') return;

    loading = true;
    fetchRows(lastSeenAt).then(fresh => {
      loading = false;
      if (!fresh.length) return;

      let added = 0;
      fresh.forEach(row => {
        const key = rowKey(row);
        if (!key || seen[key]) return;
        seen[key] = true;
        rows.unshift(row);
        added++;
      });
      if (!added) return;

      if (rows.length > MAX_ROWS) rows = rows.slice(0, MAX_ROWS);
      if (fresh[0] && fresh[0].created_at) lastSeenAt = fresh[0].created_at;

      if (typeof renderFeedBody === 'function') renderFeedBody();
      if (typeof updateBadges === 'function') updateBadges();

      // One toast per poll batch, never per item, and never on first load.
      if (document.visibilityState === 'visible') {
        showToast(added + ' new live feed item' + (added === 1 ? '' : 's'), 'info');
      }
    }).catch(err => {
      loading = false;
      const msg = String(err && err.message ? err.message : err);
      if (/PGRST205|HTTP 404|HTTP 401|HTTP 403/.test(msg)) {
        console.warn('[live-feed] disabled during poll:', msg);
        ready = false;
        // Remove the getter so 04-feed-ui.js falls back to local state only.
        window.getLiveFeedItems = undefined;
      } else {
        console.warn('[live-feed] poll failed:', msg);
      }
    });
  }

  function boot() {
    if (intervalStarted) return;
    intervalStarted = true;
    init();
    setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (ready) poll(); else init();
    });
    window.addEventListener('focus', () => {
      if (ready) poll(); else init();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();