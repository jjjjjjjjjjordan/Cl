import { loadConfig } from './config.js';

/**
 * Template generator (Module 6).
 *
 * Produces personalised deletion-request emails/letters from config.yaml.
 * Three jurisdictions are supported:
 *   - ccpa    : California Consumer Privacy Act (US)
 *   - gdpr    : EU General Data Protection Regulation (Art. 17 erasure)
 *   - generic : jurisdiction-neutral request for anywhere else
 *
 * Each template returns { subject, body } with all placeholders filled.
 */

export const JURISDICTIONS = ['ccpa', 'gdpr', 'generic'];

export function generateTemplate(jurisdiction, brokerName = 'your company') {
  const { config } = loadConfig();
  const u = config.user;

  const fullName = u.full_name || '[YOUR NAME]';
  const today = new Date().toISOString().slice(0, 10);
  const replyEmail = config.removal_email || u.email_addresses[0] || '[YOUR EMAIL]';

  const identifiers = buildIdentifierBlock(u);

  const generators = { ccpa, gdpr, generic };
  const gen = generators[jurisdiction];
  if (!gen) {
    throw new Error(
      `Unknown jurisdiction "${jurisdiction}". Use one of: ${JURISDICTIONS.join(', ')}`,
    );
  }
  return gen({ fullName, brokerName, today, replyEmail, identifiers });
}

function buildIdentifierBlock(u) {
  const lines = [];
  lines.push(`- Full name: ${u.full_name || '[YOUR NAME]'}`);
  if (u.aliases.length) lines.push(`- Also known as: ${u.aliases.join(', ')}`);

  const a = u.current_address || {};
  if (a.street || a.city) {
    lines.push(
      `- Current address: ${[a.street, a.city, a.state, a.zip, a.country]
        .filter(Boolean)
        .join(', ')}`,
    );
  }
  for (const p of u.past_addresses || []) {
    lines.push(
      `- Previous address: ${[p.street, p.city, p.state, p.zip, p.country]
        .filter(Boolean)
        .join(', ')}`,
    );
  }
  if (u.email_addresses.length)
    lines.push(`- Email address(es): ${u.email_addresses.join(', ')}`);
  if (u.phone_numbers.length)
    lines.push(`- Phone number(s): ${u.phone_numbers.join(', ')}`);
  if (u.date_of_birth) lines.push(`- Date of birth: ${u.date_of_birth}`);
  if (u.relatives.length)
    lines.push(`- Associated relatives (for record matching): ${u.relatives.join(', ')}`);

  return lines.join('\n');
}

function ccpa({ fullName, brokerName, today, replyEmail, identifiers }) {
  return {
    subject: `CCPA Request to Delete and Opt Out — ${fullName}`,
    body: `Date: ${today}

To the Privacy Officer at ${brokerName},

I am a California resident submitting this request under the California
Consumer Privacy Act (CCPA), as amended by the CPRA (Cal. Civ. Code
§ 1798.100 et seq.).

I request that ${brokerName}:
  1. DELETE all personal information you have collected about me
     (Cal. Civ. Code § 1798.105);
  2. STOP SELLING and STOP SHARING my personal information
     (Cal. Civ. Code § 1798.120); and
  3. Direct any service providers or third parties to whom you sold or
     disclosed my information to do the same.

To help you locate my records, I am the individual identified by:
${identifiers}

Please confirm in writing once my information has been deleted and my
opt-out has been processed. Under § 1798.130 you must respond within 45
days. Send all correspondence to: ${replyEmail}

I am submitting this request on my own behalf. Please do not use any of
the information above for any purpose other than processing this request.

Sincerely,
${fullName}`,
  };
}

function gdpr({ fullName, brokerName, today, replyEmail, identifiers }) {
  return {
    subject: `GDPR Article 17 Erasure Request — ${fullName}`,
    body: `Date: ${today}

To the Data Protection Officer at ${brokerName},

Under the EU General Data Protection Regulation (GDPR), I am exercising my
right to erasure ("right to be forgotten") under Article 17, my right to
object to processing under Article 21, and my right of access under
Article 15.

I request that ${brokerName}:
  1. ERASE without undue delay all personal data you hold about me;
  2. CEASE all processing, including any sale or disclosure to third
     parties; and
  3. INFORM any recipients of my personal data of this erasure request
     (Article 19).

I am the data subject identified by:
${identifiers}

Please confirm completion in writing. Under Article 12(3) you must respond
within one month. Send all correspondence to: ${replyEmail}

If you believe an exemption applies, please identify the specific legal
basis for continued processing.

Sincerely,
${fullName}`,
  };
}

function generic({ fullName, brokerName, today, replyEmail, identifiers }) {
  return {
    subject: `Request to Delete My Personal Information — ${fullName}`,
    body: `Date: ${today}

To the Privacy / Opt-Out Team at ${brokerName},

I am writing to request that you remove and permanently delete all personal
information you hold about me, and that you stop selling, sharing, or
otherwise disclosing my information to any third party.

You can identify my records using the following details:
${identifiers}

Please treat this as a formal opt-out and deletion request under all
applicable data-protection and consumer-privacy laws in your jurisdiction.

Please confirm in writing once this has been completed, and let me know if
you require anything further to verify my identity (without asking for more
sensitive data than is strictly necessary). Reply to: ${replyEmail}

Thank you,
${fullName}`,
  };
}
