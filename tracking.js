(function () {
  var STORAGE_KEY = 'fmk_attribution_v1';
  var TRACKED_PARAMS = ['pin', 'embed', 'utm_source', 'utm_medium', 'utm_campaign', 'ref'];

  function readStorage() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function writeStorage(data) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function captureParams() {
    var data = readStorage();
    var search = new URLSearchParams(window.location.search);
    var updated = false;

    TRACKED_PARAMS.forEach(function (key) {
      var val = search.get(key);
      if (val && val.trim()) {
        data[key] = val.trim().slice(0, 64);
        updated = true;
      }
    });

    if (!data.landing && (updated || document.referrer)) {
      data.landing = window.location.pathname;
      if (document.referrer) {
        try {
          var refHost = new URL(document.referrer).hostname;
          if (refHost && refHost !== window.location.hostname) {
            data.referrer = refHost.slice(0, 80);
          }
        } catch (e) {}
      }
      updated = true;
    }

    if (updated) writeStorage(data);
    return data;
  }

  function buildSubId(data) {
    if (data.pin) return 'pin_' + data.pin.replace(/[^a-zA-Z0-9_-]/g, '');
    if (data.embed) return 'embed_' + data.embed.replace(/[^a-zA-Z0-9_-]/g, '');
    if (data.utm_source) return 'src_' + data.utm_source.replace(/[^a-zA-Z0-9_-]/g, '');
    if (data.ref) return 'ref_' + data.ref.replace(/[^a-zA-Z0-9_-]/g, '');
    return 'organic';
  }

  function decorateAffiliateLinks(data) {
    var subId = buildSubId(data);
    var links = document.querySelectorAll('a[data-aff]');
    links.forEach(function (link) {
      try {
        var href = link.getAttribute('href');
        if (!href || href === '#') return;
        var url = new URL(href, window.location.origin);
        var paramName = link.getAttribute('data-subparam') || 'subid';
        url.searchParams.set(paramName, subId);
        link.setAttribute('href', url.toString());
        link.setAttribute('data-subid', subId);
      } catch (e) {}
    });
  }

  var state = captureParams();
  window.FMKTracking = {
    getData: function () { return readStorage(); },
    getSubId: function () { return buildSubId(readStorage()); },
    refreshLinks: function () { decorateAffiliateLinks(readStorage()); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      decorateAffiliateLinks(state);
    });
  } else {
    decorateAffiliateLinks(state);
  }
})();
