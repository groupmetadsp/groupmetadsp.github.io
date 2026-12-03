(() => {
  const script = document.currentScript;
  const tool = script.dataset.tool;
  const config = window.platformToolStatisticsConfig;
  let browserId;
  let pending;
  const last = new Map();
  const enabled = Boolean(config?.url && config?.publishableKey && window.crypto?.randomUUID);

  function record(kind, toolId) {
    if (!enabled || !toolId) return;
    try {
      if (!browserId) {
        browserId = localStorage.getItem('platform-tool-browser-id');
        if (!browserId) {
          browserId = crypto.randomUUID();
          localStorage.setItem('platform-tool-browser-id', browserId);
        }
      }
      fetch(new URL('/rest/v1/rpc/platform_tool_event', config.url), {
        method: 'POST',
        keepalive: true,
        credentials: 'omit',
        headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: crypto.randomUUID(), tool_id: toolId, browser_id: browserId, kind })
      }).catch(() => {});
    } catch {
      // An unavailable counter must never interrupt a tool.
    }
  }

  function flush() {
    if (!pending) return;
    clearTimeout(pending.timer);
    record('result', pending.toolId);
    pending = null;
  }

  window.platformToolUsage = {
    visit(toolId = tool) { record('visit', toolId); },
    result(toolId = tool) { record('result', toolId); },
    automaticResult(snapshot, valid = true, channel = 'main') {
      if (!enabled || !tool) return;
      let signature;
      try { signature = JSON.stringify(snapshot); } catch { return; }
      const previous = last.get(channel);
      last.set(channel, signature);
      if (!valid) {
        clearTimeout(pending?.timer);
        pending = null;
        return;
      }
      if (previous === undefined || previous === signature) return;
      clearTimeout(pending?.timer);
      pending = { toolId: tool, timer: setTimeout(flush, 800) };
    }
  };

  window.addEventListener('pagehide', flush);
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  if (tool && !(script.hasAttribute('data-shell-managed') && embedded)) window.platformToolUsage.visit();
})();
