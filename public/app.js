// ==========================================
// DUKAANDOST - VOICE FIRST BUSINESS ASSISTANT
// Speak. Manage. Grow.
// ==========================================

const STORAGE_KEYS = {
    sales: "dukaandost_sales",
    inventory: "dukaandost_inventory"
};

let pendingSale = null;
let recognition = null;
let isListening = false;

// ==========================================
// STORAGE FUNCTIONS
// ==========================================

function getSales() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.sales)) || [];
    } catch {
        return [];
    }
}

function saveSales(sales) {
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
}

function getInventory() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.inventory)) || [];
    } catch {
        return [];
    }
}

function saveInventory(inventory) {
    localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
}

// ==========================================
// NUMBER WORD CONVERSION
// ==========================================

const numberWords = {
    zero: 0, one: 1, two: 2, three: 3,
    four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12,
    fifteen: 15, twenty: 20,
    thirty: 30, forty: 40, fifty: 50
};

function convertNumberWords(text) {
    return text.replace(
        /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)\b/gi,
        word => numberWords[word.toLowerCase()]
    );
}

// ==========================================
// NORMALIZE SPEECH
// ==========================================

function normalizeText(text) {
    return convertNumberWords(
        String(text)
            .toLowerCase()
            .replace(/₹/g, " rs ")
            .replace(/\brupees\b/g, " rs ")
            .replace(/\brupee\b/g, " rs ")
            .replace(/\brs\.?/g, " rs ")
            .replace(/,/g, "")
            .replace(/\s+/g, " ")
            .trim()
    );
}

// ==========================================
// SALE PARSER
// QUANTITY AND PRICE ARE SEPARATE
// ==========================================

function parseSale(text) {
    if (!text) return null;

    const input = normalizeText(text);

    const quantityRegex =
        /\b(\d+(?:\.\d+)?)\s*(kilograms?|kgs?|kg|grams?|gms?|gm|g|litres?|liters?|l|millilitres?|milliliters?|ml|packets?|pieces?|pcs?|boxes?|bottles?|dozens?)\b/i;

    const quantityMatch = input.match(quantityRegex);

    if (!quantityMatch) return null;

    const quantity = Number(quantityMatch[1]);
    const unit = quantityMatch[2].toLowerCase();

    const priceRegex =
        /\bfor\s+(?:rs\s*)?(\d+(?:\.\d{1,2})?)\b|\brs\s*(\d+(?:\.\d{1,2})?)\b/i;

    const priceMatch = input.match(priceRegex);

    if (!priceMatch) return null;

    const amount = Number(priceMatch[1] || priceMatch[2]);

    const productStart =
        quantityMatch.index + quantityMatch[0].length;

    const product = input
        .slice(productStart, priceMatch.index)
        .replace(/\b(sold|sell|sale|of|the|is|a|an)\b/gi, "")
        .trim();

    if (
        !product ||
        !Number.isFinite(quantity) ||
        !Number.isFinite(amount) ||
        quantity <= 0 ||
        amount <= 0
    ) {
        return null;
    }

    return {
        product,
        quantity,
        unit,
        amount,
        date: new Date().toISOString()
    };
}

// ==========================================
// VOICE STATUS
// ==========================================

function updateVoiceStatus(message) {
    const status = document.getElementById("voiceStatus");

    if (status) {
        status.textContent = message;
    }

    console.log("DukaanDost:", message);
}

// ==========================================
// MICROPHONE FUNCTION
// ==========================================

function startVoiceRecognition() {

    console.log("Microphone button clicked");

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        alert(
            "Voice recognition is unavailable in this browser. " +
            "Please open DukaanDost in Google Chrome."
        );
        return;
    }

    if (isListening && recognition) {
        recognition.stop();
        return;
    }

    try {
        recognition = new SpeechRecognition();

        const languageElement =
            document.getElementById("languageSelect");

        recognition.lang =
            languageElement?.value || "en-IN";

        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = function () {
            isListening = true;
            updateVoiceStatus("🎤 Listening...");
        };

        recognition.onresult = function (event) {

            const transcript =
                event.results[0][0].transcript;

            console.log("Recognized:", transcript);

            const input =
                document.getElementById("voiceInput");

            if (input) {
                input.value = transcript;
            }

            updateVoiceStatus("Processing...");

            processSale(transcript);
        };

        recognition.onerror = function (event) {

            console.error("Speech error:", event.error);

            isListening = false;

            updateVoiceStatus("Microphone error: " + event.error);

            if (event.error === "not-allowed") {
                alert("Please allow microphone permission in Chrome.");
            } else if (event.error === "no-speech") {
                alert("No speech detected. Please try speaking again.");
            } else {
                alert("Voice recognition error: " + event.error);
            }
        };

        recognition.onend = function () {
            isListening = false;

            if (!pendingSale) {
                updateVoiceStatus("Ready");
            }
        };

        recognition.start();

    } catch (error) {

        isListening = false;

        console.error("Microphone start failed:", error);

        updateVoiceStatus("Could not start microphone");

        alert("Could not start microphone. Please reload and try again.");
    }
}

// Make function accessible to HTML onclick buttons too.
window.startVoiceRecognition = startVoiceRecognition;

// ==========================================
// PROCESS SALE
// ==========================================

function processSale(text) {

    const sale = parseSale(text);

    if (!sale) {
        alert(
            "I could not understand the sale.\n\n" +
            "Try: Sold 3 kg sugar for 200 rupees."
        );
        return;
    }

    pendingSale = sale;

    showConfirmation(sale);
}

// ==========================================
// CONFIRMATION
// ==========================================

function showConfirmation(sale) {

    const confirmation =
        document.getElementById("confirmation");

    const message =
        `Product: ${sale.product}\n` +
        `Quantity: ${sale.quantity} ${sale.unit}\n` +
        `Selling Amount: ₹${sale.amount}`;

    if (!confirmation) {

        if (confirm(message + "\n\nSave this sale?")) {
            confirmSale();
        } else {
            cancelSale();
        }

        return;
    }

    confirmation.innerHTML = `
        <h3>Confirm Transaction</h3>

        <p>Product: ${escapeHTML(sale.product)}</p>

        <p>Quantity: ${sale.quantity} ${escapeHTML(sale.unit)}</p>

        <p>Selling Amount: ₹${sale.amount.toFixed(2)}</p>

        <button type="button" id="confirmSaleBtn">
            Confirm Sale
        </button>

        <button type="button" id="cancelSaleBtn">
            Cancel
        </button>
    `;

    confirmation.style.display = "block";

    document.getElementById("confirmSaleBtn")
        .addEventListener("click", confirmSale);

    document.getElementById("cancelSaleBtn")
        .addEventListener("click", cancelSale);
}

// ==========================================
// CONFIRM SALE
// ==========================================

function confirmSale() {

    if (!pendingSale) return;

    const sales = getSales();

    sales.push({
        id: Date.now(),
        product: pendingSale.product,
        quantity: pendingSale.quantity,
        unit: pendingSale.unit,

        // Revenue must use amount, NOT quantity.
        amount: pendingSale.amount,

        date: new Date().toISOString()
    });

    saveSales(sales);

    updateInventoryAfterSale(pendingSale);

    pendingSale = null;

    hideConfirmation();

    renderDashboard();

    updateVoiceStatus("Sale recorded successfully!");

    alert("Sale recorded successfully!");
}

// ==========================================
// CANCEL SALE
// ==========================================

function cancelSale() {
    pendingSale = null;
    hideConfirmation();
    updateVoiceStatus("Ready");
}

function hideConfirmation() {

    const confirmation =
        document.getElementById("confirmation");

    if (confirmation) {
        confirmation.style.display = "none";
        confirmation.innerHTML = "";
    }
}

// ==========================================
// INVENTORY
// ==========================================

function updateInventoryAfterSale(sale) {

    const inventory = getInventory();

    const item = inventory.find(
        product =>
            product.name.toLowerCase() ===
            sale.product.toLowerCase()
    );

    if (item && item.unit === sale.unit) {

        item.stock = Math.max(
            0,
            Number(item.stock) - sale.quantity
        );

        saveInventory(inventory);
    }

    renderInventory();
}

function addInventoryItem(name, stock, unit, threshold = 5) {

    if (!name || !unit || Number(stock) < 0) {
        alert("Enter valid inventory details.");
        return;
    }

    const inventory = getInventory();

    const existing = inventory.find(
        item => item.name.toLowerCase() === name.toLowerCase()
    );

    if (existing) {
        existing.stock = Number(stock);
        existing.unit = unit;
        existing.threshold = Number(threshold);
    } else {
        inventory.push({
            id: Date.now(),
            name,
            stock: Number(stock),
            unit,
            threshold: Number(threshold)
        });
    }

    saveInventory(inventory);

    renderInventory();
}

// ==========================================
// DISPLAY INVENTORY
// ==========================================

function renderInventory() {

    const container =
        document.getElementById("inventoryList");

    if (!container) return;

    const inventory = getInventory();

    if (!inventory.length) {
        container.innerHTML = "<p>No inventory items yet.</p>";
        return;
    }

    container.innerHTML = inventory.map(item => `

        <div class="inventory-item">

            <strong>${escapeHTML(item.name)}</strong>

            <span>
                ${item.stock} ${escapeHTML(item.unit)}
            </span>

            ${
                item.stock <= item.threshold
                    ? '<span class="low-stock">Low Stock</span>'
                    : ''
            }

        </div>

    `).join("");
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {

    const sales = getSales();

    const today = new Date().toDateString();

    const todaySales = sales.filter(
        sale =>
            new Date(sale.date).toDateString() === today
    );

    const revenue = todaySales.reduce(
        (total, sale) => total + Number(sale.amount),
        0
    );

    setText("todaySales", "₹" + revenue.toFixed(2));

    setText("totalTransactions", todaySales.length);

    setText("totalProducts", getInventory().length);

    renderTransactions(todaySales);

    renderInventory();

    renderDailySummary(todaySales);
}

// ==========================================
// TRANSACTIONS
// ==========================================

function renderTransactions(sales) {

    const container =
        document.getElementById("transactionsList");

    if (!container) return;

    if (!sales.length) {
        container.innerHTML = "<p>No transactions today.</p>";
        return;
    }

    container.innerHTML = sales.slice().reverse().map(sale => `

        <div class="transaction-item">

            <strong>${escapeHTML(sale.product)}</strong>

            <span>
                ${sale.quantity} ${escapeHTML(sale.unit)}
            </span>

            <strong>
                ₹${Number(sale.amount).toFixed(2)}
            </strong>

        </div>

    `).join("");
}

// ==========================================
// DAILY SUMMARY
// ==========================================

function renderDailySummary(sales) {

    const container =
        document.getElementById("dailySummary");

    if (!container) return;

    const revenue = sales.reduce(
        (total, sale) => total + Number(sale.amount),
        0
    );

    container.innerHTML = `
        <h3>Today's Business Summary</h3>
        <p>Total transactions: ${sales.length}</p>
        <p>Total sales revenue: ₹${revenue.toFixed(2)}</p>
    `;
}

// ==========================================
// MANUAL ENTRY
// ==========================================

function submitManualSale() {

    const input =
        document.getElementById("voiceInput");

    if (!input || !input.value.trim()) {
        alert("Please enter a sale.");
        return;
    }

    processSale(input.value);
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function setText(id, value) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// ==========================================
// INITIALIZE APP
// ==========================================

function initializeDukaanDost() {

    console.log("DukaanDost initialized");

    // Support multiple possible microphone button IDs.
    const micButtons = document.querySelectorAll(
        "#voiceButton, #micButton, #voiceBtn, #startVoiceBtn, #recordButton, [data-action='voice']"
    );

    micButtons.forEach(button => {

        button.addEventListener("click", function (event) {

            event.preventDefault();

            startVoiceRecognition();

        });

    });

    const submitButton =
        document.getElementById("submitSale");

    if (submitButton) {
        submitButton.addEventListener("click", submitManualSale);
    }

    const inventoryButton =
        document.getElementById("addInventory");

    if (inventoryButton) {

        inventoryButton.addEventListener("click", function () {

            const name =
                document.getElementById("productName")?.value;

            const stock =
                document.getElementById("productStock")?.value;

            const unit =
                document.getElementById("productUnit")?.value;

            const threshold =
                document.getElementById("lowStockThreshold")?.value || 5;

            addInventoryItem(name, stock, unit, threshold);

        });
    }

    renderDashboard();

    updateVoiceStatus("Ready");

    console.log("Microphone buttons found:", micButtons.length);
}

// Works whether this script loads before or after DOMContentLoaded.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeDukaanDost);
} else {
    initializeDukaanDost();
}

// ==========================================
// END
// ==========================================