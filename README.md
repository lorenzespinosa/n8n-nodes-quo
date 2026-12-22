# n8n-nodes-quo

Use [Quo](https://www.quo.com) (formerly OpenPhone) in [n8n](https://n8n.io): start a workflow from a missed call or a text, send texts, read calls and manage contacts.

It uses Quo's current `2026-03-30` API. This is an independent community project, not made or supported by Quo.

> **Status: early version.** It was tested in n8n 2.50.18, 2.49.9 and 2.37.10 against a local stand-in that checks every request against Quo's published API specification. It has not been run against a live Quo account yet. If something behaves differently for you, please [open an issue](https://github.com/lorenzespinosa/n8n-nodes-quo/issues).

## Install

In self-hosted n8n, open **Settings → Community nodes → Install a community node** and enter `n8n-nodes-quo`.

**No install button?** If the page only mentions verified community nodes, unverified packages are turned off. This package is not verified by n8n yet, so set this in n8n's environment and restart:

```
N8N_UNVERIFIED_PACKAGES_ENABLED=true
```

You can set it back to `false` after installing. The node stays. n8n Cloud only offers verified packages, so the node is not available there yet.

To try a change before it is released, install from source:

```bash
git clone https://github.com/lorenzespinosa/n8n-nodes-quo.git && cd n8n-nodes-quo
npm ci --ignore-scripts && npm run build && npm pack --ignore-scripts
mkdir -p ~/.n8n/nodes && npm install --prefix ~/.n8n/nodes --legacy-peer-deps "$PWD"/n8n-nodes-quo-*.tgz
```

Then restart n8n.

## Credentials

1. In Quo, create an API key in your workspace's API settings.
2. In n8n, add a **Quo API** credential and paste the key.

Quo must approve your numbers for texting (US carrier registration) before it will send texts through the API.

## Example: text back a missed call

Import [`examples/missed-call-text-back.json`](examples/missed-call-text-back.json), choose your credential in both Quo nodes, and activate it.

| Step | Node | Setting |
| --- | --- | --- |
| 1 | Quo Trigger | Events: `Call Missed` |
| 2 | Remove Duplicates | Skip any `{{ $json.deliveryId }}` seen before |
| 3 | Quo: Send a message | From: `{{ $json.data.context.phoneNumberId }}`<br>To: `{{ $json.data.context.participants.external[0] }}` |

Step 2 matters: Quo sends an event again if it does not get an answer, and without it a caller could be texted twice.

## Quo Trigger

Turning the workflow on creates the webhook in Quo. Turning it off removes it. Your n8n must be reachable from the internet.

- **Events:** calls, texts, contacts and tasks. You can limit call and text events to chosen numbers; contact events always cover the whole workspace.
- **Signature check:** each delivery must carry a valid Quo signature less than five minutes old. Anything else gets a 401 and does not start the workflow.
- **`deliveryId`:** added to every event, so you can skip repeats.
- **`isOptOut`:** added to received texts. It is `true` when the whole message is STOP, STOPALL, UNSUBSCRIBE, CANCEL, END or QUIT. It does not catch wording such as "please stop texting me", so have a person read replies.

## Quo node

| Resource | Operations |
| --- | --- |
| Message | Send, Get, Get Many, Retry |
| Call | Get, Get Many, Get Recordings, Get Transcripts |
| Contact | Create, Get, Get Many, Update, Delete, Add Phone or Email, Add Note |
| Phone Number | Get, Get Many |

Good to know:

- **Several numbers in "To" start one group text** in which everyone sees the others. To text people separately, pass one item per person.
- **Sending to a list:** Quo allows 10 requests per second. Under **Request Options → Batching**, use 5 items per batch and 1000 ms.
- **Retry On Fail can send a text twice.** Quo's API has no way to mark a repeat, so leave it off for Send.
- **New contacts have no phone number.** Quo stores those separately: follow Create with Add Phone or Email.
- **Accepted is not delivered.** Send returns as soon as Quo accepts the text. Use the `Message Delivered`, `Message Failed` and `Message Undelivered` events to learn the result.

## Development

```bash
npm ci --ignore-scripts
npm run lint
npm test
npm run dev   # n8n with this node, on http://localhost:5678
```

`npm run dev` runs n8n in a container, so Docker or Podman must be running.

## License

[MIT](LICENSE)
