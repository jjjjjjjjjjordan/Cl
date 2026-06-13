import fs from 'node:fs';
import path from 'node:path';
import { BROKERS_PATH, LINK_REPORT_PATH } from './paths.js';

// Many broker sites block default Node/curl agents, so we present as a real
// browser. Keep this reasonably current.
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const TIMEOUT_MS = 15000;

// HEAD is cheap, but plenty of servers disallow/block it. Only fall back to GET
// in those specific cases so we don't double-hit genuinely dead links.
const HEAD_FALLBACK_STATUSES = new Set([403, 405, 501]);

export function loadBrokers() {
  return JSON.parse(fs.readFileSync(BROKERS_PATH, 'utf8'));
}

// "spokeo.com" from "www.spokeo.com" — used to detect off-domain redirects
// while tolerating www/subdomain differences.
function baseDomain(hostname) {
  const parts = hostname.split('.').filter(Boolean);
  if (parts.length <= 2) return hostname;
  return parts.slice(-2).join('.');
}

async function request(url, method, signal) {
  const res = await fetch(url, {
    method,
    redirect: 'follow',
    signal,
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });
  // Release the socket without downloading the whole page body.
  try {
    await res.body?.cancel();
  } catch {
    /* no body (e.g. HEAD) */
  }
  return res;
}

/**
 * Check a single URL. Returns { url, status, final_url, response_time_ms,
 * level: 'ok'|'warning'|'error', flag: <human string> }.
 */
export async function checkUrl(url) {
  const started = Date.now();
  const result = {
    url,
    status: null,
    final_url: null,
    response_time_ms: null,
    level: 'ok',
    flag: 'ok',
  };

  if (!url) {
    return { ...result, level: 'error', flag: 'no URL configured' };
  }

  let expectedBase;
  try {
    expectedBase = baseDomain(new URL(url).hostname);
  } catch {
    return { ...result, level: 'error', flag: 'invalid URL' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    let res;
    try {
      res = await request(url, 'HEAD', controller.signal);
      if (HEAD_FALLBACK_STATUSES.has(res.status)) {
        res = await request(url, 'GET', controller.signal);
      }
    } catch (headErr) {
      if (headErr.name === 'AbortError') throw headErr;
      // HEAD failed at the network level (some servers reset it) — try GET.
      res = await request(url, 'GET', controller.signal);
    }

    result.status = res.status;
    result.final_url = res.url || url;
    result.response_time_ms = Date.now() - started;

    let finalBase = expectedBase;
    try {
      finalBase = baseDomain(new URL(result.final_url).hostname);
    } catch {
      /* keep expectedBase */
    }

    if (res.status === 403 || res.status === 429) {
      // Likely bot-detection rather than a dead link.
      result.level = 'warning';
      result.flag = `blocked (${res.status}, may be working)`;
    } else if (res.status >= 400) {
      result.level = 'error';
      result.flag = `dead link (${res.status})`;
    } else if (finalBase !== expectedBase) {
      result.level = 'warning';
      result.flag = `redirects off-domain → ${finalBase} (possible restructure)`;
    } else {
      result.level = 'ok';
      result.flag = `ok (${res.status})`;
    }
  } catch (err) {
    result.response_time_ms = Date.now() - started;
    const code = err?.cause?.code;
    if (err.name === 'AbortError') {
      result.level = 'error';
      result.flag = `timeout after ${TIMEOUT_MS / 1000}s`;
    } else if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
      result.level = 'error';
      result.flag = 'DNS does not resolve';
    } else {
      result.level = 'error';
      result.flag = `request failed (${code || err.message})`;
    }
  } finally {
    clearTimeout(timer);
  }

  return result;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randomDelay = () => 500 + Math.floor(Math.random() * 500); // 500–1000ms

/**
 * Check every broker's opt_out_url and search_url sequentially (with a polite
 * delay between requests), write data/link-check-report.json, and return it.
 *
 * @param {object}   opts
 * @param {function} opts.onProgress  called with { done, total, row } per check
 * @param {boolean}  opts.delay       insert 500–1000ms between requests (default true)
 */
export async function checkAllBrokers({ onProgress, delay = true } = {}) {
  const brokers = loadBrokers();

  // One job per distinct URL, deduped within a broker (some share opt-out/search).
  const jobs = [];
  for (const b of brokers) {
    const seen = new Set();
    for (const [type, url] of [
      ['opt_out_url', b.opt_out_url],
      ['search_url', b.search_url],
    ]) {
      if (!url || seen.has(url)) continue;
      seen.add(url);
      jobs.push({ broker: b, type, url });
    }
  }

  const results = [];
  let done = 0;
  for (const job of jobs) {
    const r = await checkUrl(job.url);
    const row = {
      broker_id: job.broker.id,
      broker_name: job.broker.name,
      url_type: job.type,
      url: job.url,
      status: r.status,
      final_url: r.final_url,
      response_time_ms: r.response_time_ms,
      level: r.level,
      flag: r.flag,
      timestamp: new Date().toISOString(),
    };
    results.push(row);
    done += 1;
    onProgress?.({ done, total: jobs.length, row });
    if (delay && done < jobs.length) await sleep(randomDelay());
  }

  const summary = {
    total: results.length,
    ok: results.filter((r) => r.level === 'ok').length,
    warning: results.filter((r) => r.level === 'warning').length,
    error: results.filter((r) => r.level === 'error').length,
  };

  const report = { generated_at: new Date().toISOString(), summary, results };

  fs.mkdirSync(path.dirname(LINK_REPORT_PATH), { recursive: true });
  fs.writeFileSync(LINK_REPORT_PATH, JSON.stringify(report, null, 2));

  return report;
}

export function loadReport() {
  try {
    return JSON.parse(fs.readFileSync(LINK_REPORT_PATH, 'utf8'));
  } catch {
    return null;
  }
}
