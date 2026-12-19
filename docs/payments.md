# Test Wonder Farm payments on Windows

Use this setup to try **Stripe Checkout for bank cards** and **PayPal Sandbox** in Malaysian ringgit (MYR). Only the local Auth and Firestore emulators receive test purchases. The game never asks for card details or a PayPal password. Enter test details only on the provider’s own checkout page.

**No deployment is needed.** Running `npm.cmd start` against live Firebase on this PC keeps payments disabled. The hosted service defaults to off. See the [production guide](production-payments.md) for separate live credentials, billing switches and operations. Downloaded offline copies keep their simulated shop.

## 1. Prepare the game

Use a fresh PowerShell window in the Wonder Farm project folder. If the local emulator is running, press **Enter** in its terminal and wait for **Export complete** before restarting it or reinstalling packages.

The server uses the Stripe and PayPal SDKs. On a fresh checkout, run `npm.cmd ci` once using the [project runtimes](../README.md#run-locally). Skip this if the new packages are already installed.

To verify the integration **without any provider accounts**, run `npm.cmd test` with the dev emulators stopped. The suite uses local stand-ins for both services and a disposable Firebase project. None of these tests make payments or change your saved dev farms.

## 2. Get test credentials

You can start with either provider. Only configured methods appear at checkout.

### Stripe

1. In the [Stripe Dashboard](https://dashboard.stripe.com/sandboxes), create or select a sandbox for your Malaysian business. Check that cards are enabled.
2. Go to **API keys** and copy the sandbox **secret key** beginning with `sk_test_`. Keep it private. Wonder Farm uses the [server key](https://docs.stripe.com/keys) to create a hosted Checkout Session.

### PayPal

1. In the [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/), open **Testing Tools → Sandbox Accounts**. Create a Malaysian **Business** account for the merchant and a separate Malaysian **Personal** account for the buyer. Check the country on any defaults before using them. [PayPal restricts MYR to in-country accounts](https://developer.paypal.com/api/codes/currency).
2. Under **Apps & Credentials**, select **Sandbox**, then create a merchant app linked to that Business account. Copy the app’s **Client ID** and **Secret**. [PayPal app setup](https://developer.paypal.com/api/rest/)
3. In **Sandbox Accounts**, open the Personal account’s details to find its generated email and password. Use these only when signing into the PayPal Sandbox checkout. [PayPal test accounts](https://developer.paypal.com/sandbox-testing/accounts)

### PayPal Farm Club plan

PayPal needs an active subscription plan in the merchant account. Without a plan, PayPal can still sell the one-time offers. Stripe creates the recurring price as part of Checkout.

Create a [catalog product](https://developer.paypal.com/api/catalog-products/v1/) for the digital Farm Club membership, then use its product ID in [Create plan](https://developer.paypal.com/api/subscriptions/v1/#plans_create). For sandbox, use the **Sandbox** app with the API base `https://api-m.sandbox.paypal.com`. The request body below goes to `POST /v1/billing/plans`. Use a separate product and plan in each environment.

```json
{
  "product_id": "PROD-REPLACE_WITH_YOUR_PRODUCT_ID",
  "name": "Wonder Farm Club",
  "status": "ACTIVE",
  "quantity_supported": false,
  "billing_cycles": [
    {
      "frequency": { "interval_unit": "DAY", "interval_count": 30 },
      "tenure_type": "REGULAR",
      "sequence": 1,
      "total_cycles": 0,
      "pricing_scheme": { "fixed_price": { "value": "12.90", "currency_code": "MYR" } }
    }
  ],
  "payment_preferences": {
    "auto_bill_outstanding": false,
    "payment_failure_threshold": 1
  }
}
```

Check that the plan is active. The single regular cycle repeats indefinitely, every **30 days**. Use no trial, setup fee, extra tax or quantity selection. Save the returned `P-` ID. See [PayPal billing cycles](https://developer.paypal.com/subscriptions/customize/billing-cycles/) and [failed payment retries](https://developer.paypal.com/subscriptions/payment-failure-retry/).

## 3. Configure the local server

Create a file named `.env.payments` beside the root `package.json`. In PowerShell, `notepad.exe .env.payments` opens it. Save it with that exact name, without a `.txt` suffix. Replace the placeholders locally and remove lines for unused providers.

```dotenv
STRIPE_TEST_SECRET_KEY=sk_test_REPLACE_ME
PAYPAL_SANDBOX_CLIENT_ID=REPLACE_ME
PAYPAL_SANDBOX_CLIENT_SECRET=REPLACE_ME
PAYPAL_SANDBOX_PLAN_ID=P-REPLACE_WITH_SANDBOX_PLAN_ID
```

Omit the plan ID until the sandbox plan exists. Keep that plan configured while testing subscriptions.

Git ignores this file. Keep it on this PC. Never paste credentials into chat, client code, screenshots, Firebase Hosting, or the game’s settings. The dev server reads the file at startup. It rejects live Stripe keys and uses PayPal’s sandbox endpoint exclusively.

### Optional Stripe listener

The game checks the payment on return and on the next sign-in. To test delivery **even if the browser never comes back**, install the [Stripe CLI](https://docs.stripe.com/cli/install), then run these commands in a second terminal using the same sandbox.

```powershell
stripe login
stripe listen --events checkout.session.completed,checkout.session.expired,invoice.paid,invoice.payment_failed,customer.subscription.updated,customer.subscription.deleted,charge.refunded,charge.dispute.created --forward-to http://127.0.0.1:8000/api/webhooks/stripe
```

Copy the listener’s signing secret into its own line in `.env.payments` and keep the terminal open.

```dotenv
STRIPE_TEST_WEBHOOK_SECRET=whsec_REPLACE_ME
```

Use the secret printed by [this listener](https://docs.stripe.com/cli), and restart the game whenever you change the file. The server [checks the signature](https://docs.stripe.com/webhooks) and fetches the matching Stripe payment before delivering anything. A generic sample event has no matching game order. Use a purchase from the shop to test delivery.

### PayPal notifications

A normal browser return needs no public webhook. The server verifies the order, captures it and checks the completed capture. For Club it verifies the subscription and completed sale. To test PayPal webhook delivery through a private development relay, forward only the webhook POST path to `http://127.0.0.1:8000/api/webhooks/paypal`. Preserve the original body and signature headers. The server requires a loopback connection and local Host. Never expose the dev server or Firebase emulators publicly. Add `PAYPAL_SANDBOX_WEBHOOK_ID` from that Sandbox app to `.env.payments` and restart. The live guide lists the [events to subscribe to](production-payments.md#paypal).

## 4. Try a purchase

1. Run `npm.cmd run dev`. Open [the local test shop](http://127.0.0.1:8000/#topup) and sign in with a Firebase **emulator** account. Use the same address and browser profile throughout. You can also open **Cloud Shop → Test top-up**.
2. Select the **200 gems** pack. Confirm **RM 18.00** before continuing.
3. Choose **Bank card · Stripe** and enter [Stripe’s test Visa](https://docs.stripe.com/testing) `4242 4242 4242 4242`, any future expiry and any three-digit CVC. Use only test data. For **PayPal**, sign in with the sandbox Personal buyer from step 2 and approve the order.
4. Back in the game, check **History**. Expect one entry showing the provider and RM amount, 200 additional gems, and a Royal Chick on your first purchase. Refreshing should keep the balance unchanged.
5. Try **Cancel** on another checkout. The wallet and History should stay unchanged. To save your test farm when finished, press **Enter** in the dev terminal and wait for **Export complete**.

| Product | Price | Test reward |
| --- | ---: | --- |
| Gem pile | RM 6.00 | 60 gems |
| Travel pouch | RM 18.00 | 180 + 20 bonus gems |
| Treasure chest | RM 30.00 | 300 + 60 bonus gems |
| Royal treasure | RM 68.00 | 680 + 200 bonus gems |
| Starter gift | RM 3.90 | 100 gems and three permanent cosmetics, once per farm |
| Farm Club | RM 12.90 | Renews every 30 days in the sandbox, up to 30 daily claims of 10 gems per paid period |
| Harvest Pass | RM 19.90 | Premium rewards for the current season, including earlier levels |

### Check Farm Club

In **Cloud Shop → Farm Club**, choose **Test purchase**. Read the 30-day terms and check the consent box to enable the payment buttons. Verify the hosted page shows RM 12.90 every 30 days, then approve with test credentials. Check the expiry and claim the daily gems once. Use **Cancel renewal** and confirm. Verify the provider shows cancellation or scheduled cancellation and the perks still work through the paid time. Use separate emulator accounts to try both providers immediately.

The test suite exercises renewals, duplicate and delayed deliveries, refunds, sales holds and cancellation with local provider responses. A sandbox subscription is a real agreement in the provider’s test system. Cancel it before deleting its emulator account or changing credentials.

## If checkout is interrupted

- **No Test top-up tab** — Check the file name and use `npm.cmd run dev` with both local emulators. Reopen the loopback address after restarting. Only one provider button means only one method is configured.
- **Unfinished payment** — Reopen the farm with the same account. Choose **Resume checkout**, **Check payment**, or **Cancel checkout**. Finish the open order before starting another. Keep its provider configured until it is resolved.
- **Test checkout unavailable** — Check your connection and sandbox credentials. If you switched PayPal apps, restore the original credentials first. If the provider never opened or PayPal no longer has the test order, use **Cancel checkout** to clear it. Keep keys and tokens out of diagnostic logs.
- **Payment pending** — Wait for the provider, then use **Check payment**. Approval alone cannot add rewards. A payment for a season that has already expired cannot unlock the next season.

Prices, currency, product eligibility, player ownership and the transaction receipt are checked on the server. A repeated return or webhook can’t deliver the same purchase twice. Test records stay in the emulator. The [live payment settings](production-payments.md) use separate credentials, webhooks and Firestore collections.
