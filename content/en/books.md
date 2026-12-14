<!-- Library case. Header: i18n/en.json → works.books. -->
![Library: a catalogue of books](img/library.webp "kirmesch.ru/library")

## Problem {#problem}

I love keeping records and order, and my home library was growing fast. I wanted a system that would keep track of my books and hold the memory of them.

## Solution {#solution}

At first I added books to a Google Sheet by hand. Then I bought a <span class="tip" data-peek="img/t/books/scanner.webp" data-note="A 2D barcode scanner: reads the ISBN from the cover">2D scanner</span> and wrote a parser with Claude: I scan the ISBN, and it collects the book's data from several sites (Chitai-Gorod, FantLab, LiveLib, Google Books, Open Library) and adds a row to the Google Sheet. Labirint, Ozon, book24 and Wildberries didn't work out: their bot protection blocks the Google servers the script runs on. I make the cover in the [Cover Generator](/cover/ "Cover Generator · an Apple Books style cover") and upload it to the site.

![A book card in the library](img/library-2.webp "Book")

## In numbers {#numbers}

<div class="facts bf">
<div><b>68</b><span>titles as of December 2026</span></div>
<div><b>20 and 14</b><span>read and listened to</span></div>
<div><b>34</b><span>waiting on the shelf</span></div>
</div>

Some books I only have as e-books or audiobooks, mostly listened to in Yandex Books (Bookmate), but in the future I want to have all of them in print too.
