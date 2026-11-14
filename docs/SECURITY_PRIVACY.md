# First AIde — Safety, Consent and Privacy (DRAFT)

## Medical boundary
- Application is **training only**. Do not show it as a live emergency advisor; preserve start-screen warning and emergency 115 notice.
- All training steps, rescue positions, error definitions, thresholds and Vietnamese voice prompts require medical expert review before public release.
- Model inference confidence **is not** medical certainty; false alerts and missed events must be evaluated.

## Data capture (from assignment)
- Collect only recordings of **consenting adults**, no real patients or children. Separate consent forms from media.
- Suggested 150–200 drowning + 40–60 seizure clips, about 40% staged incorrect behaviors, in controlled environment and safe props.
- Keep participant IDs pseudonymous (`P07`, etc.), define labels and scenario names consistently with module config.
- Split model data by **person**, not randomly by clip, to avoid identity leakage across train/test.
- Store media in an access-controlled shared drive, **not GitHub**. Define deletion-on-request procedure.

## Runtime and storage
- Video on-device is product requirement to verify, **not yet proven** by current README evidence.
- Do not add analytics, cloud video upload or third-party trackers without explicit approval.
- Record only necessary session metadata (time, config version, errors, scores); avoid faces/identities in exports.
- If logging signals for debug, use temporary local test logs with consent, retention and redaction rules.

## Security essentials for Codex
- Do not commit `.env`, keys, cookies or OAuth tokens. Inspect `.gitignore` before staging.
- Never include real consent forms, names or clips in agent prompts or public issues.
- Third-party skills/plugins may execute hooks/scripts: inspect repository, permissions and scripts before running.
- No automatic deploy/merge, no force push, no destructive clean commands without approval.

## Demo claim language
- **Good:** “Bản prototype đã chạy qua mock signals; nhận diện camera sẽ kiểm chứng cùng Han.”
- **Bad:** “AI đã chấm sơ cứu chính xác và an toàn” unless measured and reviewed.
