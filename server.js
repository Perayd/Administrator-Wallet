const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(express.json());

// Connect MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/admin_wallet");

// User Schema
const userSchema = new mongoose.Schema({
    username: String,
    password: String,
    walletId: String,
    balance: { type: Number, default: 0 }
});

const User = mongoose.model("User", userSchema);

// 🔹 Create Wallet (Register)
app.post("/create-wallet", async (req, res) => {
    const { username, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
        username,
        password: hashedPassword,
        walletId: uuidv4(),
        balance: 0
    });

    await user.save();

    res.json({
        message: "Administrator Wallet Created",
        walletId: user.walletId
    });
});

// 🔹 Login
app.post("/login", async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Wrong password" });

    const token = jwt.sign({ id: user._id }, "SECRET_KEY");

    res.json({ token });
});

// 🔹 Check Balance
app.get("/balance", async (req, res) => {
    const { walletId } = req.query;

    const user = await User.findOne({ walletId });
    if (!user) return res.status(404).json({ message: "Wallet not found" });

    res.json({ balance: user.balance });
});

// 🔹 Send Money
app.post("/send", async (req, res) => {
    const { fromWallet, toWallet, amount } = req.body;

    const sender = await User.findOne({ walletId: fromWallet });
    const receiver = await User.findOne({ walletId: toWallet });

    if (!sender || !receiver)
        return res.status(400).json({ message: "Invalid wallet" });

    if (sender.balance < amount)
        return res.status(400).json({ message: "Insufficient balance" });

    sender.balance -= amount;
    receiver.balance += amount;

    await sender.save();
    await receiver.save();

    res.json({ message: "Transfer successful" });
});

app.listen(3000, () => console.log("Admin Wallet running on port 3000"));
