<!-- Impositions case. The header is built by js/views/case.js from i18n/en.json → works.impositions. -->
![Impositions: print impositions](img/impositions/cover.webp "impositions.bubbleapps.io")

## Problem {#problem}

The print shops Hardcore studio and Marki print for Yandex, the Tretyakov Gallery and GES-2. Impositions used to be approved in chats: a manager sent a Dropbox link, the client wrote corrections in the chat, the manager collected them, updated the files and sent the link again. Messages got lost, forwarding took time, and in a dispute there was nothing to check against.

![Before: Telegram, Dropbox, Telegram again and Ninox](img/impositions/before.webp "Before")
*Before: a link in Telegram, files in Dropbox, corrections back in Telegram, data in Ninox, and round again*

## Solution {#solution}

We built a small service on Bubble: the client gets a link to their project, looks at the layout and approves it or leaves corrections right in the interface. Corrections go straight to the layout artists, and an approved imposition is sent to print automatically. Files are pulled from Dropbox, managers have their own login and can see which impositions are approved. Status notifications come through a Telegram bot.

![A Dropbox folder becomes a project page with impositions](img/impositions/flow.webp "Project in the service")
*A Dropbox folder becomes a project page: impositions, what to check, and “approve” and “reject” buttons*

### Design decisions

We moved the long text from the confirmation dialog to the main screen: the client immediately sees what to look at, and the dialog became short.

![Confirmation dialog before and after](img/impositions/confirm.webp "Confirmation")

On narrow screens, lists longer than four rows turn into columns.

![A long list of impositions turns into two columns](img/impositions/columns.webp "Imposition list")

The PDF preview window rendered with errors in different browsers, so each got its own approach: the PDF Viewer plugin in Chrome, a file download in Safari, and in Yandex Browser everything worked out of the box.

## Result {#result}

Approval now takes 20 minutes less per project. Katya, a manager, writes:

<figure class="tg bf"><span class="tg-ava" aria-hidden="true">K</span><div class="tg-msg"><b>Katya, manager</b><p>I really like how imposition approval works now 🙂 You sit there sipping coffee and the work does itself</p></div></figure>

There's nobody left to argue with about approvals: everything is recorded in the service. It's still in use, though the managers have mostly been replaced by agents.

<div class="facts bf">
<div><b>−20 min</b><span>on approving each project</span></div>
<div><b>Dozens</b><span>of projects a month go through the service</span></div>
<div><b>3 months</b><span>of work: August–October 2024</span></div>
</div>
