const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (req, res) => {
    res.json({
        name: "DukaanDost",
        status: "running",
        version: "1.0.0",
        aiKeyConfigured: Boolean(process.env.AI_API_KEY)
    });
});

app.get("/api/health", (req, res) => {
    res.json({ healthy: true });
});

app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`DukaanDost running on port ${PORT}`);
});