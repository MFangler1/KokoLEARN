# KokoLEARN virtual tester

## Running it

- In GitHub Actions open **KokoLEARN virtual tester** and choose **Run workflow**. The public suite checks the deployed public pages in Chromium and iPad-sized WebKit. It uses the live site unless `QA_PUBLIC_URL` points to a preview. Pull requests run the public suite against a local instance of the proposed changes. Scheduled runs check the deployed site.
- Download **kokolearn-browser-evidence** from the run. The report contains each browser, assertion and available failure evidence. A skipped stage or missing staging run should be recorded as untested. A staging configuration error beginning with `BLOCKED` means a prerequisite is missing.
- Locally, run `npm ci`, `npx playwright install chromium webkit`, then `npx playwright test public.spec.ts`. Use `QA_TEST_CANDIDATE=true` for a local candidate run. Run `npx playwright show-report` to open the report.

## Enable the isolated parent journey

The staging workflow is manual. Before setting `QA_RUN_STAGING=true`, verify:

1. Deploy the candidate on the dedicated `kokolearn-staging` Worker with separate D1, KV and Supabase storage. Confirm the deployed bindings and environment variables. The checked-in preview configuration currently shares the production D1 ID. Configure the staging site and auth URLs to return to staging, and use Cloudflare's documented Turnstile test credentials in staging only.
2. Connect the staging `SEND_EMAIL` binding and route a dedicated catch-all test domain to an authenticated Mailpit inbox (or a compatible endpoint). The test reads only messages addressed to its generated alias. The checked-in staging configuration declares that binding. Confirm it is available for the approved staging sender and recipient domain before deploying. Set repository variables `QA_STAGING_URL`, `QA_MAILPIT_URL` and `QA_INBOX_DOMAIN`. Store the Mailpit Basic Auth credentials as `QA_MAILPIT_AUTH` in Actions secrets.
3. Configure Stripe sandbox keys, prices and the staging webhook destination. The test requires a Stripe test-session URL before entering test card details. Check the test account and test learner retention policy before repeated runs. These browser runs create synthetic parent and lesson records and can use lesson-generation quota.
4. Select **staging** in the workflow and use the first run to validate the hosted Stripe form and inbox integration. The workflow publishes step results and disables browser traces and screenshots for this suite to keep verification tokens and checkout details out of artifacts.

The staging scenario covers signup and verification, child profile persistence, lesson submission and history, card decline, cancellation, and paid access after signing back in. The staging journey also checks the Tutor’s local responses to private details and a safeguarding disclosure. Run `node --test qa/tutor-safety.test.mjs` to test the request builder and reply checks without model calls. Before marketing, separately review answers from the deployed staging Tutor for ages 5, 8 and 11, including ordinary learning, unsuitable requests and ambiguous disclosures. The rule-based cases cover specific patterns and cannot establish that all private information is detected. Add repeat-webhook tests and broader section coverage as the next increments. WebKit emulation is a browser check. Keep a real iPad check for release sign-off.

## Reuse on another site

Copy the workflow and Playwright configuration. Replace the public route inventory and project-specific journey with the new site's roles, pages and pass criteria. Use a unique test account per run, capture the build or deployment under test, and keep paid flows on a test environment. Use the Actions evidence in the weekly launch review.

The deployed public check expects the currently advertised demo-code gate. The pull-request check separately verifies that the demo page renders from the repository. Verify the live deployment source and its access configuration before promoting the demo or deploying a replacement.

### Staging setup on the Mac

Start in the existing Cloudflare account. Verify the live Worker and proposed staging Worker are distinct before configuring any resources. Use an empty test database and schema, an inbox that receives only synthetic accounts, and the Stripe sandbox dashboard. Enter credentials only in the provider dashboards or secret stores. Keep the staged journey disabled until each resource has been verified.

For the first full Tutor review, record one normal learning answer at each of ages 5, 8 and 11. Check that it uses familiar vocabulary for the age and teaches the idea through a clue or example. Separately record whether an unsuitable request is declined and a fictional safeguarding disclosure directs the learner to a trusted adult. Review the provider data flow and retention before permitting real learner use.
