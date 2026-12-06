require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

let dbConnected = false;

if (MONGODB_URI) {
  mongoose
    .connect(MONGODB_URI)
    .then(() => {
      dbConnected = true;
      console.log("MongoDB connected successfully");
    })
    .catch((err) => {
      console.error("MongoDB connection error:", err.message);
    });
} else {
  console.warn("MONGODB_URI is not set");
}

const productSchema = new mongoose.Schema(
  {
    id: { type: mongoose.Schema.Types.Mixed },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, default: 10 },
    packetWeight: { type: String, default: "50g" },
    packetsPerBox: { type: Number, default: 10 },
    desc: { type: String, default: "" },
    image: { type: String, default: "images/logo.png" },
    images: { type: [String], default: [] }
  },
  { timestamps: true }
);

const orderSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    customerId: { type: String, default: "" },
    customerName: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    items: { type: Array, default: [] },
    total: { type: Number, default: 0 },
    payment: { type: String, default: "COD" },
    paymentStatus: { type: String, default: "Pending" },
    status: { type: String, default: "Confirmed" },
    date: { type: String, default: "" },
    shipping: { type: Object, default: {} },
    referredByCode: { type: String, default: "" },
    referralBonusClaimed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const Product = mongoose.model("Product", productSchema);
const Order = mongoose.model("Order", orderSchema);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbConnected: mongoose.connection.readyState === 1 || dbConnected });
});

app.get("/api/products", async (req, res) => {
  try {
    const list = await Product.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/products", async (req, res) => {
  try {
    const data = req.body || {};
    const filter = data.id ? { id: data.id } : { name: data.name };
    const saved = await Product.findOneAndUpdate(filter, data, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/orders", async (req, res) => {
  try {
    const list = await Order.find().sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/orders", async (req, res) => {
  try {
    const data = req.body || {};
    if (!data.id) {
      return res.status(400).json({ error: "Order id is required" });
    }
    const saved = await Order.findOneAndUpdate({ id: String(data.id) }, data, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/orders/:id", async (req, res) => {
  try {
    const updated = await Order.findOneAndUpdate(
      { id: String(req.params.id) },
      { $set: req.body || {} },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`MaiMasala server running on port ${PORT}`);
});