<!-- Follow Live case. Header: i18n/en.json → works.follow-live. -->
![Follow Live: live coverage inside a Telegram post](img/follow-live/full.mp4)

## Problem {#problem}

When a channel covers an event live, every update goes out as a separate post. Subscribers get dozens of messages in a row, other posts drown in them, and the easiest way out is to mute the whole channel.

## Solution {#solution}

The whole broadcast lives in one post. Where the comments row usually sits, there is a Follow Live button that opens the feed of updates. The bell next to it turns on notifications for this broadcast only. The channel itself stays muted.

![The Follow Live button and the bell under a post](img/follow-live/button.webp)
*The button sits where comments usually are*

There can be any number of updates inside, yet in the channel it is still a single post: the row below shows that the broadcast is on and how many updates are out. New posts line up after it as usual.

![The stream of updates inside the broadcast](img/follow-live/rush.webp)
![The same channel from outside: one post and a hundred updates](img/follow-live/live.webp)

When the broadcast is over, one last notification arrives and the button turns into Read Live: the post stays and can be read in full.

## Video {#video}

The screens are built from what Telegram already has: messages, polls, reactions, round videos, folders. Only the button and the bell are new. It starts calmly, then updates come faster and faster until they can't be read, and one step back returns you to a quiet channel.

The jokes are on the intern: cameras weren't allowed inside, so he draws the keynote by hand.

This is a concept, not affiliated with Telegram or Apple.
