# POSTWING · Sign in with Google and get a wallet

A plan for after the hackathon. Nothing here is built.

## The idea in one line

A new player presses "Continue with Google" and gets a game account and a KUB wallet at the same moment, so owning a family stamp takes one tap.

## Why we want this

Today a player starts with an anonymous account tied to one browser.

- **Keeping an account is fragile.** The only way to move to another device is a sign-in code the player has to save. If they clear their browser first, the account is gone.
- **Owning a stamp is hard.** A player needs their own wallet, with real KUB in it, before they can create or receive an NFT stamp. Most new players have neither.

Signing in with Google fixes the first problem. A wallet created during sign-in fixes most of the second.

## How it would work

The hackathon's own kit, [Privy on KUB](https://builder-hub-three.vercel.app/kits/privy-kub.md), describes the route. Privy is a sign-in service. It handles the Google login and creates a wallet on KUB Mainnet for the player in the background. The Builder Hub wallet each participant received works this way.

1. The profile gets a "Continue with Google" button. Play stays free without it.
2. After the Google login, Privy creates the player's wallet and tells our page its address.
3. Our server ties that login to the player's game account, and saves the wallet address as the player's linked wallet. The profile wallet section already exists for this.
4. The player's existing couriers, hybrids and offers stay on the same account.
5. On the NFT page the player can use this wallet to create or send a stamp, with our own confirmation screen before anything is signed.

## What the kit tells us to plan for

- **The kit's code is for React.** POSTWING is plain JavaScript with no framework. We would load Privy as a small separate piece only when a player taps the sign-in button, so players who never sign in pay no cost. This is the largest unknown and should be tried first.
- **A new wallet starts empty.** The player still needs a little KUB for the fee. The kit suggests showing the address with a copy button and QR code, and a "fund from my browser wallet" transfer. Paying fees on the player's behalf is a separate decision, since it costs us KUB and can be abused.
- **KUB Wallet users cannot sign in through Privy.** The kit tested this on 9 December 2026: the KUB Wallet app's signatures are rejected. So Google sign-in is for players without a wallet, and the existing KUB Wallet connection stays for players who have one. Both must work side by side, with separate storage so they do not interfere.
- **Transactions must be the older "legacy" kind**, with the gas price read from the network each time. The wallet page already does this.
- **Our page becomes the only safeguard.** With Privy's own prompts turned off, nothing sits between a tap and a signed transaction except our screen. Every action that costs money must show what will be signed first.
- **Allowed sites must be listed.** The Privy dashboard needs the exact addresses of the live site and of local development, or the login silently does nothing.

## What it would take

| Part | Work |
|---|---|
| Privy account | Create the project in the Privy dashboard, turn on Google, list the live and local addresses. Only the public app ID goes in the site; the secret never does. |
| Sign-in button | A button on the profile, and Privy loaded on demand. |
| Server | A command that checks the Privy login and attaches it to the current game account. Signing in on a new device then opens the same account. |
| Existing players | Attaching Google to an anonymous account must keep every courier. Decide what happens when a Google login already has an account and the browser has a different one. |
| Wallet page | Offer the new wallet beside KUB Wallet and browser wallets, with the fee and action shown before signing. |
| Funding | Address, copy button, QR code and the browser-wallet transfer. |
| Tests | Sign-in, attach, switch device, refuse a forged login, and the two wallet types on one page. Real phones for the Google redirect. |

## Decisions to make first

1. **Does Google sign-in replace the sign-in code, or sit beside it?** Recommended: beside it at first, so nobody is forced to change.
2. **Who pays the first fee?** The player (recommended to start), or the game for a first stamp only, with a strict limit.
3. **Is the Privy wallet the player's only wallet, or can they also link another?** Recommended: one linked wallet at a time, chosen by the player.
4. **What do we store?** Recommended: Privy's opaque user ID and the wallet address only. No name, email or photo.

## Risks

- **Lock-out.** A mistake in attaching accounts could separate a player from their couriers. Build the attach step so it can be undone, and test it before anything else ships.
- **A second sign-in path to secure.** The server must verify every Privy login with Privy, never trust what the browser says.
- **Dependence on an outside service.** If Privy is unavailable, Google sign-in stops. Anonymous play and the sign-in code must keep working without it.

## Suggested order

1. Prove Privy loads in the plain-JavaScript game and returns a wallet address, on Testnet.
2. Attach a login to a game account on the server, with tests.
3. Add the profile button and the funding screen.
4. Use the wallet on the NFT page for one action: create a stamp.
5. Test on real phones, then switch to Mainnet.

## Not verified

This plan is written from the hackathon kit and from reading the game's code. No Privy account exists for the project, and none of the steps has been tried.
