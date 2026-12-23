```javascript
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: "*",
  methods: ["GET"]
}));

app.use(express.json());

const API = "https://blockstream.info/api";

async function getBitcoin(path) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(API + path, {
      signal: controller.signal,
      headers: { "Accept": "application/json" }
    });

    const text = await response.text();

    if (!response.ok) {
      throw new Error("Blockstream error: " + response.status);
    }

    return JSON.parse(text);
  } finally {
    clearTimeout(timeout);
  }
}

app.get("/", (req, res) => {
  res.send("Bitcoin Wallet Proxy is running");
});

// موجودی آدرس
app.get("/api/btc/address/:address", async (req, res) => {
  try {
    const address = req.params.address.trim();

    const data = await getBitcoin(
      "/address/" + encodeURIComponent(address)
    );

    const confirmed =
      data.chain_stats.funded_txo_sum -
      data.chain_stats.spent_txo_sum;

    const unconfirmed =
      data.mempool_stats.funded_txo_sum -
      data.mempool_stats.spent_txo_sum;

    const total = confirmed + unconfirmed;

    res.json({
      success: true,
      address,
      network: "Bitcoin",
      confirmed_satoshi: confirmed,
      unconfirmed_satoshi: unconfirmed,
      balance_satoshi: total,
      balance_btc: total / 100000000
    });

  } catch (error) {
    res.status(502).json({
      success: false,
      error: error.message
    });
  }
});

// تاریخچه تراکنش‌ها
app.get("/api/btc/transactions/:address", async (req, res) => {
  try {
    const address = req.params.address.trim();

    const data = await getBitcoin(
      "/address/" + encodeURIComponent(address) + "/txs"
    );

    const transactions = data.map(tx => {
      let received = 0;
      let sent = 0;

      for (const output of tx.vout || []) {
        if (output.scriptpubkey_address === address) {
          received += output.value || 0;
        }
      }

      for (const input of tx.vin || []) {
        if (input.prevout &&
            input.prevout.scriptpubkey_address === address) {
          sent += input.prevout.value || 0;
        }
      }

      let direction = "بدون تغییر خالص";

      if (received > sent) direction = "دریافتی";
      if (sent > received) direction = "ارسالی";

      return {
        txid: tx.txid,
        confirmed: !!tx.status.confirmed,
        block_time: tx.status.block_time || null,
        received_satoshi: received,
        sent_satoshi: sent,
        net_satoshi: received - sent,
        direction
      };
    });

    res.json({
      success: true,
      address,
      count: transactions.length,
      transactions
    });

  } catch (error) {
    res.status(502).json({
      success: false,
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log("Bitcoin proxy running on port " + PORT);
});
```
