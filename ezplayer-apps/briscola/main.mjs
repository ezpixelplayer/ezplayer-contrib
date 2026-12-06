// This code is copyrighted.  The copyright holder is determined as documented in the Github repository history.
// This code is licensed under the Affero General Public License, version 3.0 or later.  Other licenses may be available from the copyright holders.

// Briscola, as an EZPlayer app: the game is in game.mjs (the table in table.mjs, the rules in cards.mjs, the cards on the
// lights in draw.mjs), the talking to the player in player.mjs.
import { run } from './player.mjs';
import { Game, cleanSettings, minSize } from './game.mjs';

run({ name: 'briscola', Game, cleanSettings, minSize }).catch((e) => {
    console.error(e);
    process.exit(1);
});
