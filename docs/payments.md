# Test Wonder Farm payments on Windows

Use this setup to try **Stripe Checkout for bank cards** and **PayPal Sandbox** in Malaysian ringgit (MYR). Only the local Auth and Firestore emulators receive test purchases. The game never asks for card details or a PayPal password. Enter test details only on the provider’s own checkout page.

**No deployment is needed.** Running `npm.cmd start` against live Firebase or deploying the game keeps payments disabled. Downloaded offline copies keep their simulated shop.

## 1. Prepare the game

Use a fresh PowerShell window in the Wonder Farm project folder. If the local emulator is running, press **Enter** in its terminal and wait for **Export complete** before restarting it or reinstalling packages.

The payment SDKs are development dependencies. On a fresh checkout, run `npm.cmd ci` once using the [project runtimes](../README.md#run-locally). Skip this if the new packages are already installed.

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

## 3. Configure the local server

Create a file named `.env.payments` beside the root `package.json`. In PowerShell, `notepad.exe .env.payments` opens it. Save it with that exact name, without a `.txt` suffix. Replace the placeholders locally and remove lines for unused providers.

```dotenv
STRIPE_TEST_SECRET_KEY=sk_test_REPLACE_ME
PAYPAL_SANDBOX_CLIENT_ID=REPLACE_ME
PAYPAL_SANDBOX_CLIENT_SECRET=REPLACE_ME
```

Git ignores this file. Keep it on this PC. Never paste credentials into chat, client code, screenshots, Firebase Hosting, or the game’s settings. The dev server reads the file at startup. It rejects live Stripe keys and uses PayPal’s sandbox endpoint exclusively.

### Optional Stripe listener

The game checks the payment on return and on the next sign-in. To test delivery **even if the browser never comes back**, install the [Stripe CLI](https://docs.stripe.com/cli/install), then run these commands in a second terminal using the same sandbox.

```powershell
stripe login
stripe listen --events checkout.session.completed,checkout.session.expired --forward-to http://127.0.0.1:8000/api/payments/stripe
```

Copy the listener’s signing secret into a fourth line in `.env.payments` and keep the terminal open.

```dotenv
STRIPE_TEST_WEBHOOK_SECRET=whsec_REPLACE_ME
```

Use the secret printed by [this listener](https://docs.stripe.com/cli), and restart the game whenever you change the file. The server [checks the signature](https://docs.stripe.com/webhooks) and fetches the matching Stripe payment before delivering anything. A generic sample event has no matching game order. Use a purchase from the shop to test delivery.

PayPal needs no public webhook or tunnel for this local flow. The game server verifies the approved order with PayPal, captures it, and checks the completed capture when you return or next sign in.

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
| Farm Club | RM 12.90 | 30 calendar days of perks and a daily 10-gem claim, no automatic renewal |
| Harvest Pass | RM 19.90 | Premium rewards for the current season, including earlier levels |

## If checkout is interrupted

- **No Test top-up tab** — Check the file name and use `npm.cmd run dev` with both local emulators. Reopen the loopback address after restarting. Only one provider button means only one method is configured.
- **Unfinished payment** — Reopen the farm with the same account. Choose **Resume checkout**, **Check payment**, or **Cancel checkout**. Finish the open order before starting another. Keep its provider configured until it is resolved.
- **Test checkout unavailable** — Check your connection and sandbox credentials. If you switched PayPal apps, restore the original credentials first. If the provider never opened or PayPal no longer has the test order, use **Cancel checkout** to clear it. Keep keys and tokens out of diagnostic logs.
- **Payment pending** — Wait for the provider, then use **Check payment**. Approval alone cannot add rewards. A payment for a season that has already expired cannot unlock the next season.

Prices, currency, product eligibility, player ownership and the transaction receipt are checked on the server. A repeated return or webhook can’t deliver the same purchase twice. The test records stay in the emulator. Enabling real payments would require a separate production integration and operational handling of refunds and disputes.
