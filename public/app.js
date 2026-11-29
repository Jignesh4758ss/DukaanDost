const $ = id => document.getElementById(id);

let sales = JSON.parse(localStorage.getItem("dd_sales") || "[]");
let inventory = JSON.parse(localStorage.getItem("dd_inventory") || "[]");
let pendingSale = null;

function saveData() {
    localStorage.setItem("dd_sales", JSON.stringify(sales));
    localStorage.setItem("dd_inventory", JSON.stringify(inventory));
    render();
}

function parseSale(text) {
    const priceMatch = text.match(/(?:₹|rs\.?\s*)?(\d+(?:\.\d+)?)(?:\s*(?:rupees|रुपये|ଟଙ୍କା))?/i);
    const quantityMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|କିଲୋ|piece|pieces|pcs|litre|liter|packet|ପ୍ୟାକେଟ)?/i);

    if (!priceMatch || !quantityMatch) return null;

    let product = text
        .replace(/(?:sold|sell|ବିକ୍ରି|बेचा|बेची|for|के लिए)/gi, "")
        .replace(priceMatch[0], "")
        .replace(quantityMatch[0], "")
        .replace(/[₹]/g, "")
        .trim();

    return {
        product: product || "Unknown item",
        quantity: Number(quantityMatch[1]),
        unit: quantityMatch[2] || "units",
        amount: Number(priceMatch[1])
    };
}

function processMessage(text) {
    if (!text.trim()) {
        alert("Please enter a sale description.");
        return;
    }

    $("transcript").textContent = "You said: " + text;

    pendingSale = parseSale(text);

    if (!pendingSale || pendingSale.amount <= 0 || pendingSale.quantity <= 0) {
        $("voiceStatus").textContent =
            "I couldn't understand that sale. Please enter the quantity and price clearly.";
        pendingSale = null;
        return;
    }

    $("saleDetails").innerHTML = `
        <p>Product: <strong>${escapeHTML(pendingSale.product)}</strong></p>
        <p>Quantity: <strong>${pendingSale.quantity} ${escapeHTML(pendingSale.unit)}</strong></p>
        <p>Amount: <strong>₹${pendingSale.amount.toFixed(2)}</strong></p>
    `;

    $("confirmation").classList.remove("hidden");
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

$("processButton").addEventListener("click", () => {
    processMessage($("manualInput").value);
});

$("confirmButton").addEventListener("click", () => {
    if (!pendingSale) return;

    sales.push({
        ...pendingSale,
        date: new Date().toISOString()
    });

    pendingSale = null;
    $("confirmation").classList.add("hidden");
    $("manualInput").value = "";
    $("voiceStatus").textContent = "Sale successfully recorded.";
    saveData();
});

$("cancelButton").addEventListener("click", () => {
    pendingSale = null;
    $("confirmation").classList.add("hidden");
});

function render() {
    const today = new Date().toDateString();

    const todaySales = sales.filter(
        sale => new Date(sale.date).toDateString() === today
    );

    const total = todaySales.reduce((sum, sale) => sum + sale.amount, 0);

    $("totalSales").textContent = "₹" + total.toFixed(2);
    $("transactionCount").textContent = todaySales.length;
    $("inventoryCount").textContent = inventory.length;

    $("transactions").innerHTML = sales.length
        ? sales.slice().reverse().slice(0, 10).map(sale => `
            <div class="transaction">
                <span>${escapeHTML(sale.product)} · ${sale.quantity} ${escapeHTML(sale.unit)}</span>
                <strong>₹${sale.amount.toFixed(2)}</strong>
            </div>
        `).join("")
        : '<p class="empty">No transactions yet.</p>';

    $("inventory").innerHTML = inventory.length
        ? inventory.map((item, index) => `
            <div class="inventory-item">
                <span>${escapeHTML(item.name)} — ${item.quantity} ${escapeHTML(item.unit)}</span>
                <span>
                    ${item.quantity <= item.minimum ? "⚠ Low stock" : "In stock"}
                    <button onclick="removeItem(${index})">Remove</button>
                </span>
            </div>
        `).join("")
        : '<p class="empty">Add your first inventory item.</p>';
}

function removeItem(index) {
    inventory.splice(index, 1);
    saveData();
}

$("addItem").addEventListener("click", () => {
    const name = prompt("Enter product name:");
    if (!name || !name.trim()) return;

    const quantity = Number(prompt("Enter available quantity:"));
    if (!Number.isFinite(quantity) || quantity < 0) return;

    const unit = prompt("Enter unit (kg, pieces, packets):") || "units";
    const minimum = Number(prompt("Alert when stock reaches:") || 5);

    inventory.push({
        name: name.trim(),
        quantity,
        unit,
        minimum: Number.isFinite(minimum) && minimum >= 0 ? minimum : 5
    });

    saveData();
});

$("summaryButton").addEventListener("click", () => {
    const today = new Date().toDateString();
    const todays = sales.filter(
        sale => new Date(sale.date).toDateString() === today
    );

    const total = todays.reduce((sum, sale) => sum + sale.amount, 0);

    const lowStock = inventory.filter(
        item => item.quantity <= item.minimum
    );

    $("insights").textContent =
        `You recorded ${todays.length} transactions today, worth ₹${total.toFixed(2)}. ` +
        `${lowStock.length} inventory items need restocking.`;
});

// Voice recognition
const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
        $("voiceStatus").textContent = "Listening...";
        $("micButton").textContent = "🔴";
    };

    recognition.onresult = event => {
        const spoken = event.results[0][0].transcript;
        $("manualInput").value = spoken;
        processMessage(spoken);
    };

    recognition.onerror = () => {
        $("voiceStatus").textContent =
            "Voice recognition failed. Please try again or type your sale.";
        $("micButton").textContent = "🎙";
    };

    recognition.onend = () => {
        $("micButton").textContent = "🎙";
    };
}

$("micButton").addEventListener("click", () => {
    if (!recognition) {
        $("voiceStatus").textContent =
            "Voice recognition is unavailable in this browser. Try Chrome or use text entry.";
        return;
    }

    recognition.lang = $("language").value;
    recognition.start();
});

render();