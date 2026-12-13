// Keep only the v1 projection; the surrounding subscription contains credentials.
export function deviceSummary(extension) {
  if (extension?.version !== 1) return null;
  const online = extension.online;
  if (online?.window_seconds !== 300 || !Number.isSafeInteger(online.count) || online.count < 0 ||
      !Number.isSafeInteger(online.updated_at) || online.updated_at <= 0 || online.updated_at > 8.64e12) return null;
  return { count: online.count, updatedAt: online.updated_at * 1000 };
}

export function deviceDetails(extension) {
  if (extension?.version !== 1) return null;
  const id = extension.current_session_id;
  const currentId = typeof id === 'string' && /^[1-9]\d*$/.test(id) ? id : null;
  const summary = deviceSummary(extension);
  const online = extension.online;
  const unavailable = { currentId, online: null };
  if (!summary || !Array.isArray(online.items) || online.items.length !== Math.min(100, summary.count)) return unavailable;

  const items = [];
  const seen = new Set();
  for (const row of online.items) {
    if (typeof row?.ip !== 'string' || !/^[0-9a-f:.]{2,45}$/i.test(row.ip) || seen.has(row.ip) ||
        !Number.isSafeInteger(row.last_seen_at) || row.last_seen_at > online.updated_at ||
        row.last_seen_at < online.updated_at - online.window_seconds || !Array.isArray(row.nodes)) return unavailable;
    seen.add(row.ip);
    items.push({
      ip: row.ip,
      nodes: row.nodes.filter(name => typeof name === 'string' && name.trim()),
      lastSeen: row.last_seen_at * 1000,
      location: typeof row.location === 'string' ? row.location.trim() : ''
    });
  }
  return { currentId, online: { ...summary, items } };
}
