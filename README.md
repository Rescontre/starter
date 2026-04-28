# Rescontre resource server starter

A minimal x402 resource server cleared through [Rescontre](https://github.com/Rescontre/Rescontre).

Standard `@x402/express` middleware — Rescontre is wired in as the facilitator. The `onAfterSettle` hook is where bilateral-ledger commitments surface.

## Quickstart

```bash
npm install
cp .env.example .env
# edit .env — at minimum, set PAY_TO to your wallet address
npm run dev
```

Test the unpaid path:

```bash
curl -i http://localhost:3000/paid
# → 402 Payment Required, body lists payment requirements
```

A paying client (e.g. an agent using `@x402/fetch`) hits the same URL with a `PAYMENT-SIGNATURE` header. The middleware verifies and settles via the configured facilitator, then your handler runs.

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

`@x402/express` does the 402 dance. Rescontre nets the obligations across the bilateral ledger and only settles the net on-chain.

## Configuration

| Env | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `FACILITATOR_URL` | `https://rescontre-production.up.railway.app` | x402 facilitator endpoint |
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
