# Wonder Farm revenue dashboard

Build the game and the admin bundle together with `npm run build`. The dashboard has a separate entry point and does not load or modify a player's farm.

## Preview

Run `npm run dev`, then open [the local demo](http://127.0.0.1:8000/admin.html?demo=1) on the port printed by the dev server. The demo generates fictitious sales, subscription states, fees and review notices in the browser. It does not log in, contact the payment providers or read Firestore. The hosted site ignores the demo flag outside loopback. The demo cannot change the API's account checks.

## Account access

Use `/admin.html` without the demo parameter to sign in with an existing Firebase email/password or Google account. The admin page uses the same Firebase authentication project as the game. Signing out can also end the game session in other tabs on the same origin.

Allow only the designated operators' Firebase Authentication UIDs in the server environment variable `REVENUE_ADMIN_UIDS`, separated by commas. Do not use an email, player code, merchant ID or a client setting. An empty value denies every account. Restart the server after local changes. Deploy the matching server revision and web assets when ready to publish. This dashboard does not require enabling checkout. No permission to issue refunds, grant items or edit players is exposed.

The server verifies the Firebase ID token and checks revoked or disabled accounts. Its runtime identity needs access to read Firebase Auth users for that check and read the Firestore ledger. Keep credentials and admin UIDs out of client code. For local testing use emulator UIDs only. Before release, verify denial for a normal account and successful read access for an authorized operator. Treat downloaded CSV files as private records.

## PayPal rollout and purchase support

The **充值设置** tab is a separate control panel. A report viewer remains read-only by default. Editing PayPal availability or answering a ticket requires the same Firebase UID in **both** `REVENUE_ADMIN_UIDS` and `BILLING_ADMIN_UIDS`. Each variable is a comma-separated server-side list. A UID in the second list alone grants no access. A missing or empty second list leaves every operator read-only. Deploying the code does not change those lists.

1. Check the PayPal status at the top. No dashboard action changes the Cloud Run billing environment, issues a refund, grants items or cancels a subscription.
2. Under **充值策略**, choose **暂停全部**, **仅白名单** or **全部玩家**. For a limited trial, enter up to 100 eight-character friend codes from saved cloud farms. The codes exclude I, O, 0 and 1. These are different from the report's pseudonyms and the operator UIDs. An empty allowlist admits nobody.
3. Select individual diamond packs, the season pass and Farm Club independently. The group switch changes all four diamond packs. For an initial restricted trial, enable only the 60-gem pack and leave the channel paused until launch is authorized. Set a public support mailbox if desired. Players can request help without a mailbox.
4. Review **保存设置** and confirm the summary. Open **修改记录** for the latest 20 revisions. A stale edit returns a conflict. Refresh and review the newer settings before retrying. Reopen the game to refresh product visibility. The server enforces the current policy on new reservations, including requests from older screens.
5. Under **玩家工单**, look up the order and reconcile with the provider before replying. Never solicit sensitive information. A reply does not execute a refund or mark a payment as reconciled. The inbox includes up to 100 open tickets and the latest 50 updates, deduplicated by order. Refresh as you resolve the backlog.

Players can open **商城 → 购买保障** while sales are paused, review the latest 30 orders, copy the internal order number, request help and check the reply. Only the original account can submit or read its order requests. Requests are limited to predefined reasons and repeated submissions to an open ticket reuse that ticket.

The authenticated endpoints are `POST /api/admin/billing` and `POST /api/payment-help`. They use the same origin checks as gameplay. The admin endpoint checks token revocation. Editors never receive payment credentials or raw customer UIDs. Settings and replies use transactional version checks. Server-only change records retain the operator UID. Firestore uses `paymentSettings/paypal` with a `changes` subcollection and `paymentTickets/{orderId}` with an `events` subcollection. The emulator uses the `test` prefix. Local `?demo=1` changes stay in memory until reload.

## Reading reports

- The read-only `POST /api/admin/revenue` command accepts only `{"action":"overview"}`. It returns one snapshot. Loopback emulator sessions use the test collections. Production uses the live payment collections. The browser cannot select a ledger. Refresh explicitly when needed. Requests are limited to six per administrator per server instance per minute.
- Ranges use Kuala Lumpur calendar days. Today, yesterday, the last seven days and the last 30 days are compared with the preceding equivalent number of days. Current-day figures are partial. When showing the full dashboard the export includes all orders in the period. Other tabs export the filtered rows across all pages. All monetary amounts are in MYR.
- Gross sales count receipts by the time the server recorded them. Each renewal has a distinct receipt even when the order ID is reused. Unpaid orders are dated by creation and excluded from totals. A review retains its original purchase amount. A refund notification or dispute cannot establish a final refund amount, resolution or bank payout. Reconcile these against provider statements.
- Current Club access includes paid periods that have not expired even after renewal was stopped. This snapshot is independent of the selected sales period. Player codes are pseudonyms. Raw authentication UIDs, email addresses and provider credentials are excluded from responses.
- The existing live and test receipts omit actual processing fees. The dashboard shows unavailable values and exports blank fee fields for those receipts. The illustrative demo's revenue after fees excludes tax, refunds, operational costs and withdrawal fees.
- One report reads up to 60 calendar days of receipts, orders and reviews, plus current Club agreements. The service rejects a snapshot above 5,000 receipts, 5,000 orders, 5,000 Club records or 1,000 reviews instead of returning partial totals. Refreshing reads those collections again. Move to aggregated daily reports and server pagination before exceeding the limits.
