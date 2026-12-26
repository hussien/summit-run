// What is said aloud during a race. Every line here has a recording in each language (tools/voices.py makes them).
// The game says a line by its English text. Story lines are in story.js.
export const CALLS = [
  'Welcome to Summit Run!', 'Go!', 'Run!', 'Steer left and right', 'Jump!', 'Gold light: a place to find', 'Slide or jump!', 'Now sprint!', 'Try your special move!', 'Bonus points win a new life', 'Blue light: side mission', 'Kick also hits rivals', 'Jump the stream', 'Tunnel on the right', 'Grab a vine!', 'High path on the right',
  'The sides hurt!', 'Run through the hoop', 'Slide under the fire', 'Run through the tunnel', 'Fountain! Go around', 'Thin ice! Be fast', 'Dive under the logs!', 'Swinging log! Pass behind it', 'Whirlwind! Go around', 'The hoop moves! Follow it', 'Lightning! Move aside', 'The log hit you!', 'Whirlwind!', 'Lightning!', 'Violet flags! Use your special move', 'Go between the violet flags',
  'Fire!', 'Sharp rocks!', 'Sharp stakes!', 'Thorns!', 'Sharp ice!', 'Iron spikes!', 'Fountain!', 'Cold water!', 'Go around the red circle', 'Move out of its way', 'It cracks! Run!', 'You lose a life', 'Fireball! Move aside', 'Snowball! Move aside', 'Nothing to bounce off', 'Not enough energy', 'A rival uses a special move', 'You slowed a rival down',
  'Challenge won!', 'Won! One more life', 'Go to the opening', 'New life!', 'Avalanche! Sprint!', 'Snowball! Jump!', 'The eagle carries you', 'Dash is down', 'Well done!', 'You win a life!', 'Mission won!', 'Mission lost', 'Shield on', 'Shield used', 'You found a hidden place!', 'No lives left', 'You finished last', 'You won!', 'You reached the finish',
];
// A friend who cheers you on. For each moment one of these is picked, never the same one twice in a row. Only the voice says them.
export const CHEERS = {
  fast: ["Let's go fast!", 'That is it, go go go!', 'Fly, my friend!', 'Nobody can catch you now!', 'Yes, my boy!'],
  care: ['Take care, bro!', 'Watch out ahead!', 'Eyes open, boss!', 'Easy now, danger ahead!', 'Take care, my boy!'],
  edge: ["Don't you fall, boss!", 'Mind the hole, bro!', 'Careful, look where you step!', 'Careful not to fall!'],
  cliff: ['Get away from the edge, bro!', 'You are too close to the edge!'],
  clean: ['Good!', 'Fantastic!', 'Very nice, keep going!', 'What a jump, champion!', 'Beautiful!', 'You are a pro!', 'Smooth as butter!', 'Yes, boss!', 'Exactly right!'],
  streak: ['Unbelievable, nobody can stop you!', 'You are on fire, champion!'],
  ahead: ['You passed him, well played!', 'Bye bye, see you at the finish!', 'One less in front of you!'],
  behind: ['He passed you! Catch him!', 'Are you going to let him go?', 'Come on, get your place back!'],
  first: ['You are in front, stay there!', 'First place, boss!'],
  kicker: ['Watch your back!', 'He wants to kick you, move!'],
  food: ['Yummy!', 'Enjoy your meal, boss!'],
  hit: ['Never mind, get up!', 'It happens, keep going!', 'Shake it off, bro!'],
  tired: ['Catch your breath a little', 'Slow down, you need some energy'],
  idle: ['Hey, are you asleep?', 'Come on, move!', 'What are you waiting for, boss?'],
  close: ['You are almost there!', 'Just a little more, champion!', 'Give it all you have!'],
  lost: ['You lost, boss!', 'Hard luck, bro. Try again!', 'Next time you will get them!'],
  won: ['You are the king of the mountain!', 'What a race, champion!', 'Bravo, you did it!'],
};
// The cheers that a player can record in their own voice, in each language.
export const OWN = ['Good!', 'Fantastic!', 'Yes, boss!', "Let's go fast!", 'Take care, bro!', "Don't you fall, boss!", 'You passed him, well played!', 'Never mind, get up!', 'You are almost there!', 'Bravo, you did it!'];
