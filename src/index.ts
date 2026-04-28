import "dotenv/config";
import express, { type Request, type Response } from "express";
import { paymentMiddleware, x402ResourceServer } from "@x402/express";
import { ExactEvmScheme } from "@x402/evm/exact/server";
import { HTTPFacilitatorClient, type RoutesConfig } from "@x402/core/server";
import type { Network } from "@x402/core/types";

const PORT = Number(process.env.PORT ?? 3000);
const FACILITATOR_URL =
  process.env.FACILITATOR_URL ?? "https://rescontre-production.up.railway.app";
const NETWORK = (process.env.NETWORK ?? "eip155:84532") as Network;
const ASSET =
  process.env.ASSET ?? "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
const PRICE = process.env.PRICE ?? "1000";
const PAY_TO = process.env.PAY_TO;

if (!PAY_TO) {
  console.error("PAY_TO env var is required (your wallet address, 0x...).");
  process.exit(1);
}

const facilitator = new HTTPFacilitatorClient({ url: FACILITATOR_URL });

const resourceServer = new x402ResourceServer(facilitator)
  .register(NETWORK, new ExactEvmScheme())
  .onAfterSettle(async (ctx) => {
    console.log("[rescontre.settle]", {
      scheme: ctx.requirements.scheme,
      network: ctx.requirements.network,
      amount: ctx.requirements.amount,
      payTo: ctx.requirements.payTo,
      result: ctx.result,
    });
  });

const routes: RoutesConfig = {
  "GET /paid": {
    accepts: [
      {
        scheme: "exact",
        network: NETWORK,
        price: { asset: ASSET, amount: PRICE },
        payTo: PAY_TO,
      },
    ],
    description: "Example paid endpoint",
    mimeType: "application/json",
  },
};

const app = express();
app.use(express.json());

app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", facilitator: FACILITATOR_URL, network: NETWORK });
});

app.use(paymentMiddleware(routes, resourceServer));

app.get("/paid", (req: Request, res: Response) => {
  const payment = (req as Request & { payment?: { payer?: string; transaction?: string } }).payment;
  res.json({
    message: "Hello, paying customer.",
    payer: payment?.payer,
    transaction: payment?.transaction,
  });
});

app.listen(PORT, () => {
  console.log(`Resource server on :${PORT}`);
  console.log(`  facilitator: ${FACILITATOR_URL}`);
  console.log(`  network:     ${NETWORK}`);
  console.log(`  payTo:       ${PAY_TO}`);
});
