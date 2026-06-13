#!/usr/bin/env node
// Broker link checker (CLI).
//
//   node scripts/check-broker-links.js      (or: npm run check-links)
//
// Reads data/brokers.json, checks each broker's opt-out and search URLs with a
// realistic browser User-Agent, prints a report, and writes
// data/link-check-report.json. Exits non-zero if any hard errors are found
// (handy for CI / cron). 403/429 are treated as warnings, not errors, because
// many live broker sites block non-browser traffic.
import { checkAllBrokers } from '../backend/src/linkChecker.js';
import { LINK_REPORT_PATH } from '../backend/src/paths.js';

const ICON = { ok: '✓', warning: '⚠', error: '✗' };
const LEVEL_ORDER = { error: 0, warning: 1, ok: 2 };

function sortByLevel(a, b) {
  return (
    LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
    a.broker_name.localeCompare(b.broker_name)
  );
}

async function main() {
  console.log('Checking broker links — this takes a couple of minutes…\n');

  const report = await checkAllBrokers({
    delay: true,
    onProgress: ({ done, total, row }) => {
      const n = `${String(done).padStart(3)}/${total}`;
      process.stdout.write(
        `[${n}] ${ICON[row.level]} ${row.broker_name} (${row.url_type}) → ${row.flag}\n`,
      );
    },
  });

  const flagged = report.results.filter((r) => r.level !== 'ok').sort(sortByLevel);
  console.log('\n──────── Needs attention ────────');
  if (flagged.length === 0) {
    console.log('None — every link looks OK. 🎉');
  } else {
    for (const r of flagged) {
      const redirect =
        r.final_url && r.final_url !== r.url ? `  (→ ${r.final_url})` : '';
      console.log(`${ICON[r.level]} ${r.broker_name} [${r.url_type}] ${r.url}`);
      console.log(`    ${r.flag}${redirect}`);
    }
  }

  const s = report.summary;
  console.log(
    `\nSummary: ${s.ok} ok · ${s.warning} warning · ${s.error} error · ${s.total} total`,
  );
  console.log(`Report saved to ${LINK_REPORT_PATH}`);

  process.exit(s.error > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Link check failed:', err);
  process.exit(1);
});
