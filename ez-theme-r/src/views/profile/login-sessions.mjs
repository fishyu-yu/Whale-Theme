const clientTypes = new Set(['app', 'web', 'unknown']);
const legacyAppUa = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const appMarker = /(?:^|\s)WhaleNetworkApp\/\d[\w.\-]*(?:\s+\(([a-z]+)\))?(?=\s|$)/i;
const nativePlatforms = { android: 'Android', ios: 'iOS', windows: 'Windows', macos: 'macOS', linux: 'Linux' };
const browsers = [
  ['Edge', /\b(?:edg|edga|edgios|edge)\//i],
  ['Opera', /\b(?:opr|opera)\//i],
  ['Samsung Internet', /\bsamsungbrowser\//i],
  ['Firefox', /\b(?:firefox|fxios)\//i],
  ['Chrome', /\b(?:chrome|crios|chromium)\//i],
  ['Safari', /\bsafari\//i],
];

const text = value => typeof value === 'string' ? value.trim() : '';
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function epochMillis(value) {
  if (typeof value === 'number' || (/^\d+$/.test(text(value)))) {
    const number = Number(value);
    const millis = number > 9_999_999_999 ? number : number * 1000;
    return Number.isSafeInteger(millis) && millis > 0 && millis <= 8.64e15 ? millis : null;
  }
  // Sanctum serializes dates with a UTC offset; also accept legacy SQL UTC dates.
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(raw)) return null;
  const iso = raw.replace(' ', 'T');
  const millis = Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(iso) ? iso : `${iso}Z`);
  return Number.isFinite(millis) ? millis : null;
}

function describeClient(session) {
  const ua = text(session.ua);
  const app = ua.match(appMarker);
  const browser = browsers.find(([, pattern]) => pattern.test(ua))?.[0] ?? null;
  const type = clientTypes.has(session.client_type) ? session.client_type
    : app ? 'app' : browser && ua !== legacyAppUa ? 'web' : 'unknown';

  let platform = null;
  if (type === 'app' && app) {
    // The old App's browser UA says Android even on desktop. Only use the
    // platform from the explicit App marker for a native login.
    platform = nativePlatforms[app[1]?.toLowerCase()] ?? null;
  } else if (type !== 'app' && ua !== legacyAppUa) {
    platform = [
      ['iPhone', /iphone/i], ['iPad', /ipad/i], ['iPod', /ipod/i],
      ['Android', /android/i], ['Windows', /windows/i],
      ['macOS', /macintosh|mac os/i], ['Linux', /linux/i],
    ].find(([, pattern]) => pattern.test(ua))?.[0] ?? null;
  }
  const form = /^(?:iPhone|iPad|iPod|iOS|Android)$/.test(platform) ? 'mobile'
    : /^(?:Windows|macOS|Linux)$/.test(platform) ? 'desktop' : 'browser';
  return { type, platform, browser: type === 'web' ? browser : null, form };
}

/** Accept the projected API rows, stock Sanctum arrays, and legacy keyed sessions. */
export function normalizeLoginSessions(data, now = Date.now()) {
  if (!Array.isArray(data) && !record(data)) throw new TypeError('Invalid login sessions response');
  const rows = Object.entries(data);
  const fields = ['id', 'ip', 'ua', 'client_type', 'login_at', 'created_at'];
  if (rows.some(([, row]) => !record(row) || !fields.some(field => Object.prototype.hasOwnProperty.call(row, field)))) {
    throw new TypeError('Invalid login session row');
  }
  return rows.flatMap(([key, row]) => {
    const expires = epochMillis(row.expires_at);
    if (expires !== null && expires <= now) return [];
    return [{
      id: String(row.id ?? key),
      ...describeClient(row),
      ip: text(row.ip) || null,
      loginTime: epochMillis(row.login_at) ?? epochMillis(row.created_at),
      current: row.is_current === true,
    }];
  }).sort((a, b) => (b.loginTime ?? -Infinity) - (a.loginTime ?? -Infinity));
}

// Older responses can be keyed by an array index. Only explicit Xboard IDs
// are safe to send back, and only one unambiguous marker permits bulk removal.
export function loginSessionList(data, currentId, xboard) {
  const rows = normalizeLoginSessions(data);
  const readonly = { rows, targets: [], canRemoveOthers: false };
  if (!xboard || !Array.isArray(data)) return readonly;
  const ids = new Set();
  for (const { id } of data) {
    if (!(typeof id === 'string' || Number.isSafeInteger(id)) || !/^[1-9]\d*$/.test(id) || ids.has(String(id))) return readonly;
    ids.add(String(id));
  }
  if (currentId !== null && currentId !== undefined) {
    const current = rows.find(row => row.id === currentId);
    if (!current || rows.some(row => row.current && row !== current)) return readonly;
    current.current = true;
  }
  const marked = rows.filter(row => row.current);
  if (marked.length > 1) return readonly;
  return {
    rows,
    targets: rows.filter(row => !row.current),
    canRemoveOthers: marked.length === 1 && rows.length > 1,
  };
}

// Xboard can acknowledge a deletion even if no row was removed. Always
// re-read the list; never expand the selection to logins created afterwards.
export async function revokeLogins(targets, remove, refresh, stillActive) {
  for (const row of targets) {
    if (!stillActive()) return null;
    if (row.current) throw new Error('Cannot revoke current session');
    try {
      const response = await remove(row.id);
      if (response?.data !== true) break;
    } catch {
      break;
    }
  }
  if (!stillActive()) return null;
  const list = await refresh();
  if (!stillActive()) return null;
  const remaining = new Set(list.rows.map(row => row.id));
  const removed = targets.filter(row => !remaining.has(row.id)).length;
  return { list, removed };
}
