# ♥️ Hearts

*Made by Gregório Ribeiro (coristina).*

Hearts (Copas) on a matrix of the show, played from phones: four players each for themselves. Pass three cards, follow
suit, and keep away from the hearts and the queen of spades, or take them all and shoot the moon. Each hand is on its
own phone; the trick and whose turn it is are on the lights. The computer takes the empty seats.

## Install

In the player, open the Apps tile and install from the contrib repository, or point it at this folder (the one
holding `ezapp.json`). Open the instance's settings page on the home network, pick the matrix and Save.

## Playing

1. A visitor types a name and taps **🃏 Open a table**; up to three more tap **🪑 Take a seat**.
2. Someone at the table taps **▶️ Start now**, or the time to wait runs out: the computer takes the empty seats.
3. **Passing:** pick 3 cards on your phone and tap **Pass these 3 cards** (to the left, then right, then across, then a
   hand without passing).
4. On your turn the cards you may play light up: tap one. Each card goes on the lights at its player's place.
5. After 13 tricks each player's points of the hand show on the lights, and the next hand starts by itself.

## The rules

- **Deck:** 52 cards, 13 each.
- **The first trick:** the **2 of clubs** leads; nobody may play a heart or the queen of spades on it (unless they have
  nothing else).
- **Follow suit** if you can; if not, any card.
- **Hearts** may not be led until one has been played (unless you have only hearts).
- **The highest card of the suit led** takes the trick (no trumps); its winner leads the next.
- **Points:** each heart 1, the **queen of spades 13** (26 in all).
- **Shooting the moon:** whoever takes all 26 points gets 0, and everyone else 26 (can be switched off).
- **The end:** when someone reaches the **limit** (50 by default), the **lowest** score wins.

## On the lights

The trick in a cross of card places (the order of play is to the left); whose turn it is pulses in their colour; a red
heart in the top left once hearts are broken; on wide matrices each player's score beside the table. The cards are the
same as the sueca's: legible from 10 x 14 pixels, a mini card of 5 x 7 on small matrices, four-colour suits by default.

## Time and the computer

**Seconds to play a card** (40, also for passing): then the computer plays (or passes) for you; twice in a row and it
takes your seat (take it back from your phone). The computer passes the queen of spades, high spades when it is short
of spades and high hearts; it ducks under the winning card with its highest card that still loses, drops the queen of
spades on the king or ace, and gets rid of hearts and high cards when it cannot follow suit.

## Fair play and privacy

The deal uses `crypto.randomInt`; each hand is sealed in the public status with a key only its own phone has.

## When someone wins

Like the other games: a sound, the words said out loud and/or written across the lights, a machine. `{winner}` is the
winner's name, `{score}` the scores, e.g. 12-55-31-40; when a computer wins, that counts as a loss.

## Configure

- **Matrix**: any model at least 16 x 16.
- **The limit** (50), **passing** (on), **shooting the moon** (on).
- **Seconds to play a card**, **seconds a new table waits**, **seconds of party**; **🎨 the table**; **🎉 When someone wins
  or loses**.

## How it is built

The same engine as the sueca and the bisca (`cards.mjs`, `table.mjs`, `draw.mjs`); `game.mjs` has the hearts' settings.
Plain Node (22+), no dependencies.

## Changes

- **Version 1:** the first version. With 📽️ a projector or a screen: the new setting "How the matrix is seen" (Auto, LED lights, a projector or a screen). When EZPlayer's Virtual Matrix (EZPlayer 0.7 and later: Settings, Virtual Matrix) shows the matrix as a picture, on a projector or a TV over HDMI, a window for LED panel software or a browser, Auto sees it by itself; the app then draws with more pixels and with smooth letters instead of the square blocks that suit LEDs.
