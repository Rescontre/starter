# Rescontre resource server starter

A minimal x402 resource server cleared through [Rescontre](https://github.com/Rescontre/Rescontre).

Standard `@x402/express` middleware — Rescontre is wired in as the facilitator. The `onAfterSettle` hook is where bilateral-ledger commitments surface.

## Quickstart

A facilitator must be reachable at `FACILITATOR_URL` before this server starts (it pulls supported payment kinds from `/supported` on boot). Run [Rescontre](https://github.com/Rescontre/Rescontre) locally on `:3000`, or override `FACILITATOR_URL` in `.env` to point at a hosted one.

```bash
npm install
cp .env.example .env
# edit .env — at minimum, set PAY_TO to your wallet address
npm run dev
```

Test the unpaid path:

```bash
curl -i http://localhost:8080/paid
# → 402 Payment Required, headers carry the payment requirements
```

A paying client (e.g. an agent using `@x402/fetch`) hits the same URL with a `PAYMENT-SIGNATURE` header. With a valid header you get a `200` and your handler's response — the middleware has already verified and settled via the facilitator before your code runs.

## How it fits together

```
client ─── GET /paid ───────────────────────► resource server (this template)
                                                      │
                                              paymentMiddleware
                                                      │
                                          POST /verify, /settle
                                                      ▼
                                         Rescontre facilitator
                                       (bilateral ledger, netting,
                                        on-chain settlement)
```

`@x402/express` does the 402 dance. If you and another operator are calling each other's APIs, Rescontre offsets the obligations — 100 payments might settle as 1 on-chain transfer.

## Configuration

| Env | Default | Description |
|---|---|---|
| `PORT` | `8080` | HTTP port (kept off `3000` so a local Rescontre can take it) |
| `FACILITATOR_URL` | `http://localhost:3000` | x402 facilitator endpoint. Run [Rescontre](https://github.com/Rescontre/Rescontre) locally, or point at a hosted one. |
| `NETWORK` | `eip155:84532` | CAIP-2 network ID (Base Sepolia) |
| `ASSET` | USDC on Base Sepolia | ERC-20 contract address |
| `PRICE` | `1000` | Atomic units of `ASSET` per request (1000 = $0.001 USDC) |
| `PAY_TO` | — | **Required.** Wallet address that receives payment |

## Adding routes

Add another entry to `routes` in `src/index.ts`:

```ts
const routes: RoutesConfig = {
  "GET /paid": { /* ... */ },
  "POST /expensive": {
    accepts: [{ scheme: "exact", network: NETWORK,
                price: { asset: ASSET, amount: "100000" }, payTo: PAY_TO }],
    description: "Costs $0.10",
    mimeType: "application/json",
  },
};
```

Then declare the matching Express handler. Order matters: `paymentMiddleware` must be registered *before* the protected handler.

## License

MIT
