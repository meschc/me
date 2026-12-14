<!-- Marvel Map case. Header: i18n/en.json → works.marvel. Numbers come from node scripts/validate-data.js in the map repository. -->
![Marvel Map: a graph of characters](img/marvel.webp "marvel.kirmesch.ru")

## Problem {#problem}

I've been a Marvel fan since childhood, but I never had one place where all the characters were connected. With the multiverse arriving in the films it got even harder: every new film brings someone stronger than the previous strongest, new villains and new connections.

## Solution {#solution}

The map grew in layers. First the characters and the connections between them: teams, families, allies, enemies, alternate versions. Then films and series: who appeared where, release order, the in-universe chronology and the MCU phases. Comics came last, the key issues of each line.

Now you can find the shortest path between any two heroes, how one is connected to another and in which stories they cross. You can follow the chronology, view stories in <span class="tip" data-peek="img/t/marvel-2.webp" data-note="Films and series by MCU phase and by in-universe chronology">two different orders</span>: by phase and by chronology and read the comics the way they came out.

<figure class="fig bf"><div class="duo eq">
<div class="shot" data-zoom><img src="img/marvel/phase.webp" alt="Stories by MCU phase" loading="lazy"></div>
<div class="shot" data-zoom><img src="img/marvel/chrono.webp" alt="Stories by in-universe chronology" loading="lazy"></div>
</div><figcaption>Left: by MCU phase. Right: by in-universe chronology</figcaption></figure>

## Phones {#phones}

The graph layout is computed in advance, avatars load only when you zoom in, and posters load as you scroll. On a phone the graph opens in 1 second instead of 5.8. This change was made with Opus 5.5.

<figure class="fig bf"><div class="phone" data-zoom><img src="img/marvel/phone.webp" alt="Marvel Map on a phone" loading="lazy"></div></figure>

## In numbers {#numbers}

<div class="facts bf">
<div><b>370</b><span>characters and 790 connections between them</span></div>
<div><b>149</b><span>films and series, 166 comics</span></div>
<div><b>12</b><span>universes, updated every month</span></div>
</div>

Sources: Wikipedia, the MCU and Marvel fan wikis (Fandom), the official Marvel website.

## Skill {#skill}

The project grew into a Claude skill that builds the same kind of map for any universe: Star Wars, Dune, Warhammer. It lives in the [map repository](https://github.com/meschc/marvel-universe-map/tree/main/skills/universe-map-builder "The universe-map-builder skill"), along with all the code: [GitHub / marvel-universe-map](https://github.com/meschc/marvel-universe-map).
