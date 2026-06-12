import fs from 'node:fs';
import yaml from 'js-yaml';
import { CONFIG_PATH } from './paths.js';

// Values that ship in the example/placeholder config. If any of these survive
// into the running config we warn the user that they haven't personalised it.
const PLACEHOLDER_MARKERS = [
  'Jane Q. Public',
  'jane.public@example.com',
  'myremovals@example.com',
  '123 Main St',
];

let cache = null;

/**
 * Load and parse config.yaml. Result is cached; call reload() to force a re-read
 * (the dashboard exposes this so editing the file doesn't require a restart).
 */
export function loadConfig() {
  if (cache) return cache;
  cache = readAndValidate();
  return cache;
}

export function reloadConfig() {
  cache = readAndValidate();
  return cache;
}

function readAndValidate() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(
      `config.yaml not found at ${CONFIG_PATH}. ` +
        `Copy config.example.yaml to config.yaml and fill in your details.`,
    );
  }

  let raw;
  try {
    raw = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')) || {};
  } catch (err) {
    throw new Error(`config.yaml is not valid YAML: ${err.message}`);
  }

  const { config, errors, warnings } = validate(raw);
  return { config, errors, warnings, path: CONFIG_PATH };
}

/**
 * Lightweight structural validation. We collect human-readable errors/warnings
 * rather than throwing, so the dashboard can show the user exactly what to fix.
 */
function validate(raw) {
  const errors = [];
  const warnings = [];

  const user = raw.user || {};

  if (!user.full_name || typeof user.full_name !== 'string') {
    errors.push('user.full_name is required (your full legal name).');
  }

  const emails = arrayify(user.email_addresses);
  if (emails.length === 0) {
    errors.push('user.email_addresses must list at least one email address.');
  }

  const addr = user.current_address || {};
  if (!addr.city || !addr.state) {
    warnings.push(
      'user.current_address is missing city/state — many broker searches need a city to find your listing.',
    );
  }

  if (user.date_of_birth && !/^\d{4}-\d{2}-\d{2}$/.test(user.date_of_birth)) {
    warnings.push('user.date_of_birth should be in YYYY-MM-DD format.');
  }

  if (!raw.removal_email) {
    warnings.push(
      'removal_email is blank — set up a dedicated inbox before the email-monitor phase.',
    );
  }

  // Placeholder detection.
  const serialized = JSON.stringify(raw);
  const usingPlaceholders = PLACEHOLDER_MARKERS.some((m) =>
    serialized.includes(m),
  );
  if (usingPlaceholders) {
    warnings.push(
      'Your config still contains example/placeholder values. Edit config.yaml with your real information.',
    );
  }

  // Normalise into a predictable shape for the rest of the app.
  const config = {
    user: {
      full_name: user.full_name || '',
      aliases: arrayify(user.aliases),
      current_address: addr,
      past_addresses: arrayify(user.past_addresses),
      email_addresses: emails,
      phone_numbers: arrayify(user.phone_numbers),
      date_of_birth: user.date_of_birth || '',
      relatives: arrayify(user.relatives),
    },
    removal_email: raw.removal_email || '',
    imap_host: raw.imap_host || '',
    imap_port: raw.imap_port || 993,
    twocaptcha_key: raw.twocaptcha_key || '',
    proxy: raw.proxy || { enabled: false, url: '' },
    using_placeholders: usingPlaceholders,
  };

  return { config, errors, warnings };
}

function arrayify(v) {
  if (Array.isArray(v)) return v.filter((x) => x !== null && x !== undefined && x !== '');
  if (v === null || v === undefined || v === '') return [];
  return [v];
}

/**
 * A redacted view of the config that is safe to send to the dashboard. Secrets
 * (passwords, API keys) are replaced with a boolean "is it set?" flag.
 */
export function publicConfig() {
  const { config, errors, warnings } = loadConfig();
  return {
    user: config.user,
    removal_email: config.removal_email,
    imap_host: config.imap_host,
    imap_port: config.imap_port,
    secrets: {
      removal_email_password_set: Boolean(
        readSecret('removal_email_password'),
      ),
      twocaptcha_key_set: Boolean(config.twocaptcha_key),
    },
    proxy: config.proxy,
    using_placeholders: config.using_placeholders,
    errors,
    warnings,
  };
}

function readSecret(key) {
  try {
    const raw = yaml.load(fs.readFileSync(CONFIG_PATH, 'utf8')) || {};
    return raw[key];
  } catch {
    return undefined;
  }
}
