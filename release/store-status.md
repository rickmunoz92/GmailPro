# Chrome Web Store status on the release notes

Netlify checks Google's `fetchStatus` endpoint after each production deploy and every 30 minutes using
`chromewebstore.readonly`. The scheduled function stores only version numbers,
their states, and when the states were first confirmed. The website reads that
snapshot. Google remains the source of approval and publication, which the notes
show separately. The displayed dates are the first confirmed observations.

For a new submitted release, give its entry an ID like `v1.0.18` and include a
`[data-store-status]` label beside the UTC `time[data-review-submitted]`. The
website keeps tracked releases in Upcoming while Google reports pending review,
approval awaiting publication, or tester-only access. A public release moves
to history automatically. Declined, canceled and inactive entries also move to
history with their actual status. Older submission dates without a status label
retain the 24-hour fallback. The website shows the public version(s) from the
latest confirmed public channel and the last successful check in Mountain time.
Visible tabs refresh the cached snapshot every five minutes. Netlify keeps the last confirmed
snapshot during API failures. Check `/api/store-status` for the last successful
check and the function log for the stage that failed.

## Reauthorize

Use the Gmail Pro publisher account and the dedicated Google Personal mode
Desktop OAuth client. Enable Chrome Web Store API in that client's project.
Personal mode authorization avoids the seven-day expiration for External apps
in Testing. In the canonical checkout, run
`node scripts/connect-store-status.mjs /path/to/client.json PUBLISHER_ID`.
Open the loopback URL it prints in the publisher's Chrome profile and review
the Google consent screen. The script checks the exact read-only scope, tests
Google's API with a refreshed token, and stores the credential as a
production-only Netlify secret. Keep the client JSON in private storage.

Deploy the site to load the new credential, then check the public status endpoint
for a fresh snapshot. To refresh on demand, use Netlify's **Run now** control for
`sync-store-status`. The
integration uses the existing Netlify Free team and a single cached snapshot.
There is no Google billing account or paid add-on to configure.
