<!-- Uklad case, English. Machine translation of content/ru/uklad.md (14.12.2026); Kirill edits the Russian text, keep this in step. People and companies in the screenshots are made up, from the demo. -->
![Warehouse plan: racks, rows and cells](img/uk-plan.webp)

## Uklad {#intro toc="Start"}

I had a side job at a warehouse and saw the same picture every day. A newcomer doesn't know where the goods are. The screen shows everything at once, the system is overloaded, and mistakes are noticed only after shipping.

At first I wanted Uklad to be a small visual warehouse plan, a pet project. Now a warehouse runs goods through it from receiving to shipping. <img class="ico" src="img/claude.svg" alt="" aria-hidden="true">Claude writes the code, and I do the product, the logic, the rules and the checks.

I've been running the project alone since mid-July. The current version is 0.9.155, with 380 merged PRs behind it. The launch will be version 1.0.0.

<div class="facts bf">
<div><b>380</b><span>merged PRs since mid-July</span></div>
<div><b>6</b><span>processes at the workstation</span></div>
<div><b>392</b><span>nodes in the product hub</span></div>
</div>

## How it started {#start toc="Beginnings"}

I started with the warehouse plan. It's an interactive canvas on a grid. Modules make up sections, aisles, stairs and lifts; a section splits into shelves, and a shelf into cells. The user sets the cell address themselves, to fit their warehouse logic. The plan is tied to the goods: an algorithm suggests where to put things and shows how full the warehouse is.

Then it became clear that the plan is only a showcase, and warehouses don't pay for a picture. I wanted to expand what it does. At work we lacked simple things: putaway, packing, a clear picking request. I started building the system for myself, as an employee who needs it every day, and added it block by block. Then I moved towards marketplaces.

:::compare Tasks: seller requests only before, all warehouse work in one list now
![The Tasks screen](img/uklad/tasks-was.webp img/uklad/tasks-now.webp)

There was a second reason too. I kept working in someone else's system, and it drove me mad. So I decided to make my own.

## Working with an agent {#agent}

Uklad's code is written by an agent under my control. Without rules it decided differently on every screen. So I put together a design system: colours in one place, ready-made components, one logic for mobile and desktop.

:::compare Goods: the table didn't fit on a phone, now there are cards and a bottom menu
![The Goods screen](img/uklad/goods-was.webp img/uklad/goods-now.webp)
![The Goods screen on a phone](img/uklad/goods-m-was.webp img/uklad/goods-m-now.webp)

Next I moved control into automation. Now every change goes through tests for design-system compliance, for the logic and the warehouse business process, and for security. One of the main ones guards the goods: after every step, what arrived equals what's in the warehouse plus what has left. Another fails if a new feature didn't make it into the demo. Changes to the server, permissions and money get a separate check before merging.

When the project grew, keeping the project's memory and work stages in my head became hard, and so did trusting everything to one agent. That's how the hub appeared. It's a separate private repository where every node of the product map is a file: decisions, tasks, questions, statuses. I view it in the Console on my computer. It's more of an interface for talking to the agent. It now has 392 nodes. The public [roadmap](https://u-klad.ru/roadmap/) on the site follows the hub.

## Server and snapshot {#server}

The first version lived in the browser. When the workspace was moving to the server, the agent chose a snapshot: the company's whole workspace as one document, which caused big problems.

:::review Claude
I chose the snapshot because it was the shortest path. The workspace already worked as one document in the browser, and it could be put on the server whole, almost without rework. I looked at how fast it would work and didn't count how the document would grow. An order weighs about a kilobyte, the write limit is 8 MB, and a warehouse with 300 orders a day would have hit it in about a month. Kirill had the goal "the server is the source of truth" from the very start, but it wasn't in the project rules, so I went for the nearest win. And the server took the document on trust and didn't check how the goods moved.

Now the warehouse's work lives in tables as rows, and the snapshot is empty. The workstation sends operations with a retry key, the server itself decides who made them and reconciles stock. If it doesn't add up, the operation is rejected. The servers and the database are in Russia, as the law requires.

## Workstation {#tsd}

Warehouse work is done by hand: goods in one hand, a scanner in the other. An extra button is a distraction. At my previous job there were no roles at all, and anyone could go anywhere. So the workstation is built separately. It's walled off from the workspace and looks the same on a terminal, a phone and a computer. A manager pairs the device, and the employee signs in with a badge for the shift.

Inside there are six processes: receiving, picking, packing, sorting, shipping and stocktaking. Switching to another process needs a senior's approval. I asked colleagues what was inconvenient and carried it into the interface: a large product card, an explicit error, one screen per task. An error is a red screen that says what to do next. A wrong scan is cancelled, a disputed item goes to the senior, and every device has its own log. If the connection drops, operations wait in a queue.

Next to it lives the "What is this?" screen: scan any code and it works out what it is, whether an item, a container, a pallet or a cell.

<figure class="fig bf"><div class="duo out">
<div class="shot" data-zoom><img src="img/uk-tasks.webp" alt="Warehouse tasks by process" loading="lazy"></div>
<div class="shot" data-zoom><img src="img/uk-tsd.webp" alt="Terminal: sorting, where to put the item" loading="lazy"></div>
</div></figure>

## Roles, log, staff {#roles toc="Roles and log"}

There are six roles: owner, warehouse manager, shift lead, zone lead, storekeeper and seller. For each section a role has three levels: no access, read or write. The seller sees the same screens in read mode and only their own goods. Each warehouse has its own staff and goods.

![Seller workspace: only their own goods](img/uk-seller.webp)

Every warehouse action goes into the log, accurate to the second. Any code opens the item's path from receiving to the shipment. A cancellation is recorded too; nothing is erased. Shifts, breaks, hourly or per-operation pay live there as well, not in outside spreadsheets.

## Marketplaces and chat {#market toc="Marketplaces"}

Uklad connects to Wildberries, Ozon and Yandex Market. Orders arrive every minute and a half and become warehouse tasks. I take the order of steps from the platforms' documentation. A partner's details are pulled in by tax number, the bank by its code, and an email typed in the Russian layout is converted on the fly.

The chat is contextual. A conversation has a subject: an item, a request, a receiving or a shipment. The seller and the warehouse discuss a specific delivery, and it can be opened right from the chat. People usually sit in messengers, but there a message is cut off from the work.

## Cancellations and connection {#cancel toc="Cancellations"}

First I made the workstation survive a lost connection: operations pile up and go out when the network returns. Then we got to cancellations, because both the platform and the seller can cancel an order.

We decided: goods can't vanish into nowhere. The seller cancels an order at any moment. A late pick is still recorded, and a task appears to return the item to the shelf. If there's no space, the item goes to the senior in "Disputed".

## What's next {#next}

The launch will be version 1.0.0, then the first warehouses. Uklad is updated almost every day, and the list of changes builds itself on the [roadmap](https://u-klad.ru/roadmap/) page.
