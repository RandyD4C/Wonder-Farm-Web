# Wonder Farm live payments

**Live checkout is off by default.** Leave both billing variables unset to keep it that way. Deploying the code or adding credentials alone does not open checkout. Test purchases belong only in the [local emulators](payments.md).

## What players can buy

| Offer | Price in MYR | Delivery |
| --- | ---: | --- |
| 60 / 200 / 360 / 880 gems | RM 6 / 18 / 30 / 68 | One verified payment. Totals include bonuses. |
| Harvest Pass | RM 19.90 | Premium track for the current farm season, including earned levels. No renewal. |
| Farm Club | RM 12.90 every 30 days | Explicit subscription consent. Access through the verified paid period, with up to 30 daily claims of 10 gems per period. |

Stripe Checkout takes eligible cards in MYR. PayPal is for Malaysian accounts. [PayPal restricts MYR to in-country accounts](https://developer.paypal.com/api/codes/currency/). Wonder Farm checks country information before capturing an approved PayPal order. For digital subscriptions, PayPal enforces eligibility at hosted approval. The server requires a MYR plan and a PayPal subscriber, and rejects a reported non-Malaysian address. The game never collects card details or PayPal passwords.

[Stripe sessions require at least 30 minutes](https://docs.stripe.com/api/checkout/sessions/create), so new card checkouts for Harvest Pass close in the last 30 minutes of a season. PayPal orders check season expiry again before capture. Payments confirmed too late go to review.

The first successful purchase unlocks the Royal Chick once. Previous one-time memberships expire on their original schedule. They never become automatic subscriptions. Starter Gift has no live purchase route. Offline copies keep their simulated shop.

## 1. Test before launch

1. Use the [sandbox guide](payments.md) for each method. Test a return, cancellation, closed tab, repeated notification, failed payment, renewal and subscription cancellation. Verify delivery in the farm and in the provider dashboard.
2. Check that [Firestore rules](../firestore.rules) deny all direct client reads and writes to the default database. Only the Cloud Run service should change wallets or billing data. The normal game deployment leaves Firestore rules alone.
3. Review the customer-facing offer, contact details, refund and cancellation terms, applicable tax treatment, and merchant approval for the game and its digital goods before taking money. Complete live merchant verification and enable the relevant products on each account. [Stripe activation](https://docs.stripe.com/get-started/account/activate) and [PayPal live setup](https://developer.paypal.com/api/rest/production/).
4. Run `npm.cmd test` with your dev emulators stopped. Use `npm.cmd run deploy -- --dry-run` to check the release locally. When you want to ship the disabled integration, use the [normal full deployment](../README.md) with both billing variables unset. No separate payment deployment is required.

## 2. Configure the merchant dashboards

Use a dedicated app or account for Wonder Farm. Use the live credentials and webhook identifiers from the same environment. Keep sandbox and live resources separate.

### Stripe

- Enable cards and subscriptions. The server supplies an inline MYR price to [Checkout](https://docs.stripe.com/api/checkout/sessions/create). Farm Club uses a 30-day interval. No Dashboard Price ID is required.
- Register a [snapshot webhook endpoint](https://docs.stripe.com/webhooks) at `https://wonder-farm.web.app/api/webhooks/stripe`. Use the account API version matching the installed Stripe SDK, currently `2026-12-16.endive`. Choose the events below.
- Keep the endpoint signing secret separate from the Stripe CLI listener secret. Use a secret or restricted live key with access to create, read and expire Checkout Sessions, read the associated payment and invoice data, and read and update subscriptions.
- Configure renewal failure reminders and a retry policy in Stripe Billing. See [Stripe subscription events](https://docs.stripe.com/billing/subscriptions/webhooks) and [period-end cancellation](https://docs.stripe.com/billing/subscriptions/cancel).

```text
checkout.session.completed
checkout.session.expired
invoice.paid
invoice.payment_failed
customer.subscription.updated
customer.subscription.deleted
charge.refunded
charge.dispute.created
```

### PayPal

- Use a verified Malaysian Business account with Orders and Subscriptions enabled on its live REST app. Record the seller's Merchant ID separately from the app Client ID.
- Create a new live [30-day Farm Club plan](payments.md#paypal-farm-club-plan) on that account. Check the actual approval page for the plan name, RM 12.90 price, 30-day schedule and absence of setup fees or trial periods. Do not change the plan price for existing subscribers.
- Register a webhook in the same app at `https://wonder-farm.web.app/api/webhooks/paypal`. Select the following [order and payment events](https://developer.paypal.com/api/rest/webhooks/event-names/) and [subscription events](https://developer.paypal.com/subscriptions/webhooks/). Save the webhook ID for [signature verification](https://developer.paypal.com/api/rest/webhooks/rest/).

```text
CHECKOUT.ORDER.APPROVED
CHECKOUT.PAYMENT-APPROVAL.REVERSED
PAYMENT.CAPTURE.COMPLETED
PAYMENT.CAPTURE.DECLINED
PAYMENT.CAPTURE.DENIED
PAYMENT.CAPTURE.REFUNDED
PAYMENT.CAPTURE.REVERSED
PAYMENT.SALE.COMPLETED
PAYMENT.SALE.REFUNDED
PAYMENT.SALE.REVERSED
BILLING.SUBSCRIPTION.ACTIVATED
BILLING.SUBSCRIPTION.UPDATED
BILLING.SUBSCRIPTION.PAYMENT.FAILED
BILLING.SUBSCRIPTION.CANCELLED
BILLING.SUBSCRIPTION.SUSPENDED
BILLING.SUBSCRIPTION.EXPIRED
CUSTOMER.DISPUTE.CREATED
```

For PayPal, subscribe to the v2 `PAYMENT.CAPTURE.DECLINED` event and keep the legacy `PAYMENT.CAPTURE.DENIED` event when available. If the dashboard omits a required event, verify the app's subscriptions before launch. The Farm Club plan must pause after one missed billing cycle and automatic collection of outstanding payments must be off.

Both endpoints use the existing Firebase Hosting `/api/**` rewrite. Customer commands require a Firebase ID token. Webhooks authenticate with the provider's signature instead. Browser return parameters and webhook amounts cannot award gems or extend membership by themselves.

## 3. Configure Cloud Run privately

These steps are for the owner when preparing launch. No live values belong in the repository, `.env.payments`, the Firebase web config, chat, screenshots or shell history.

1. In Google Cloud, select project `wonder-farm`. Create each provider secret in [Secret Manager](https://console.cloud.google.com/security/secret-manager?project=wonder-farm). Grant `wonder-farm-api@wonder-farm.iam.gserviceaccount.com` the **Secret Manager Secret Accessor** role on just those secrets.
2. In [Cloud Run](https://console.cloud.google.com/run?project=wonder-farm), select `wonder-farm-api` in `asia-southeast1`, then **Edit and deploy new revision → Variables & Secrets**. Use **Reference a secret** and expose each value under the exact name below. Pin a numbered version. See [Cloud Run secret configuration](https://docs.cloud.google.com/run/docs/configuring/services/secrets).
3. Configure only the provider you are preparing. Keep `GAME_ORIGIN=https://wonder-farm.web.app` and the existing Firebase environment. The server rejects enabled billing outside this service, production project or origin, and refuses emulator settings.

| Cloud Run variable | Value |
| --- | --- |
| `STRIPE_LIVE_SECRET_KEY` | Live Stripe server key beginning with `sk_live_` or `rk_live_` |
| `STRIPE_LIVE_WEBHOOK_SECRET` | Signing secret of the live endpoint beginning with `whsec_` |
| `PAYPAL_LIVE_CLIENT_ID` | Live REST app Client ID |
| `PAYPAL_LIVE_CLIENT_SECRET` | Live REST app secret |
| `PAYPAL_LIVE_MERCHANT_ID` | Malaysian seller's PayPal Merchant ID |
| `PAYPAL_LIVE_WEBHOOK_ID` | Live REST app webhook ID |
| `PAYPAL_LIVE_PLAN_ID` | Active live Farm Club plan ID beginning with `P-` |

## 4. Prepare the checkout controls and order history

Before deploying this release, add the `paymentOrders` index from [firestore.indexes.json](../firestore.indexes.json) in the default database with collection scope, `uid` ascending and `created` descending. Wait for it to become ready. The corresponding `testOrders` definition is for tests. The regular web and API deployment leaves indexes unchanged. Preserve the existing indexes and the deny-all client rules.

Deploy with `PAYPAL_BILLING=paused`. Follow [the operator guide](revenue.md#paypal-rollout-and-purchase-support) to assign an editor separately from revenue readers. The production policy starts closed with no selected products. Confirm an empty allowlist denies new orders. Select a known player code and only the RM 6 pack for a limited trial. Verify the player order page loads before launch. The emulator starts with its sandbox catalog available unless an emulator policy has been saved.

## 5. Check the switches

The independent, nonsecret environment variables are `STRIPE_BILLING` and `PAYPAL_BILLING`. Each accepts one of these lowercase values.

| Value | New purchases | Existing orders, webhooks, renewals and cancellation |
| --- | --- | --- |
| Unset or `off` | Hidden and refused | Provider disconnected. Use only before launch or after all agreements and orders are closed. |
| `paused` | Hidden and refused | Still serviced. Use this to pause sales after launch. |
| `live` | **Real charges possible**. PayPal also requires an allowed account and selected product. | Still serviced |

Leave both unset while testing locally. To check wiring before opening sales, set just the prepared provider to `paused` and deploy that revision. Never add live keys to the local test file. In PowerShell, the following read-only check prints only public capabilities.

```powershell
$config = Invoke-RestMethod -Uri 'https://wonder-farm.web.app/api/config'
$config.payments
```

When both are off, the property is absent. With only paused providers, `methods` and `subscriptions` are empty and `sandbox` is false. A paused revision checks configuration and webhook routing. It does not establish that a real charge will succeed. Check webhook delivery logs and signing configuration in the provider dashboard.

**Only at launch**, change the intended variable from `paused` to `live` and deploy the new Cloud Run revision. Public configuration deliberately omits PayPal from the lists in both states. Verify the serving revision's environment and check the signed-in shop on an eligible and an excluded farm. The authenticated payment check returns per-product methods for that account. A paused channel always wins over dashboard selections. Stripe remains independent. Verify settlement, the credited amount, a reload and a second device during the first authorized purchase. Watch errors and subscription events. Ordinary `npm.cmd run deploy` updates preserve the switches and secret references.

To stop new sales, change the affected variable to `paused`. Keep the credentials, service and webhooks working for prior purchases. Provider subscriptions can continue charging independently of the game. To end billing, cancel the agreements at the provider and reconcile outstanding payments before removing any integration.

## Operations and review

- **Cancel renewal** in **Cloud Shop → Farm Club** stops future billing. Stripe schedules period-end cancellation. PayPal cancels the agreement and the farm keeps its paid-through timestamp. Check both the provider and the in-game expiry. A failed renewal gives no extra days. Provider retries may still settle a failed payment.
- **Missing credit.** Check the payment on the provider, then find the order in `paymentOrders` using its internal order ID or `external` / `subscription` fields. Inspect webhook delivery for non-2xx responses and resend the matching event after fixing the cause. Reopening the game reconciles unfinished orders and overdue Club renewals. Never create a new charge to repair a missing credit.
- **Audit.** `paymentReceipts` is keyed by provider and PaymentIntent, capture or sale ID. It records the internal order, amount in sen, currency, account and any paid period. Receipt, wallet, membership and farm version updates share one Firestore transaction. Direct edits to farms or private verifier data can break sync.
- **Refunds, reversals and disputes.** A verified event creates a private `paymentReviews` record and adds its document ID to `paymentCheckouts/{uid}.holds` when matched to a farm. This pauses new checkouts. Gameplay, existing rewards and cancellation remain available. Existing subscriptions are separate agreements. Review their status with the provider. A reversal that arrives first prevents fulfillment of the reversed charge.
- **Resolve a review.** An authorized operator should compare the receipt with the provider's case, handle any refund or subscription cancellation with that provider, and document the outcome on the review. Remove only that resolved document ID from the account's `holds` array. Leave the review, event IDs, receipt, other holds and Club fields intact. An expired-season payment marked `review` needs a separate decision, usually a provider refund. It never unlocks the next season.
- **Monitoring.** Watch Cloud Run 4xx/5xx rates for both webhook paths, failed deliveries in each dashboard, unresolved reviews, unmatched transactions and aged open orders. A subscription event arriving before the corresponding charge is visible can return 503 for retry. Redact credentials, headers, redirect URLs, raw payloads and user data from support reports.
