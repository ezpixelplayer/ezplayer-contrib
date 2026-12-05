# Memory

*Made by Gregório Ribeiro (coristina).*

The memory game on a matrix of the show: the **cards lie face down on the lights** and the **phones take turns** to
turn two over from the visitors' page. A pair stays up in the finder's colour and they play again; two different
pictures turn back. **Alone** (in as few turns as you can), **each for themselves** or **in teams** (2 to 4), with
**pictures of the season or the theme**: Christmas trees and baubles, pumpkins and bats, eggs and bunnies… The winner
goes on the lights with the party of the other games.

## Install

In the player, open the Apps tile and install from the contrib repository, or point it at this folder (the one
holding `ezapp.json`). The player creates an instance and gives it a token. Open the instance's settings page (the
gear on the Apps tile) on the home network so the models can be listed, pick the matrix and Save. Settings are saved
to the instance's private `settings` document and re-read between games.

## How it is built

Plain Node (22+), no dependencies.
- `game.mjs`: the rules, the turns (players or teams) and the drawing, with nothing about the player's API;
- `pictures.mjs`: the pictures, little 8 x 8 drawings for the lights with the emoji the phones show, and the set of
  each season and theme;
- `cards.mjs`: the card base shared by the ShowPlay card games (card backs, seats and turns with a timeout; see
  `_tools/CARDS_BASE.md`), a copy in each card app;
- `player.mjs`: the part that talks to the player, the same in every ShowPlay game app (settings, the matrix, the
  phones' events, the overlay lease while a game is on, released between games, and the app's status);
- `ending.mjs`, `machine.mjs`, `audio.mjs`, `lights.mjs`, `stats.mjs`: the endings (sound, voice, words, machine), the
  drawing helpers and the statistics, as in the other games;
- `main.mjs` starts it; `page/` is the phones' page and `config/` the settings page (built from `_src/` by
  `_tools/build.mjs`).

## Configure

- **Matrix**: any model at least 16 x 16 pixels. The cards are square, as big as fit, a pixel apart; from 8 pixels a
  card shows its drawing, smaller ones show the drawing's colour. With **pairs** at 0 (the default) the game deals as
  many pairs as the matrix shows as drawings, between 6 and 18: 10 pairs on a P5 panel of 64 x 32, 18 from 64 x 64 or
  96 x 48. A frame round the matrix in the colour of whose turn it is; when there is room beside the cards, the scores.
- **The pictures**: this app's theme (Christmas; each theme pack has its own), the season (by today's date: Christmas in
  December, New Year on 31 December and 1 January, Valentine's Day, Carnival, Easter, Children's Day on 1 June, 4th of
  July, Halloween in October, Thanksgiving in November, shapes and colours the rest of the year), or one set.
- **Players**: each for themselves (or alone) or 2, 3 or 4 teams; most players in a game (20); seconds friends have to
  join (45); seconds for a turn (20); turns missed in a row before a player is skipped (2; they come back by playing);
  seconds two different cards stay up (2); seconds of party at the end (10).
- **Frames per second** and **brightness**.

## Play

Type a name and tap **Play alone**, or **Open a game** for friends to **Join the game** from their phones (in teams,
pick a team or 🎲 any: the smallest team). The one who opened it taps **Start now** (or the game starts when the time
to join is up). Late players may still join; they play from the next turn.

On your turn your phone says so (and buzzes): tap a face-down card on the phone's grid, the same grid as on the lights,
then a second one. The cards turn over on the matrix. A pair stays up, flashes in your colour (your team's colour) and
you play again; two different cards stay up a moment, then turn back and the next player plays. In teams the turn goes
team by team, and each team's players take it in turn.

When every pair is found, the player (or team) with the most pairs wins; a draw names everyone who has the most. Alone,
the score is the number of turns it took. Between games the matrix goes back to the show.

## Events

The page sends `new` (`name`, `team`, `solo` true to start alone at once), `join` (`name`, `team`; in the lobby it also
changes your team), `start`, `pick` (`tile` the card's number, left to right and top to bottom, `game`, `n` the move
number the phone saw, so a tap sent twice counts once), `quit`.

The status carries the grid (`faces`: `.` for a card face down, else the number of its picture in base 36; `owners`:
who found each pair; `cols`), the pictures' emoji (`pics`), the seats with their scores, whose turn it is and until
when, the scores, and `notices`: why a phone's last request was refused, keyed by its client id.

## When someone wins or loses

A section of the settings, **🎉 When someone wins or loses**, all off by default. Tick **When someone wins** and/or
**When someone loses**, then the parts you want:

- **🔊 Sound:** built in (a short fanfare for a win, a sad "wah wah wah waaah" for a loss, made by the app, no files
  needed) or your own WAV files (one for a win, one for a loss, on the player computer). Volume, and where it plays:
  the show's speakers through EZPlayer (at once, or mixed with the show's music), the computer's own speaker, or a
  Raspberry Pi on the network running the ShowPlay speaker (`pi-speaker/`: its IP address and key).
- **🗣️ Say the words out loud:** after the sound, the computer's own voice says the words (Windows and macOS have
  voices; on Linux or a Raspberry Pi install `espeak-ng`). **Voice language** picks a voice of that language when the
  computer has one (`en` by default; `pt` for Portuguese, for example Windows' "Helia" voice). No voice: only the sound.
- **🔤 Write the words across the lights:** the words scroll once over the end of the game, on a darker picture.
- **The words** can use `{winner}` (the player's name, or "The computer"), and `{score}`. Write them in any language.
- **🫧 A machine** for a few seconds (bubbles, fog, snow, its lights…), reached in the same five ways as 🌨️ snow on
  request in the fun app (a web address, or DMX through EZPlayer, DDP, Art-Net or E1.31; its README explains each way,
  with wiring and safety): the DMX channels and seconds for a win, and for a loss (empty: the machine stays off; for
  example only a red light), and a rest between two runs. With a web address the machine runs for a win, and for a loss
  only when ticked.

Every part works on its own: only the sound, only the words, only the machine, or everything.

**In this game:** there is no loss: the ending plays for the winner (`{winner}`: a player, players who drew, or a team,
`{score}` their pairs) and for someone who played alone (`{score}`: the turns it took). Nothing happens when everyone
left.

## Changes

- **Version 1:** first version: memory on the lights for 1 to 100 players or 2 to 4 teams, 13 sets of pictures that
  follow the theme or the season, the endings and the statistics like the other games.

## Changes

- **Version 1:** 📽️ a projector or a screen: the new setting "How the matrix is seen" (Auto, LED lights, a projector or a screen). When EZPlayer's Virtual Matrix (EZPlayer 0.7 and later: Settings, Virtual Matrix) shows the matrix as a picture, on a projector or a TV over HDMI, a window for LED panel software or a browser, Auto sees it by itself; the app then draws with more pixels and with smooth letters instead of the square blocks that suit LEDs.
