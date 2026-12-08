# n8n-nodes-fonciq

This is an [n8n](https://n8n.io) community node for [Fonciq](https://fonciq.ca). Fonciq connects your automations to the Québec land registry (Registre foncier du Québec) and Québec public land data. It is an independent service, not affiliated with the Government of Québec or the Registre foncier.

Fonciq provides its own API (`https://api.fonciq.ca`). This node calls the Fonciq API; the Registre foncier does not offer an API of its own.

## Installation

Follow the [community nodes installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install the package `n8n-nodes-fonciq`.

## Credentials

1. Create an API key at <https://fonciq.ca/developpeurs>. Keys starting with `fq_test_` are free to try and never place live orders; keys starting with `fq_live_` place real orders.
2. In n8n, create a **Fonciq API** credential and paste the key. The credential test calls the Fonciq API to confirm the key works.

## Nodes

| Node | Type | What it does |
| --- | --- | --- |
| **Fonciq** | Action | Look up a lot, read a stored property index, list or add watches, get a job or document entries, and order a property index, a deed or a cadastral plan |
| **Fonciq New Inscription Trigger** | Polling trigger | Fires when a new inscription appears on a lot's stored profile |
| **Fonciq Document Completed Trigger** | Polling trigger | Fires when a Fonciq job succeeds |

### Paid orders

The **Request** operations (property index, deed, cadastral plan) place real orders on `fq_live_` keys. Each one has a required **I Confirm the Order and the Fees** switch: if it is off, the node stops with an error before anything is sent. Two separate fees apply: Fonciq charges $0.99 per document, plus a $1.50 Registre foncier fee when the registry is consulted. Creating a watch is free; later index pulls made by a watch are billed.

Reading a stored profile or index does not order anything from the Registre foncier.

## Example workflows

- **Alert on new inscriptions:** Fonciq New Inscription Trigger (lot number) → Slack or email.
- **Order a deed when a lot changes hands:** Fonciq New Inscription Trigger → Fonciq (Deed → Request, switch on) → Fonciq Document Completed Trigger → save the file.
- **Look up lots from a spreadsheet:** Google Sheets → Fonciq (Lot → Look Up) → write the results back.

## Resources

- [Fonciq](https://fonciq.ca)
- [Developer documentation](https://fonciq.ca/developpeurs)
- [OpenAPI description](https://api.fonciq.ca/v1/openapi.json)
- [Support](https://fonciq.ca/contact)

## Compatibility

Tested with n8n 1.x. Requires an n8n instance that can install community nodes (self-hosted, or n8n Cloud once the node is verified).

## Development

```bash
npm ci
npm run lint
npm run build
npm run dev   # loads the node in a local n8n instance
```

Releases are published from GitHub Actions with npm provenance when a tag `v<version>` is pushed.

## License

[MIT](LICENSE)
