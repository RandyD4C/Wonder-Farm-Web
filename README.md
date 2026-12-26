# Wonder Farm · Cloud Town

Wonder Farm is a pixel-art farming game with four personal farms and a fifth island you can share with friends. Grow crops, breed hybrid seeds, and turn your harvest into goods for Sky Port orders. The game supports English and Simplified Chinese.

## Features

The [revenue dashboard and PayPal controls](docs/revenue.md) are available separately at `/admin.html`. Report access is read-only by default. Policy changes and order support replies require a second explicit authorization. See the [order history index and rollout checklist](docs/production-payments.md#4-prepare-the-checkout-controls-and-order-history) before releasing.

- Tend up to 16 plots per island. Crops keep growing while you're away and stay fresh once ripe.
- Combine pollen from two different crops to breed a hybrid. Special weather can give crops valuable traits.
- Sell your harvest or store it for recipes and orders. Spend stamps on decorations and permanent upgrades.
- Sign in with email and password or Google. Your farm, profile, and progress follow your account between desktop and mobile.
- Compare the weight of your biggest harvest and your album progress with friends. Choose a nickname and an animal portrait in **Ranks** or **Pals**.
- Defend Cloud Town in turn-based UFO battles. A win earns 450 coins.

## Install on a phone

Open [Wonder Farm](https://wonder-farm.web.app/) in your phone’s browser. Tap **Install** beside **Account** on the title screen, or use the browser menu directly.

- **Android Chrome** — Open **⋮ → Install and create shortcut → Install**.
- **iPhone Safari** — Choose **Share → Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**.

The windmill icon opens the game in its own window. You still need a connection to play with your account. For a separate offline game, use **Account → Download offline copy**.

## Farm level and skills

Open the level badge at the top left of any map or go to `#manor`. The new farm starts with four plots. Selling or storing the starter Sunflare Giant Melon earns the first skill point. The melon sells for 820 coins. Adopting Milo for automatic watering costs 3,500 coins.

Weight, quality, weather and mutations determine a crop's raw value. New crops pay full value up to 1,000 coins. Above that, each eightfold increase in raw value doubles the payout. Wishes keep their quality odds. Cooking adds 50% of the ingredient total, up to 500 extra coins. Perfect heat adds another 20% to the finished batch.

**XP guide** shows how much each activity has contributed. Planting, harvesting, clearing plots, finding new album entries, collecting animal and town products, completing deliveries and exploring the ocean all count. Existing saves receive credit from recorded progress. The original six plots on older farms, unlocked features, adopted cats, ripe crops, stored goods and previously mixed jars retain their state. Restart an existing Node server and reload the game together after updating so the farm, kitchen and bazaar use the same prices. Existing goods and listings retain their original values.

Farm levels last across seasons and are shared by your four personal islands. Level 100 allows 99 points across five branches with 20 ranks each. Preview the next rank before spending a point. The first full reset is free. Further resets cost 200 coins per spent point.

| Branch | Effect per rank |
| --- | --- |
| Growing | 2% faster growth and 1% toward an extra fruit per harvest. Every full meter stores an ordinary 1 kg fruit of the same species without additional album or harvest credit. |
| Research | 0.5 percentage points more natural mutations. Every 10 ranks reduces Lab pollen cost by one, with a minimum of one after the free first treatment. |
| Ranch | 1% toward an extra egg, milk or refunded feed per unit. Each meter pays out separately at 100%. |
| Trade | 4% more base port and residential order bonuses and 3 extra coins per train item. The goods retain their original value. |
| Exploring | 3% higher relative weight for rare or better fish and one extra second of dive air every four ranks. |

Collect earned supplies together under **Rewards**. Titles and perks activate automatically. Level 15 adds one stamp per port order. Level 20 saves 10% on clearing outer-island plots. Level 30 adds two pearls for reaching 240 m. Level 40 saves two pollen on Golden and Cosmic quality recipes. Level 50 unlocks the Star Castle in the garden editor. At level 100, enable Aurora Bloom under **Rewards** to change the farm sky and postcards.

## The Fifth Island

Sign in and open **The Fifth Island** from the island map or **Pals**. You can also use `#fifth`. For local multiplayer, open [the island](http://127.0.0.1:8000/#fifth) in separate browser profiles with different emulator accounts.

1. Become friends using **Pals → Add friend** and accept the friend request.
2. One player creates a private island, then invites up to three accepted friends through **Pals** on the island. Each invitee opens The Fifth Island and chooses **Join**. The lobby checks for invitations while open.
3. Open **Build**, choose a lot, and plant a pumpkin from the shared chest. Another player can add wheat to grow a bakery, even after the first player signs off. Enter the bakery to make a pie together.

The island fills the screen. **Esc** or the back arrow takes you out of an activity or menu. To return to your farm, select the **Ferry** at the lower left of the map and confirm **Sail home**. This keeps your membership and shared progress. Use **◇** to fit the island if you’ve zoomed in.

Each player can belong to one island. Joining closes other invitations. The owner can revoke invitations and remove members. **Pals → End membership** gives up your spot. If the owner leaves, the longest-standing remaining member takes over. The last member must confirm permanent deletion of the island and its album before leaving.

### Island life

- **Fields** gives the group six plots with free seeds. Watering halves the remaining growth time. Crops stay ripe until picked. Harvests add timber and two crops to the chest, or three if another pal watered or harvested. **Decor** spends one timber per piece and refunds it when stored.
- Tap grass to walk, drag to pan and pinch or scroll to zoom. Use your portrait for emotes and to choose fishing, guitar, baking or napping while away. Visit another character to leave a gift, sit together or take a group photo. With the map focused, use the arrow keys to walk or select a decoration spot and Enter to place it.
- **Village** introduces Chestnut after a bakery opens, Pip after the first catch and Luna after a sky delivery or an observatory opens. Help a visitor move in and reach three hearts to earn extra milk, Ice Lotuses or Moon Peaches.
- Every 14 days at midnight UTC the festival changes. Prepare a spring picnic together to breed Frostbloom, compete for the heaviest summer watermelon, grow a giant autumn pumpkin, or exchange secret winter gifts. Unfinished preparations wait until the season returns. The **Family album** keeps milestone postcards and the harvest record, plus up to 12 removable group photos. Each can be downloaded as a PNG.

| Plant | A pal adds | Building and benefit |
| --- | --- | --- |
| Pumpkin or Berry | Wheat | Bakery for pies or tarts |
| Pumpkin or Berry | Milk | Creamery for ice cream |
| Snow Pear | Ice Lotus | Snowflake Spa to ripen the fields |
| Lantern Fruit | Moon Peach | Moonlight Café to boost three harvests |
| Galaxy Lily | Starfruit | Stargazing Observatory to trace a constellation and call a meteor shower |

### Shared activities

Choose **Together** or **Adventures**. When a friend starts playing, tap **Join** on the map to meet them in the same activity. Open the activity again to continue from the island’s shared checkpoint.

For a longer session, try **Adventures → Ocean Expedition → Set sail**. The captain steers a boat that glides until something stops it. The other player guides a manta one square at a time. Use the manta to stop the boat on the gold ring, then swim to the mint ring. One player calls and the other echoes in the green zone. Tap an empty square to signal the crew, or select a role to cover a friend.

The 15 bays are designed for a 15–30 minute expedition. Explore Sun Ruins and Star Isle in either order to unlock the anchor and reef leap before reaching the whale. Every move saves. Collect 10 pearls for a Moon Peach and finish 10 bays with a partner singing the other part for an Ice Lotus. Once rescued, the whale visits your waterfall and appears in new family photos. Tap the whale to replay the voyage on mirrored charts.

| Menu | Activity | How to play together |
| --- | --- | --- |
| Together | Kitchen Party | Route ingredients onto trays while your partner times the cooking. Choose upgrades between courses. |
| Together | Legendary Fishing | Locate fish with sonar, time the bite, steer against currents and manage line tension. Solve reef puzzles to land the catch. |
| Together | Cowboy Chaos | Whistle to move the herd while a pal lassos cows or holds one still. Match numbered pens in later pastures. |
| Together | Sky Delivery | Fly the balloon and catch fruit while a friend shifts the baskets and reverses the wind. Dodge storms and time each drop. |
| Adventures | The Great Farm Heist | Record a chicken’s route and let a friend run alongside the recording later. Replay, undo or retry the run. |
| Adventures | UFO Invasion | Take turns attacking. Between turns, match touching pumpkins to mark a target, berries to heal, or lotuses to recharge skills. |

Clear all 12 pastures to unlock the cow hedge in **Decor**. Finish every Sky Delivery to fly a fish kite. After a full trail, **Retry stage** takes you straight to a missing star. Stay within the move target and time at least two catches or drops in green to earn all three stars. The first 36-star finish on each trail sets off fireworks on the island.

Island actions use the authenticated `/api/island` endpoint. The server checks membership, applies moves in Firestore transactions and records retry receipts. The open island watches a separate live document for movement and game revisions. Island supplies, activity rewards and album data stay separate from private farm progress, money, rankings and downloaded solo games.

## Map controls

Drag to pan in Farm, Ranch, or Town. Pinch, scroll the mouse wheel, or use **+** and **−** to zoom. This browser remembers your zoom and position separately for each map. The diamond button resets the current view. On mobile, Farm and Ranch start zoomed in to fit all plots or pens.

On mobile, tap a plot, animal, or building to see its actions. **Seeds**, **Wish**, **Pens & feed** and **Build** open the relevant panels on each map. Check the plot and crop shown before spending a Wish. Swipe down or tap empty space to close the panels. Tap the coin counter to see your exact balance.

Choose **Sweep** and drag across plots. Checkmarks preview the selection until you lift your finger or release the mouse. **Store** keeps the harvest. **Sell** skips hybrids, mutations, targeted crops and Crystal or higher qualities. To sell a protected crop, leave Sweep and use its individual Sell button. Drag from the landscape to pan.

**Plant** uses the selected seed. **Replant** remembers the last crop harvested on each plot, including after a reload. Both use only seeds in your bag. In Replant, **Need** shows the shortage for each crop across the current island. You can buy one seed or the displayed shortfall at the quoted price. Hybrid seeds still require breeding or rewards.

At 16 plots an island starts requesting two crops. Check **Seeds** or the island map. Harvest six of each in any order. The full bonus is 6,600–8,400 coins. Tap either crop in Seeds to start a sweep. Selling and storing both count, and you can still use the stored fruit for recipes or deliveries. Each island keeps its own counts until you finish the pair, then switches to a new request. Other crops leave the counts alone.

After all four gilded gates, each island starts at full pay, including any request in progress. Its next request pays 25% of the listed full bonus, then 10% on further repeats. Switching islands or reloading keeps each rate. Ordinary crop prices, stored goods and listings keep their full value.

**Trade** and the festival **Market** and **Feast** combine crops with production. Before shipping, pick one of the supplying islands under **Next harvest bonus**. Its current pair returns to full pay with all picks preserved. After that pair the rate steps down again. You cannot bank refills. Local orders and the festival’s opening Harvest keep their usual rewards.

While planting a requested crop with **Sweep**, you can buy just the seeds still needed. Once enough crops are in the ground, **Pick next round** shows the next pair. Plant those in spare plots and wait to pick them until you finish the current request.

Choose **Sweep → Mixed** or **Seeds → Plant mix** to plant both requested crops in one drag. The fruit on each empty plot previews what will grow there. Green covers the current request. Keep dragging onto spare plots to plant ahead in gold. Release to use seeds from your bag, or release outside the map to cancel. If you're short, you can buy the displayed mix at the quoted price or use the stock you have.

A gold hourglass marks crops planted ahead. Sweep holds them until the current request is complete. A full sweep can collect them last, even if you started at the gold end. When moving a gold crop could affect an active picking challenge, Sweep leaves early picks in the field. Leave Sweep to pick one immediately.

Music starts on your first interaction unless you muted the game. The speaker opens separate music and effects sliders. This browser remembers the levels and mute setting.

## Storage and bulk sales

Choose **Sky Port → Storage → Bulk sell**. **Ordinary** selects plain fruit, eggs, milk and wheat across all pages. Hybrids, higher qualities, mutations, weather traits, kitchen batches and processed Town goods require an explicit selection. **All** includes them. Add or remove individual items before choosing **Review**.

Open **Reserve for this sale** and select recipes or current contracts. Each selection protects one batch or delivery. Local fruit takes priority, then the least expensive matching goods are set aside. A missing product reserves its available ingredients, even if the recipe is incomplete. For example, a Bread order keeps Flour or, if none is stored, Wheat. The review lists special goods first and shows the exact total. **Edit** keeps your selection. Reservations apply only to this sale.

## Island contracts and Grand Tours

Open **Contracts** on the island map or **Island contracts** in **Sky Port → Orders**. After claiming the starter quest graduation gift, **Tasks** also opens your local contract or the Grand Tour at 64 plots. You can still review starter quests from the title screen. Each farm has its own four orders. Harvest the named fruit on that island and choose **Store**. The current order stays until delivered. **Up next** shows what to grow or make for the next one.

Use the button beside a missing item to visit the farm, Kitchen or Town. Entering the Kitchen from a contract sets aside the fruit needed for that delivery. Check the remaining ingredients before cooking. Storing the finished batch takes you back to the contract. Opening the Kitchen directly uses the least expensive matching ingredients.

**Quick** spends 80 coins to store a regular batch immediately. It asks before using special ingredients. **Cook** is free and leaves you a chance to hit perfect heat for a 20% bonus. Both options need an empty pot.

### Harvest challenges and the chef

Choose **Sky Port → Orders → Harvest challenge** for an optional three-crop picking order. Plant ahead in any order. Sell or store the named crops in sequence to earn two stamps. Sweeping works in the order you touch the plots. Other harvests leave your progress intact. Tap the fruit on the tracker to go straight to its plot. Tap the count to see the list, plant ahead or end a free challenge.

Open **Kitchen → Chef's special** and choose two different fruits. Each contributes a flavor and a sweetness score. **Chill** adds Fresh and lowers sweetness by one. **Lime mix** adds Tart and keeps sweetness unchanged. **Glaze** adds Rich and raises sweetness by one. For a Fresh, Floral and Rich order, try glazing Windbell melon and grapes or chilling pumpkin and grapes.

You earn the resale value of both fruits plus one tip. Match the sweetness, cover all three flavors, or do both. The best tip is always possible with ordinary fruit.

| Match | Chef's special | Kite show |
| --- | ---: | ---: |
| Sweetness | 100 | 100 |
| All three flavors | 300 | 1,200 |
| Both | 500 | 2,400 |
| All three flavors and the technique's ✦ rule | — | 3,600 from show 9 |

From the ninth kite show, two techniques offer optional chef challenges. Match **all three flavors** and the ✦ rule under one technique. A fruit name asks you to use that ingredient. Tap its technique to browse the fruit's island without losing your pair. **Same score**, **1 apart** and **2 apart** compare the two fruit sweetness scores before cooking. Check the preview before planting. Each top-tip dish needs at least one fruit outside the picking list, and you can still finish the show with a regular dish.

You can plan a dish before you have the ingredients. Once the combination works, use the button below the techniques to find a missing fruit. If you need both, water the first crop to reveal a shortcut to the second. Choose **Store** on its plot to return to the dish. A chef order opened from a contract respects its set-aside fruit. Your farm remembers the dish you are planning. **Bulk sell** reserves its available ingredients unless you uncheck the dish under **Reserve for this sale**.

Every contract pays the full sale value of the goods plus a bonus. The first four deliveries on **each island** every farm day earn an extra payment. A pair of crops earns 350 extra coins in total (150 on repeats) and 2 stamps. Two crops and a prepared product earn 1,500 extra coins (300 on repeats) and 3 stamps. Each delivery grants 40 farm XP. A new day refreshes the bonus and leaves unfinished orders in place.

At **64 plots**, a Grand Tour asks for one crop from each island and two prepared products. A tour adds 3,500 coins, 5 stamps and 120 farm XP. The first four tours grant permanent upgrades in the order below. These bonuses have no daily limit. All contracts earn 25 season XP. The Trade skill scales the base coin bonus (150, 300 or 500), Lantern Lights add 80 coins, and level 15 adds one stamp per delivery.

| Island | When the bonus applies | Starting bonus | After its tour |
| --- | --- | --- | --- |
| Windbell | Watered melons, berries and pumpkins | 25% faster growth | 50% faster |
| Citrus | Beside a different crop, sharing an edge | 50% faster growth | 75% faster |
| Frost | Watered crops | +20 percentage points to mutation chance | +30 points |
| Starlight | Night, including time away | 100% faster growth | 150% faster |

### Tour collection

After the fourth tour, choose between two shipments. **Trade** keeps the 3,500-coin bonus and earns one mark. **Collector** asks for four prepared products alongside the four crops, adds 1,250 coins and earns three marks. Both pay full resale, stamps and XP. You can switch freely until you deliver. Finishing either shipment replaces both offers. Storage can reserve ingredients for either one.

Open the collection above the shipment choices to preview each design. Earn the **Bell arch** at 3 marks, **Citrus cart** at 12, **Frost fox** at 24 and **Moonship** at 36. Marks accumulate automatically, including one for every tour beyond four on an older save. Choose **Place** or visit **Decor → Tours** to put free copies on any island.

### Island projects

After four Grand Tours, open **Tasks → Projects**. Each building appears on its home island and benefits the entire farm. You pay for each stage separately. Tap the building to upgrade it or open its tool. Faster production applies to new batches.

| Island and project | Stage 1 | Stage 2 | Benefit at each stage |
| --- | ---: | ---: | --- |
| Windbell · Seed House | 8,000 | 24,000 | Buy all five standard seeds up to 2 or 6 each at current prices |
| Citrus · Jam Works | 14,000 | 42,000 | Cut Kitchen times by 25% or 50% |
| Frost · Feed Silo | 20,000 | 60,000 | Shorten egg and milk production by 4 or 8 seconds |
| Starlight · Clock Tower | 28,000 | 84,000 | Shorten Flour, Bread and Cheese production by 3 or 6 seconds |

### Island festivals

Once you earn Moonship, **Festival** replaces Collector. Deliver **Harvest**, **Market** and **Feast** for each host, starting with Windbell. Each delivery earns 100 farm XP, stamps, resale and a bonus. Take Trade orders at any time without losing your festival progress.

Each host awards a permanent lantern. Place it on any island under **Decor → Lights**. A second festival upgrades every copy to twin lights and a third turns them into gilded gates. Once you have all four lanterns, each Market and Feast offers a choice. **Orchard** uses more crops and earns one extra stamp. **Craft** uses more prepared goods and adds 800 coins to the bonus. Either menu completes the step. After all 12 stars, festivals are replayable for ordinary delivery rewards.

### Kite shows

After all four gilded gates, open **Tasks → Kite show**. Preview the picking order and try a dish before paying. Windbell costs 18,000 coins, Citrus 26,000, Frost 34,000 and Starlight 42,000. Sponsorship lasts until you finish, even across saves. Free picking challenges are still available between shows.

Complete the harvest and serve the dish in either order. Storing the first and last requested crops always gives you a possible pairing. Returning hosts invite guest islands, so check the two origins on the chef's menu. The cooking style determines the ribbons. After eight designs it also chooses a second kite to fly alongside the first. Tap a flying kite or open **Kites** to move, replace or take down a design. Your collection is permanent.

### Second servings

From show 9, pick the first requested crop before serving to reveal a guest's preferred start and required finish. Selling or storing that crop both work. Choose two fruits for the main dish, then open **Second serving**. You can still serve the original dish at any time for its usual tip.

- **Pantry** starts with a portion of either main fruit. Link three different toppings to earn 1 mastery star and 1 stamp. Start on the guest's preferred flavor for 2 stars and 2 stamps without using any extra fruit.
- **Orchard** starts with one extra fruit of the requested flavor. Link two different toppings to earn 2 stars and 2 stamps. Some requests use the picking list. Others give you a reason to grow something different or use stored goods.

Each topping connects two flavors in either direction. Match the current flavor and land on the target on the last move. After the first topping, the guest suggests an alternative with a topping to use or skip. Check the finish too. Even when the target stays the same, the path changes.

- **Keep** follows the original request for the original reward.
- **Adapt** keeps your first move, changes the available toppings and gives you one more move. Meet both new conditions for an extra star and stamp.

Switch between the two paths or **Undo** for free. An unfinished path can be resumed on the same device. **Add to dish** attaches the solution and reserves any extra fruit in Bulk sell. You can still edit or remove the serving. The Kitchen consumes the ingredients and pays their resale value plus one main dish tip when you serve. Stars and stamps arrive when the whole show ends.

### Farm mastery

Open **Kite show → Mastery** after eight shows. Each island and technique combination counts once, including earlier kites. Choose abilities for free before sponsoring. The current show's choices stay fixed, so changes during a show apply to the next one.

| Unlock | Goal | Benefit |
| --- | --- | --- |
| Crop Plan | 8 shows | Mixed prioritizes the island's remaining picks and planned dish, then fills demand. Sweep holds fruit needed for later picks. Exit Sweep to harvest it individually. Plant hybrids manually. |
| Infusion | 2 stars and all 3 techniques | When two fruits cover two requested flavors, any technique can supply the third. Its sweetness and kite partner stay the same. |
| Courier | 6 stars, 5 combinations and both serving styles | After the first pick, spend a spare Common fruit of the matching flavor to cover one later stop. Hybrids, mutations, fruit with extra effects and planned ingredients stay protected. This earns no harvest or sale credit. |
| Two active abilities | 10 stars, 8 combinations and 2 of each serving | Combine two abilities for a show. |
| Three active abilities | 20 stars, all 12 combinations and 4 of each serving | Equip all three together. |

### Star shows

With three ability slots, open **Kite show → Star shows**. All lifetime stars above 20 count, including those earned before this update. Each entry costs stars in place of the normal coin sponsorship. Windbell costs 4, Citrus 5, Frost 6 and Starlight 7. Previews are free. Entering pays once, even if you leave and resume. Spending never reduces lifetime mastery, stamps or abilities.

| Show | How to play |
| --- | --- |
| Echo bat | Open with any of the first three crops. The other two follow in rotation, then mirror your first two picks in reverse. |
| Prism ray | Pick by flavor in order. A matching crop on any island counts. |
| Dawn phoenix | Pick two crops and serve. The technique decides the remaining route. Check the Kitchen for this show's island and pick count under each technique. |

During a Star show, **Keep** also saves the starting fruit in Storage. Pantry saves the main fruit you started with. Orchard saves the extra fruit. You get the full tip and the resale value of the fruit actually used. **Adapt** uses all the ingredients and earns the extra star and stamp. The second serving is always optional.

Each win adds a permanent kite to **My kites**. Win the same Star show with all three techniques to crown every copy of its kite. A check beside a technique in the Kitchen means you already have its ribbon.

### Island restoration

Open **Tasks → Island restoration** after your first crown. Previous crowns count. Pick a site to see its landmark and fee. Funding is optional and leaves your crowns and mastery intact.

| Permanent landmark | Crowns needed | One-time cost |
| --- | ---: | ---: |
| Lily Spring on Windbell | 1 | 48,000 |
| Citrus Wheel on Citrus | 1 | 88,000 |
| Cedar Baths on Frost | 2 | 140,000 |
| Starfall Shrine on Starlight | 3 | 220,000 |

Turn the tiles until water reaches every square, then open the channel. A tap turns clockwise. Right-click or Shift-click turns the other way. Restore the Inlet and Cascade in either order. Each site keeps its layouts and your unfinished work. Undo and Reset are free. Tap a restored landmark on the farm to see its helpers or open Trade for that island. It adds no production bonus.

Signed-in Pals can see funded projects independently of private farm visits. Under **Pals → Help restore**, either player can help the other for free without owning a crown. Solve a channel and choose **Send to Pal**. Only one contribution per channel is needed. The owner opens **Pal help ready** in Pals or checks help at the site to accept it. The helper can revisit the finished project under **Pals → Springs**. Solo and offline players can complete both channels themselves.

## Plant mutations

Open **Lab** in Farm or go to `#mutations`. Choose a growing crop or plant one seed from your bag in an empty plot. Preview all six mutations, then confirm to guarantee one when your crop ripens. Your first treatment costs no pollen. Later treatments use pollen from the same crop slot. Matching the current weather saves one pollen. A treatment cannot be changed once applied.

Before Research and island bonuses, untreated crops have an 8% chance of mutating at ripening, increasing to 16% after watering. The weather at that moment determines the mutation, including while away. A wish ripens a crop immediately and respects both its quality recipe and its chosen mutation.

| Weather | Mutation | Sale value | Pollen cost before discount |
| --- | --- | --- | --- |
| Sunny | Sunflare | ×1.25 | 2 |
| Rain | Dewdrop | ×1.4 | 2 |
| Storm | Stormwing | ×1.6 | 3 |
| Snow | Frostbloom | ×1.8 | 3 |
| Full moon | Moonwing | ×2 | 4 |
| Meteors | Starfall | ×2.5 | 5 |

The multiplier stacks with crop quality, weight and weather traits. Stored and traded fruit keeps its mutation. Selling or storing your own harvest fills the separate **Album → Mutations** collection, with 36 entries per island and 144 in total. Collect all six mutations of one fruit on an island to earn a hybrid seed once. Buying a crop does not earn an entry. The original quality leaderboard is unchanged.

### Ultimate album

Choose **Album → Ultimate**, use the **Ultimate** tab in the Lab, or open `#ultimate`. Pick an island and a fruit. Each row shows one quality and each column shows one mutation. There are 36 combinations per fruit, 216 per island and 864 across all four islands.

Tap a cell to preview the combination and see how to grow it. A clock marks a matching crop in your fields. Both traits must be on the same crop when you sell or store your harvest. Buying fruit does not count. Each entry keeps your highest weight and highest harvest value separately. Neither duplicates nor the Ultimate album change the quality leaderboard or the existing hybrid seed rewards.

Where a first-time quality recipe is available, you can start it from the detail view, then confirm the mutation separately in the Lab before the crop ripens. A mutation by itself does not guarantee a quality. Old saves recover combinations explicitly recorded in the player's heaviest harvests or trophy cabinet. Separate quality and mutation counts cannot establish a pairing.

## Garden studio

Tap **Decor** in Farm or open `#garden`. Preview either free layout and choose **Apply layout**, or select a piece and tap the grass. Use **Trail** to draw paths, fences and hedges with one swipe. Tap a preview tile to remove it from the trail. Confirm with **Place**.

Tap a placed piece to move, turn or store it. Undo and redo work on up to 40 edits per island during play. Confirmed changes are saved automatically and appear on your postcards. Expanding a field stores any decorations in its footprint and resets that island's edit history.

Eight designs are free. Unlock the cherry tree, windmill, gazebo and lucky cat with farm coins. Each unlock is permanent across all four islands and lets you place unlimited copies wherever they fit. Undoing a placement keeps the design unlocked and does not refund the coins.

## Player market

Open **Market** on the farm, use **Warehouse → Player market**, or visit `#bazaar`. The live market connects players in the same Firebase project. **Practice** uses sample goods, a separate balance and a test buyer. Practice resets on reload and is the only market in offline copies.

- Browse the 200 most recent active offers. Filter by product or sort by asking price. Each offer is one warehouse item. Purchased goods go directly to the warehouse and do not unlock album entries.
- Store a harvest, animal product, workshop jar or town product and open **Sell**. Set an integer price from 1 to 99,999,999 farm coins. Listing removes the item from storage. Each player may have ten active offers.
- **My stall** lets you withdraw an unsold item or collect the full price of a sale. The farm's market badge counts pending payouts.
- A transaction interrupted by a network error can be resumed by opening the market again with the same account on either device. The offline export excludes the online identity and pending requests. Resolve any pending trades before taking a portable copy.

The game saves a reservation to Firestore before sending a trade. The server checks that the buyer has paid or the seller has removed the actual item from their warehouse. It updates the listing and records the receipt in one transaction. Retrying a lost response returns the original result. Only that receipt can release the reservation and credit goods, proceeds, or a refund.

## Shop and Harvest Pass

Online players can earn gems, spend them on outfits, and collect rewards from the free Harvest Pass. Existing purchases, membership benefits and premium rewards remain valid until their usual expiry. New simulated top-ups, starter gifts, memberships and premium upgrades are disabled online.

Developers can [test Stripe Checkout and PayPal Sandbox in MYR](docs/payments.md) with the local Firebase emulators. Test purchases only affect that local farm.

**Real payments default to off.** The [production setup guide](docs/production-payments.md) covers provider activation, webhook verification, Cloud Run secrets and pausing sales. When explicitly enabled, the hosted shop offers gem packs, the current Harvest Pass and Farm Club at RM 12.90 every 30 days. Players must agree to auto-renewal and can cancel from Farm Club while keeping paid access. Existing one-time memberships never convert automatically.

Downloaded offline games still include the following simulated RM offers. Offline copies never send payment requests or renew a purchase automatically.

- **Starter gift** (RM 3.90) grants 100 gems and three permanent cosmetics once per save. Any first simulated purchase also grants the crowned chick.
- **Farm Club** (RM 12.90) lasts 30 local calendar days including the purchase date. Claim 10 gems each day. One-click whole-island harvesting and sowing, optional auto-feed and the club outfits last until expiry. The helpers only use existing seeds or feed.
- **Harvest Pass** runs for 30 local calendar days per season, starting when a save first loads this version. Earn XP through farming, ranching, production, transport, check-ins and town defense. Both tracks share 50 levels. Unlocking premium (RM 19.90) adds the current season’s premium rewards, including earlier levels. Earned rewards are collected automatically when the season ends. Duplicate seasonal cosmetics grant 30 gems.

Open the shop with `#shop`. Direct links include `#starter`, `#membership`, `#season` and `#outfits`.

## Adventure rewards

Each new solo clear grants **60 farm XP and one hybrid seed**. The first **three rematch wins per farm day**, shared across adventures, each grant **12 farm XP** and the supply below. New clears still pay after that limit. Check **Farm level → XP guide** for your shared count. Ordinary game prizes, relic XP and depth records still apply. Practice and watching replays earn no adventure rewards.

| Adventure | First clear | Supply for a rewarded rematch |
| --- | --- | --- |
| Bakery Heist | Each level | One pumpkin seed |
| Ranch Heist | Each level | Two feed |
| Ranch Fair | Each course | Two feed |
| Guard | First successful real defense | Two timber |
| Ocean | Each island treasure and the first 240 m dive | One grape seed |
| Sky Port Sling | Finish nine launches with at least three fruit delivered | One peach seed |

At **64 plots**, earn up to **three delivery passes per farm day** by winning a Bakery or Ranch Heist (once per level each day), repelling a real raid or finishing nine Sling launches with at least three fruit delivered. The pass and rematch limits are separate.

On a Grand Tour or festival delivery, **Use pass & deliver** can cover one missing Kitchen or Town product once everything else is packed. You earn the full bonus and the resale value of the goods you supplied. You can always make the product yourself and keep the pass. Unused passes expire at farm midnight.

## Sky Port Sling

On the **Windbell** farm, tap the rabbit balloon and choose **Orders → Sky Port Sling**. Play three courses with three launches each. Choose a power between courses. Your powers last for the rest of the run.

Drag up and right to aim, then release. You can also use the arrow keys to aim and Space to launch. Fly through fruit to pick it up. Heavy cargo pulls you down, while updrafts and mushrooms lift you.

Tap or press Space over a basket to drop your heaviest fruit. Land in a basket to deliver the rest. Scoring with both a drop and a landing doubles the flight's points. A berry earns 100 points, a melon 150 and a pumpkin 200. Missed fruit returns on the next launch.

Close Sling to pause and resume during the same session. Your best score is saved with your farm. Play for free with no inventory cost, then retry the same route or start a new run.

## Ocean Adventure

Select **Ocean** or open `#ocean`. Tap the sea to steer the cat's fishing boat, or choose a destination on the chart to sail to a sparkling shoal. Shell Bay, Coral Reef and Star Trench have separate pools of fish. Casting near a shoal improves the odds of encountering a rarer species.

Cast for free, then tap **Hook** within three seconds of seeing the exclamation mark. Hold to raise tension and release to lower it. Keep the pointer in the moving green band to land the fish. The space bar also works. Tight or slack lines can lose a fish. Changing scenes ends a pending cast without a penalty.

The album tracks all 20 species, their catch counts and their best weights. Sell the last catch from the log or open the basket to sell by species or sell everything. Sales credit farm coins and leave all the album records intact.

Three destinations are available below the fishing controls. All three are free to visit.

- **Aquarium** (`#aquarium`) holds one fish per species, up to six. Choose **Exhibit** after a catch or add fish from the basket. Tap the water to feed the fish. Tap an exhibit slot to return that fish to the basket at its reserved value. Basket sales leave exhibits alone. An empty tank shows demo fish without changing the album.
- **Islands** (`#archipelago`) saves a separate treasure hunt on each island. Each clue counts horizontal and vertical steps. Only green squares still fit all the clues. First finds earn coins and a permanent dive perk. Repeat finds earn pearls. Find two different relics to unlock the Temple aquarium.
- **Deep dive** (`#dive`) lets you steer by tapping a lane or pressing the left and right arrows. Pick up air, pearls and chests while avoiding jellyfish. Surface early to keep everything. Running out of air costs all chests and half the pearls rounded up. Reach 240 m to earn four bonus pearls and unlock the Grotto aquarium. Spend pearls on longer dives between trips. An interrupted dive resumes from the last saved position when you select **Resume dive**.

## Ranch Fair

Open **Ranch → Fair** to match pairs across three meadows. Rice reveals the cards one extra time. Taffy adds two turns. Each course opens after clearing the previous one. Rounds save after every flip. Play as often as you like without spending coins, gems or tickets.

Win treats and clovers by clearing a course. A perfect round earns two extra clovers, and one or two mistakes still earn one extra. Use clovers in **Pals** to adopt any of eight companions. Each brings a different gift every four products collected while active. Resting pals keep their progress.

After feeding a hen or cow, choose either petting for a 25% time reduction or spending one treat for double output. Both units count when selling, storing or collecting a companion gift. Auto-feed only uses regular feed.

## The Great Farm Heist

Open **Town → Heist** using the masked chicken. **Bakery** and **Ranch** are available immediately and use no farm resources. Choose a job to see its roadmap. The chicken marks the newest unlocked level. Tap any cleared level to replay it. Once you have more than ten levels, use the page arrows or enter an unlocked number and choose **Play**.

Before clearing Level 1 of each job, choose **Start** on the instructions screen to play. Use **?** to review the rules during a level. You get five chickens per level. Each has 30 seconds starting with its first move, cluck or bell ring.

The speaker beside the level name controls the game's music and sound effects. Bakery pairs plucked strings with piano. Ranch uses banjo and galloping hoofbeats. Both scores pick up in the last 10 seconds of each turn and pause when you open Help.

Tap to walk and interact. For eight-direction movement, drag the circle pad or use WASD or the arrow keys. Hold two keys together to move diagonally. Release to stop immediately, even between tiles. Press **Space** to interact with a nearby object or **Stay** on a gold switch. Tap a haystack to hide and move to come out.

Each chicken repeats its route and actions on later attempts. **Rewind** (R) ends a turn early and leaves that chicken in place. Captured chickens replay up to the moment they were caught. **Undo** removes the most recent recording, even after the fifth attempt.

Both jobs award **3 stars** for winning with 1–3 chickens, **2 stars** for 4 and **1 star** for 5. The winning chicken counts. Undoing a turn removes it from the total. Each roadmap shows your best stars per level. Older clears keep their checkmark until you win them again.

- **Bakery** — Hold the switch, steal the strawberry pie and return to the green hatch. **Cluck** (F) attracts guards in your room. Spill milk to trip the baker.
- **Ranch** — Leave a chicken on each switch and tap all three pens to open the exit. **Bell** (F) calls nearby cows and attracts both dogs. Charging cows can knock dogs down. A heart means a cow is following you. A blue number marks another chicken's herd. Ring nearby to take over, then lead all three cows through the green gate.

Everyone gets the same generated puzzle and lighting for a given job and level. After a win, **Next level** takes you to the level immediately after the one you just played, even on a replay. Choose **Levels** to return to that page of the roadmap, **Rematch** to try again or **Watch replay** to see the winning run. A loss lets you undo the last chicken or retry the same level.

Use the back arrow to pause a run and browse the map. **Resume** keeps your chickens and remaining time until you reload. Starting any numbered level replaces the unfinished run for that job. Your farm save and offline exports keep your best stars. **Ranks** tracks the highest level cleared in each job, even when you replay earlier levels.

## Town Guard

Open **Town → Guard** to choose up to four defenders in turn order. Villager, Farmer, Cow, Chicken, Ginger Cat, Baker, Sheep, and Archer are free. To swap defenders, deselect a squad member and pick a replacement.

Spend coins to recruit Beekeeper (1,200), Astronomer (1,800), Engineer (2,400), Wind Knight (3,000), Alchemist (3,600), or Cloud Dragon (4,500). Recruits stay unlocked across invasions.

Choose **Practice** beside **Save squad** to summon a UFO immediately. Try a different lineup without changing your saved squad. Practice awards no coins or Harvest Pass XP and leaves every building intact. The regular invasion timer resumes where it paused.

The first random UFO arrives after 20–40 seconds in Town. Later visits come 2–5 minutes apart. Once the UFO settles into a hover, you have 30 seconds to tap it. Timers pause while you inspect aliens or choose heroes, in menus, outside Town, in hidden tabs, and while the map or incoming UFO is offscreen.

Villagers raise the alarm and run indoors during both practice and real invasions. They come back out when you dismiss the result. Reduced motion skips the run. The UFO's warning shots are visual only.

Each UFO brings three different aliens and one crowned leader, chosen from Captain, Regent, and Titan. The crew lands once per real or practice invasion. Tap an alien on the battlefield to see its name, HP, attack, role, and skill. The crew stays the same if you reload, and the next invasion always changes at least one member.

Tap **Next: Your squad** to pick your defenders. Use **Battlefield** to check the aliens again without losing your picks. Select **Defend town** or **Start practice** when you're ready to fight.

Watch for Leech draining HP, Frost Owl delaying a skill, and Prism hitting two defenders at once. Spore marks a defender for extra damage, Driller hits the healthiest defender twice, and Wisp grows stronger each round.

After the two-second battle illustration, each defender enters in squad order before the first turn. Tap to skip either sequence separately. Resumed battles and reduced motion skip the squad entrance.

Battle music follows the game’s sound toggle. Select a foe, check the glowing brackets, and choose a basic move or a skill. Skills need time to recharge. Try the Villager's **Firefly Mark** followed by the Chicken's **Double Peck** to trigger the bonus twice. Battles resume when you return to Town.

The winning side celebrates for 2.5 seconds before the results appear. Only survivors join in. The aliens also celebrate if you retreat or miss the UFO. Tap anywhere to skip, or turn on reduced motion to skip automatically.

Outside practice, missing the UFO, retreating, or losing destroys one or two eligible buildings. Wheat plots, the town hall, and the station are safe. Choose **Find ruins** or tap the rubble to rebuild for half the original coin price with no materials. Interrupted production resumes after repairs.

## Run locally

Use Node.js 24.12 or newer and Java 25 or newer, or configure project-specific runtimes below. Run these commands from the project root. The first command installs the server, Firebase CLI and browser SDK from their lockfiles.

```sh
npm ci
npm run dev
```

For later sessions, just run `npm run dev`. Stop the game before reinstalling dependencies with `npm ci` or running `npm test`. A clean install replaces `node_modules` and can interrupt a running emulator's save export.

If the game port is in use, `npm run dev` stops before rebuilding. To reload server changes or `.env.payments`, press **Enter** in the original Wonder Farm terminal, wait for **Export complete**, then run `npm.cmd run dev` in PowerShell. Refresh the page and use the same emulator account if prompted.

<details>
<summary>Use separate Node and Java installations for Wonder Farm</summary>

If your terminal uses Node 24.11.1 or later, you can keep its defaults. Put the absolute path to a Node 24.12+ executable and a Java 25+ installation in the ignored file `.env.runtime` at the project root. For example, on Windows use paths like these.

```dotenv
WONDER_FARM_NODE=C:/tools/node/node.exe
WONDER_FARM_JAVA_HOME=C:/tools/jdk-25
```

The root install uses the terminal's npm. It runs the browser SDK install in `client/` with the selected Node. Both `npm run dev` and `npm test` use the selected runtimes. You can omit either setting if that runtime is already on your PATH.

</details>

Open [Wonder Farm](http://127.0.0.1:8000). **Create account** registers a test email and password. **Continue with Google** opens the Firebase emulator's mock account picker. Use test credentials only. Reset links appear in the emulator terminal.

- The game uses the local `demo-wonder-farm` project. The server, Auth and Firestore listen on loopback ports 8000, 9099 and 8080. Keep the emulators private.
- Press Enter in the terminal and wait for **Export complete** before closing it. The next `npm run dev` imports accounts and progress from the ignored `.emulator-data/` directory. A forced shutdown can lose changes since the last export.
- Use separate browser profiles to test two players or sign into the same account to switch devices. A connected Android device can use `adb reverse tcp:8000 tcp:8000` and `adb reverse tcp:9099 tcp:9099`, then open the same loopback URL.
- `npm test` builds the sign-in bundle and runs the gameplay and API tests in a separate, disposable `demo-wonder-farm-test` project.

For optional gem and membership purchases in the emulators, follow [Test payments locally](docs/payments.md). The automated payment tests run without provider accounts or network calls to Stripe or PayPal.

## Connect a live Firebase project

1. Register a Firebase Web app, enable **Email/Password** and **Google** in [Firebase Authentication](https://firebase.google.com/docs/auth/web/start), and add the game's hostname to Authorized domains. Create the default Cloud Firestore database in Native mode.
2. In a dedicated game project, run `npx firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID` with an authorized CLI account. These rules deny all direct client access. Review existing rules before deploying to a shared project.
3. Provide the Node service with [Application Default Credentials](https://firebase.google.com/docs/admin/setup) and permission to access Firestore. Prefer an attached service account. Keep credentials outside the checkout and web root. Unset both emulator host variables.
4. Set `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, and `FIREBASE_APP_ID` on the server from the Web app's `projectId`, `apiKey`, `authDomain`, and `appId`. These public web settings are the only Firebase configuration returned to the browser.
5. Run `npm ci`, `npm run build`, then `npm start`. Serve the Node application over HTTPS on a single origin, preserving the original Host header. `HOST` and `PORT` default to `127.0.0.1` and `8000`. For a production-only install, build first and include `dist/account.js` with the server, game scripts, styles, and assets.

The server verifies Firebase ID tokens and derives the owner from the verified UID. A private, versioned `farms` document stores the compressed game save. A separate `players` document keyed by friend code holds the validated ranking profile and contacts. `lots` and the player's `receipts` subcollection hold the market. Only the server can read these documents. Each Firebase project has independent accounts, saves, and rankings.

### Online wallet and score validation

On the first load or save after this update, the API creates `farms/{uid}/private/authority` from the existing Firestore save and ranking profile. This preserves historical progress, including any unverifiable old records. New accounts start with 160 coins, zero gems and empty boards. No manual import or reset is needed.

The browser sends player actions with each versioned save. The server replays them using its own copy of the game rules, inventory, timers and random draws. It checks purchases, production, rewards, trades and both heists. Only verified harvests update weight and album scores. A heist clear must replay to a win on an unlocked level. Firestore commits the private state, wallet, farm and public scores together. A rejected save leaves all of them unchanged.

Daily rewards use the account's UTC offset at first setup for a consistent reset time across devices. A new daily claim must reach the server during its reward day. If the server already approved it, retrying after midnight still returns the original receipt. Returning after several seasons pays out the rewards earned in the last played season once.

Keep the server and web game on matching rules. Use `npm.cmd run deploy` for this update and whenever shared game rules change. Refresh any open game tabs after publishing. Older tabs cannot verify new earnings. These checks authenticate game results, but cannot distinguish a person from automation that plays by the same rules.

## Publish updates to Wonder Farm

Run one command from the project root in PowerShell. It publishes immediately after the checks pass.

| Command | What it updates |
| --- | --- |
| `npm.cmd run deploy` | Cloud Run first, then Firebase Hosting. Use this for changes to both, including shared code such as `src/social/visit.js`. |
| `npm.cmd run deploy:web` | The browser game at [wonder-farm.web.app](https://wonder-farm.web.app), including the rebuilt sign-in bundle, HTML, styles, game scripts and battle art. |
| `npm.cmd run deploy:server` | The existing `wonder-farm-api` service in `asia-southeast1`, including `server.cjs`, `server/`, `bazaar.cjs` and server dependencies. |

Append `-- --dry-run` to any command to build and check the local package without contacting Google Cloud or Firebase. For example, run `npm.cmd run deploy -- --dry-run`. Run `npm.cmd test` separately for the full emulator suite.

Use the Firebase CLI account with Hosting access for website updates and the Google Cloud CLI account with deployment access for server updates. On Windows the scripts also look for the Google Cloud SDK in its default per-user installation folder. The hosting guide's one-time setup stays separate. Server updates require Cloud Run, Cloud Build, Artifact Registry and IAM, the `wonder-farm-build` and `wonder-farm-api` service accounts from Step 3, and the configured service from Step 4.

The commands leave Firestore rules, indexes and player data alone. Cloud Run keeps its existing Firebase settings and gets `GAME_ORIGIN=https://wonder-farm.web.app` for requests forwarded by Hosting. A full release stops before the website upload if the API check fails. Each upload goes live independently, so a later failure does not undo an earlier upload. After a successful update, wait for **Cloud saved** before refreshing an open game.

## Rankings and friends

- **Ranks → Heaviest** uses each player's heaviest individual crop in kilograms. Selling and storing both count. **My top 10** keeps your previous harvest records.
- **Album** counts unique fruit and quality combinations on the four islands, up to 144. Zero scores stay off the board. Ties share the same place. The server shows the first 50 players and your own place even outside that list.
- **Bakery** and **Ranch** rank the highest level cleared in each heist. A rematch or failed attempt leaves the record intact. Players appear on a job's board after their first win.
- **Pals → Share scorecard** copies a snapshot of your name, portrait, card ID, timestamp and scores. Each friend can paste it into **Add friend**. Import a newer card to refresh a snapshot. Cards work offline.
- **Ranks → Global** opens the shared leaderboard automatically. Select a player to send a request or use **Pals → Add friend** to search by exact nickname (case-insensitive) or eight-character friend code. Confirm the code if several players share a nickname. Accept or decline requests in **Pals**. Live scores take precedence over a matching card.
- Signed-in players can see nicknames, portraits, frames, codes, best crops, per-island counts and heist records. The game keeps account emails, Firebase UIDs, wallets and inventories private. Only accepted contacts receive a matching card ID.
- **Pals → My farm & trophy case** lets you display up to three prize crops. Older saves start with their top ten records. Visits are private by default. Enable visits to share a read-only snapshot of plots, crops, event companion, theme and trophies with accepted friends and anyone receiving your scorecard. Turning visits off takes effect on the server after syncing. Cards already shared keep their snapshots.

## Saves

Every new Firebase account starts with a fresh farm. The game leaves the previous SQLite database and legacy browser saves untouched. Map zoom and position remain specific to each device.

- **Account** on the title screen or **Manage save** on the farm shows sync status, **Sync now**, **Download offline copy**, and **Sign out**. Wait for **Cloud saved** before moving to another device.
- The browser keeps pending actions under the account's own key. Online play pauses on connection loss and retries on reconnect. A lost reply cannot pay a reward twice. Wallet and ranking changes require server confirmation. Sign-out waits for synchronization. On a conflict or rejected save, reload the verified farm or download an offline copy of unsynced progress. Play on one device at a time.
- Keep the game server running during export. The HTML file includes the farm, scripts, styles, and battle illustrations. It runs offline with a separate browser save and excludes account details, cards, and pending market requests. Changes to an offline copy stay in that copy.

## Project layout

- [index.html](index.html) contains the page markup and lists the stylesheets and scripts in load order.
- [styles/](styles/) contains shared and screen-specific CSS.
- [src/main.js](src/main.js) starts the game and runs the update and rendering loops.
- [src/fifth/](src/fifth/) contains The Fifth Island controls, pixel art and shared gameplay rules. [server/islands.cjs](server/islands.cjs) manages invitations and membership. [server/island-game.cjs](server/island-game.cjs) handles game actions.
- [src/market/](src/market/) handles cosmetics, offline purchases, local test checkout, member tools and season rewards.
- [src/core/](src/core/) handles shared state, saves, exports, audio, motion settings, and common UI controls.
- [src/art/](src/art/) draws the pixel artwork. [src/render/](src/render/) combines scenes and creates postcards.
- [client/](client/) signs players in and loads their farm before starting the game. [src/social/](src/social/) handles profiles, scorecards, rankings and contacts.
- [server.cjs](server.cjs) serves the game and its authenticated API. [server/](server/) manages Firebase and Firestore operations. [bazaar.cjs](bazaar.cjs) handles market transactions.
- [src/](src/) groups gameplay by feature in `farm/`, `islands/`, `ranch/`, `port/`, `town/`, and `market/`. The title screen and rewards live in `welcome/`, and English translations live in `i18n/`.

The game uses deferred classic scripts that share state and functions with the HTML event handlers. When adding a script or stylesheet, link it from `index.html` under `src/` or `styles/` so [the exporter](src/core/export.js) includes it automatically. Load startup code last.
