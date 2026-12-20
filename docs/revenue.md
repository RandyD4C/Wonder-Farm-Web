# Wonder Farm revenue dashboard

Build the game and the admin bundle together with `npm run build`. The dashboard has a separate entry point and does not load or modify a player's farm.

## Preview

Run `npm run dev`, then open [the local demo](http://127.0.0.1:8000/admin.html?demo=1) on the port printed by the dev server. The demo generates fictitious sales, subscription states, fees and review notices in the browser. It does not log in, contact the payment providers or read Firestore. The hosted site ignores the demo flag outside loopback. The demo cannot change the API's account checks.

## Account access

Use `/admin.html` without the demo parameter to sign in with an existing Firebase email/password or Google account. The admin page uses the same Firebase authentication project as the game. Signing out can also end the game session in other tabs on the same origin.

Allow only the designated operators' Firebase Authentication UIDs in the server environment variable `REVENUE_ADMIN_UIDS`, separated by commas. Do not use an email, player code, merchant ID or a client setting. An empty value denies every account. Restart the server after local changes. Deploy the matching server revision and web assets when ready to publish. This dashboard does not require enabling checkout. No permission to issue refunds, grant items or edit players is exposed.

The server verifies the Firebase ID token and checks revoked or disabled accounts. Its runtime identity needs access to read Firebase Auth users for that check and read the Firestore ledger. Keep credentials and admin UIDs out of client code. For local testing use emulator UIDs only. Before release, verify denial for a normal account and successful read access for an authorized operator. Treat downloaded CSV files as private records.

## Reading reports

- The read-only `POST /api/admin/revenue` command accepts only `{"action":"overview"}`. It returns one snapshot. Loopback emulator sessions use the test collections. Production uses the live payment collections. The browser cannot select a ledger. Refresh explicitly when needed. Requests are limited to six per administrator per server instance per minute.
- Ranges use Kuala Lumpur calendar days. Today, yesterday, the last seven days and the last 30 days are compared with the preceding equivalent number of days. Current-day figures are partial. When showing the full dashboard the export includes all orders in the period. Other tabs export the filtered rows across all pages. All monetary amounts are in MYR.
- Gross sales count receipts by the time the server recorded them. Each renewal has a distinct receipt even when the order ID is reused. Unpaid orders are dated by creation and excluded from totals. A review retains its original purchase amount. A refund notification or dispute cannot establish a final refund amount, resolution or bank payout. Reconcile these against provider statements.
- Current Club access includes paid periods that have not expired even after renewal was stopped. This snapshot is independent of the selected sales period. Player codes are pseudonyms. Raw authentication UIDs, email addresses and provider credentials are excluded from responses.
- The existing live and test receipts omit actual processing fees. The dashboard shows unavailable values and exports blank fee fields for those receipts. The illustrative demo's revenue after fees excludes tax, refunds, operational costs and withdrawal fees.
- One report reads up to 60 calendar days of receipts, orders and reviews, plus current Club agreements. The service rejects a snapshot above 5,000 receipts, 5,000 orders, 5,000 Club records or 1,000 reviews instead of returning partial totals. Refreshing reads those collections again. Move to aggregated daily reports and server pagination before exceeding the limits.
