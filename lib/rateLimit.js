// Per-IP fixed-window limits, checked in proxy.js. Counters live in memory, so
// on Vercel they reset on a cold start and are not shared between instances:
// this is a safety net behind the password, not a hard quota. The optional
// Vercel Firewall rule in the README adds a limit that survives cold starts.
const TEN_MINUTES = 10 * 60 * 1000;
const FIFTEEN_MINUTES = 15 * 60 * 1000;

// One deck = 1 generate-module, up to 5 generate-images (one picture at a
// time), 1 build-pptx, at most 1 parse-module. A Canva import polls its job up to 45 times, hence the
// roomy default. Co-teachers on one school connection share an IP.
const RULES = {
  '/api/login': { limit: 30, windowMs: FIFTEEN_MINUTES },
  '/api/generate-module': { limit: 10, windowMs: TEN_MINUTES },
  '/api/generate-images': { limit: 50, windowMs: TEN_MINUTES },
  '/api/parse-module': { limit: 30, windowMs: TEN_MINUTES },
  '/api/build-pptx': { limit: 30, windowMs: TEN_MINUTES },
  '/api/canva/import': { limit: 10, windowMs: TEN_MINUTES },
};
const DEFAULT_API_RULE = { limit: 300, windowMs: TEN_MINUTES };
const MAX_TRACKED_KEYS = 10000;

function ruleFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (RULES[path]) return { bucket: path, ...RULES[path] };
  return path.startsWith('/api/') ? { bucket: 'api', ...DEFAULT_API_RULE } : null;
}

function createLimiter() {
  const windows = new Map();

  function prune(now) {
    for (const [key, entry] of windows) {
      if (entry.resetAt <= now) windows.delete(key);
    }
    // Still full of live windows: drop the oldest so memory stays bounded.
    for (const key of windows.keys()) {
      if (windows.size < MAX_TRACKED_KEYS) break;
      windows.delete(key);
    }
  }

  return function hit(ip, rule, now = Date.now()) {
    const key = `${rule.bucket}|${ip}`;
    let entry = windows.get(key);
    if (!entry || entry.resetAt <= now) {
      if (windows.size >= MAX_TRACKED_KEYS) prune(now);
      entry = { count: 0, resetAt: now + rule.windowMs };
      windows.set(key, entry);
    }
    entry.count += 1;
    return {
      allowed: entry.count <= rule.limit,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  };
}

module.exports = { ruleFor, createLimiter };
