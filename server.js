
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors({
  origin: [
    "https://farzam5116.github.io",
    "http://localhost:3000"
  ]
}));

app.get("/", (req, res) => {
  res.send("BIP39 Wallet Proxy is running");
});

app.get("/api/btc/address/:address", async (req, res) => {
  try {
    const address = req.params.address;

    const valid =
      /^(bc1[a-z0-9]{20,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(address);

    if (!valid) {
      return res.status(400).json({
        success: false,
        error: "Invalid Bitcoin address"
      });
    }

    const response = await fetch(
      "https://blockstream.info/api/address/" +
      encodeURIComponent(address)
    );

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        error: "Blockchain service unavailable"
      });
    }

    const data = await response.json();

    const confirmed =
      data.chain_stats.funded_txo_sum -
      data.chain_stats.spent_txo_sum;

    const unconfirmed =
      data.mempool_stats.funded_txo_sum -
      data.mempool_stats.spent_txo_sum;

    res.json({
      success: true,
      address,
      network: "Bitcoin",
      confirmed_satoshi: confirmed,
      unconfirmed_satoshi: unconfirmed,
      balance_satoshi: confirmed + unconfirmed,
      balance_btc: (confirmed + unconfirmed) / 100000000
    });

  } catch (error) {
    res.status(502).json({
      success: false,
      error: "Balance lookup failed"
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("BIP39 Proxy running on port " + PORT);
});
