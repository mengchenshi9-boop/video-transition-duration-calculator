# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-24 · This site's event/billing D1 binding cannot be provisioned: owner's Cloudflare account is at its D1 database limit (11 DBs, none this site's); wrangler.toml keeps commented vtdc-preview/vtdc blocks. — why: wrangler d1 create refused at the account quota; POST /api/_site/events answers {"ok":true} without storing, /api/pay/status says db_unavailable. Restore bindings only when a slot frees; never borrow another DB. (from run_72b6e43e-4f3)

## Lessons
_(none yet)_
