require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let dbConnected = false;

if (MONGODB_URI) {
  mongoose
    .connect(MONGODB_URI, { dbName: "MaiMasala" })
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

function normalizePhoneNumber(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, index: true },
    email: { type: String, default: "", trim: true },
    password: { type: String, required: true },
    role: { type: String, default: "customer" }
  },
  { timestamps: true }
);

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

const User = mongoose.model("User", userSchema);
const Product = mongoose.model("Product", productSchema);
const Order = mongoose.model("Order", orderSchema);

async function decrementProductStocksForOrder(items) {
  if (!Array.isArray(items) || items.length === 0) return;

  for (const item of items) {
    if (!item || !item.name) continue;
    const cleanName = String(item.name).trim();
    const qtyOrdered = Math.max(1, Number(item.qty) || 1);

    const prod = await Product.findOne({
      name: { $regex: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }
    });

    if (prod) {
      const currentStock = Math.max(0, Number(prod.stock) || 0);
      prod.stock = Math.max(0, currentStock - qtyOrdered);
      await prod.save();
    }
  }
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, dbConnected: mongoose.connection.readyState === 1 || dbConnected });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, phone, email, password } = req.body || {};
    const cleanPhone = normalizePhoneNumber(phone);

    if (!name || !cleanPhone || !password) {
      return res.status(400).json({ error: "Name, mobile number, and password are required" });
    }

    const existing = await User.findOne({ phone: cleanPhone });
    if (existing) {
      return res.status(409).json({ error: "Yeh number pehle se registered hai! Login karein." });
    }

    const created = await User.create({
      name: String(name).trim(),
      phone: cleanPhone,
      email: String(email || "").trim(),
      password: String(password),
      role: "customer"
    });

    res.status(201).json({
      user: {
        id: created._id,
        name: created.name,
        phone: created.phone,
        email: created.email,
        role: created.role
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { phone, password } = req.body || {};
    const cleanPhone = normalizePhoneNumber(phone);

    if (!cleanPhone || !password) {
      return res.status(400).json({ error: "Mobile number and password are required" });
    }

    const user = await User.findOne({ phone: cleanPhone });
    if (!user) {
      return res.status(404).json({ error: "Mobile number registered nahi hai! Pehle Register karein." });
    }

    if (String(user.password) !== String(password)) {
      return res.status(401).json({ error: "Wrong password! Sahi password dalein." });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
    const data = { ...(req.body || {}) };
    delete data._id;

    const filter = data.id !== undefined && data.id !== null && String(data.id).trim() !== ""
      ? { id: data.id }
      : { name: data.name };

    const saved = await Product.findOneAndUpdate(filter, { $set: data }, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });
    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/products/:id", async (req, res) => {
  try {
    const rawId = decodeURIComponent(req.params.id || "");
    const numId = Number(rawId);
    const conditions = [{ id: rawId }, { name: rawId }];
    if (!Number.isNaN(numId)) conditions.push({ id: numId });
    if (/^[0-9a-fA-F]{24}$/.test(rawId)) conditions.push({ _id: rawId });

    const bodyData = { ...(req.body || {}) };
    delete bodyData._id;

    const updated = await Product.findOneAndUpdate(
      { $or: conditions },
      { $set: bodyData },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/products/:id", async (req, res) => {
  try {
    const rawId = decodeURIComponent(req.params.id || "");
    const numId = Number(rawId);
    const conditions = [{ id: rawId }, { name: rawId }];
    if (!Number.isNaN(numId)) conditions.push({ id: numId });
    if (/^[0-9a-fA-F]{24}$/.test(rawId)) conditions.push({ _id: rawId });

    const deleted = await Product.findOneAndDelete({ $or: conditions });
    if (!deleted) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json({ ok: true, deletedId: rawId });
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
    const data = { ...(req.body || {}) };
    delete data._id;
    if (!data.id) {
      return res.status(400).json({ error: "Order id is required" });
    }
    if (!data.date || !String(data.date).trim()) {
      data.date = new Date().toLocaleDateString("en-IN");
    }

    const orderKey = String(data.id);
    const alreadyExists = await Order.findOne({ id: orderKey });

    const saved = await Order.findOneAndUpdate({ id: orderKey }, { $set: data }, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    });

    if (!alreadyExists && Array.isArray(data.items) && data.items.length > 0) {
      await decrementProductStocksForOrder(data.items);
    }

    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch("/api/orders/:id", async (req, res) => {
  try {
    const bodyData = { ...(req.body || {}) };
    delete bodyData._id;

    const updated = await Order.findOneAndUpdate(
      { id: String(req.params.id) },
      { $set: bodyData },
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

app.delete("/api/orders/:id", async (req, res) => {
  try {
    const deleted = await Order.findOneAndDelete({ id: String(req.params.id) });
    if (!deleted) {
      return res.status(404).json({ error: "Order not found" });
    }
    res.json({ ok: true, deletedId: String(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`MaiMasala server running on port ${PORT}`);
});