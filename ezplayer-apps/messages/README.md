# Messages on the lights

Visitors send a message (their own words or one you wrote), an effect of the season, or a drawing of their own, and
each is shown on a matrix of the show in turn. Between requests the matrix goes back to the show.

## Install

In the player, open the Apps tile and install from the contrib repository, or point it at this folder (the one
holding `ezapp.json`). The player creates an instance and gives it a token. Open the instance's settings page (the
gear on the Apps tile) on the home network so the models can be listed, pick the model and Save. Settings are saved
to the instance's private `settings` document and re-read every few seconds.

## How it is built

A port of the feature in ShowPlay to the EZPlayer app runtime. Plain Node (22+), no dependencies.
- `game.mjs`: the rules and the drawing, with nothing about the player's API, so it can move to another way of talking
  to phones by changing only the other files;
- `lights.mjs`: the font, the colours and the effects shared by the ShowPlay apps that draw on a matrix;
- `player.mjs`: the part that talks to the player, the same in every ShowPlay app (settings, the matrix, the phones'
  events, the overlay lease while something is on the lights, released between, and the app's status);
- `main.mjs`: starts the two together; `page/` is the phones' page and `config/` the settings page.

The status carries `notices`: why a phone's last request was refused, keyed by its client id, so only that phone
shows it.

## Configure

- **Where messages show**: the matrix, along the house, or both (see "Along the house").
- **Matrix**: any model at least 8 x 5 pixels (None when messages only go along the house).
- **Effects of**: Christmas, Halloween or other celebrations (17 effects in all, the ones of ShowPlay).
- **Messages**, **Pictures**, **Effects**, **Drawings**: which tabs the phones see.
- **Pictures of every theme** (off: only the pictures of the theme above).
- **Visitors may write their own message**: on, with a word filter; off, they only pick from **Messages to pick
  from** (one a line, up to 40 letters).
- **Seconds** for a message (at least one full scroll), an effect and a drawing (15 each), and a picture (10).
- **Each phone waits** (20 s) and **most requests waiting** (10).
- **Frames per second** and **brightness**.

## Use

The phone picks a tab: **Message** (type or tap a ready message, pick a colour), **Picture** (one of 73 animated
GIFs: 29 for Halloween, 27 for Christmas, 17 for other celebrations), **Effect** (tap one) or **Draw** (paint
on a small grid with 9 colours, at most 32 x 32, stretched to the matrix). **Show it on the lights!** puts it in line;
the page says when it is next and when it is on.

## Along the house

Messages can also scroll **along the house**: along the icicle models under the eaves, following the roofline, up and
down a gable and on along the garage, like the houses that write "MERRY CHRISTMAS" on their icicles. **Where messages
show**: on the matrix (as before), along the house, or both at once. Along the house only messages are shown (pictures,
effects and drawings need the matrix); the phones' page is the same and its status line says "🏠 Showing along the house".

- **The house: icicle models**, in order left to right (tap them in the list), and optional **outline models** one
  pixel high, which light in the colour of each letter passing under them. **Order**: as listed, or by where they are.
  **Swap left and right** if the text runs the wrong way.
- Nothing to count or measure: the app reads where every pixel is (`targets?detail=nodes`), splits each icicle model
  into its drops, puts them in order along the house (a gap, like a door or the space before the garage, stays dark
  while the letters cross it) and counts each drop's rows from its own top, so the text follows the roofline.
- **Letter height**: the most common drop length (shorter drops show only the top rows of the letters), the shortest
  drop (letters always whole), or 3 to 12 rows. 7 rows or more use the big 5 x 8 letters (about 5 drops a letter),
  5 or 6 rows small 3 x 5 letters, 3 or 4 rows "dots".
- **Letter colours**: two colours, one letter each (red and green by default), one colour (the one the visitor
  picked) or rainbow.
- **Background on the icicles**: falling snow (flakes running down each drop), twinkle, rainbow, a steady colour or
  none, at a lower **brightness while a message goes by** (35 %) and full between messages.
- **Between messages**: the house goes back to the show (no lease), the background goes on, or the background with a
  rainbow sweeping along the house every 12 seconds.
- **Speed** (8 drops a second) and **times each message goes along the house** (once): a message goes from the right
  end to the left end and then the next one comes; with "both at once" it lasts as long as the longer of the two.
- **🏠 Show a test on the house** (settings page, with the settings on the page, saved or not): for 60 seconds each
  icicle model lights in its own colour with its number (to check the order and that none is missing), then a sample
  text goes by; **⏹ Stop** ends it.

The app holds one overlay lease per house model (exclusive, with the app token) only while the house shows something,
next to the matrix lease. A message counts once in the statistics wherever it shows.

## Events

The page sends `text` (`text`, `color`), `gif` (`f`: a file name from `page/gifs/pack.json`), `fx` (`fx`), `draw` (`w`, `h`, `px`: one digit 0 to 8 a pixel).

## Pictures

The GIFs are the ones of the ShowPlay page, in `page/gifs/` with their list `pack.json` (name, theme, file), so the
phones load the thumbnails from the app's own page. The app reads the same files with `gif.mjs`, a small GIF reader
(animation, transparency, frame disposal; checked against Pillow on all 73 files), and shows the picture as big as fits
on the matrix, keeping its shape, in the middle, looping. A GIF added to the folder and to `pack.json` appears too.

## Left out of the original

Picking up to 3 pictures in a row (ShowPlay's page could queue three at once); here it is one at a time.

## Changes

- **Version 8:** 🏠 **Along the house**: messages can also scroll along the house's icicle models, following the roofline (gables included), with falling snow on the icicles and outline models lighting in the letters' colours; letter height found from the drops (most common, shortest, or fixed), two colours one letter each, rainbow sweeps between messages, and a **🏠 Show a test on the house** button on the settings page. "Where messages show": the matrix, along the house or both.

- **Version 7:** 📊 statistics: each use by a visitor is reported to the host panel, which keeps them night by night (the most used apps of the night).

- **Version 6:** bug fixes: no request to EZPlayer can freeze the game any more (each has a time limit, and the lease is opened again when frames are refused), and an error in one frame starts the game again instead of stopping the app; the word filter no longer blocks normal sentences ("as", "às", "kkkkk", "Nigeria"…) and catches "f*ck", "sh|t", "fu ck". The overlay leases stay exclusive (PR #21).

- **Version 5:** the overlay leases are **exclusive** again, with the app token, as PR #21 made them (a later upload had undone it: "Could not light …: overlay: mode must be 'exclusive' or 'layer'"). A model another app is using is refused with that app's name.

- **Version 4:** ready for the theme packs (New Year, wedding, baptism, Easter, Halloween, Thanksgiving): a `theme.mjs` next to the app (empty here, so this Christmas app looks and plays exactly as before) and the small pictures of `sprites.mjs`. The packs are made from this app by `_themes/make_pack.py`.

- **Version 2:** the **Picture** tab: the 73 animated GIFs of the ShowPlay page, filtered by the theme.

- **Version 3:** the word filter is much longer (Portuguese and English), sees through letters spaced out (`m e r d a`) and repeated letters (`fuuuck`), no longer joins separate words (so "por nossa senhora" passes), and a new setting **Extra blocked words** adds your own words (commas or one a line).
