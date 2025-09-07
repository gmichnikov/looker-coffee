// Looker Configuration - loaded from server environment
const LOOKER_CONFIG = {
  base_url: "", // Will be loaded from server
  client_id: "", // Will be loaded from server  
  client_secret: "", // Will be loaded from server
};

// Global SDK instance
let lookerSDK = null;

// Update status message
function updateStatus(message, isError = false) {
  const status = document.getElementById("status");
  status.textContent = message;
  status.className = isError ? "status error" : "status success";
}

// Load Looker configuration from server
async function loadLookerConfig() {
  try {
    const response = await fetch('/api/looker-config');
    const config = await response.json();
    LOOKER_CONFIG.base_url = config.base_url;
    LOOKER_CONFIG.client_id = config.client_id;
    LOOKER_CONFIG.client_secret = config.client_secret;
  } catch (error) {
    console.error('Failed to load Looker configuration:', error);
    throw new Error('Failed to load Looker configuration');
  }
}

// Connect to Looker
async function connectToLooker() {
  updateStatus("Connecting to Looker...");

  try {
    // Load configuration from server first
    await loadLookerConfig();
    
    // Note: In a real application, you'd want to handle authentication server-side
    // This is a simplified example for demonstration
    const response = await fetch("/api/looker-auth", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(LOOKER_CONFIG),
    });

    if (!response.ok) {
      throw new Error("Failed to authenticate with Looker");
    }

    const authData = await response.json();
    lookerSDK = { access_token: authData.access_token };

    updateStatus("✅ Connected to Looker successfully!");

    // Enable action buttons
    document.getElementById("fetch-products-btn").disabled = false;
    document.getElementById("fetch-sales-btn").disabled = false;
    document.getElementById("connect-btn").textContent = "Reconnect";
  } catch (error) {
    console.error("Connection error:", error);
    updateStatus("❌ Failed to connect to Looker. Check configuration.", true);
  }
}

// Fetch top selling products
async function fetchTopProducts() {
  if (!lookerSDK) {
    updateStatus("Please connect to Looker first", true);
    return;
  }

  updateStatus("Fetching top products...");

  try {
    const query = {
      model: "looker_coffee",
      explore: "orders_and_items",
      view: "orders_and_items",
      fields: [
        "orders_and_items.name",
        "orders_and_items.total_order_items",
        "orders_and_items.total_sales",
      ],
      filters: {
        "orders_and_items.completed_year": "2025",
      },
      sorts: ["orders_and_items.total_order_items desc 0"],
      limit: 10,
    };

    const data = await runLookerQuery(query);
    displayProducts(data);
    updateStatus("✅ Products loaded successfully!");
  } catch (error) {
    console.error("Error fetching products:", error);
    updateStatus("❌ Failed to fetch products data", true);
  }
}

// Fetch sales data by location
async function fetchSalesData() {
  if (!lookerSDK) {
    updateStatus("Please connect to Looker first", true);
    return;
  }

  updateStatus("Fetching sales data...");

  try {
    const query = {
      model: "looker_coffee",
      explore: "orders_and_items",
      view: "orders_and_items",
      fields: [
        "locations.name",
        "orders_and_items.total_sales",
        "orders_and_items.total_orders",
      ],
      filters: {
        "orders_and_items.completed_year": "2025",
      },
      sorts: ["orders_and_items.total_sales desc 0"],
      limit: 10,
    };

    const data = await runLookerQuery(query);
    displaySalesData(data);
    updateStatus("✅ Sales data loaded successfully!");
  } catch (error) {
    console.error("Error fetching sales data:", error);
    updateStatus("❌ Failed to fetch sales data", true);
  }
}

// Generic function to run Looker queries
async function runLookerQuery(queryBody) {
  const response = await fetch("/api/looker-query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${lookerSDK.access_token}`,
    },
    body: JSON.stringify({
      result_format: "json",
      body: queryBody,
    }),
  });

  if (!response.ok) {
    throw new Error(`Query failed: ${response.statusText}`);
  }

  return await response.json();
}

// Display products data
function displayProducts(data) {
  const container = document.getElementById("products-container");

  console.log("Raw data received:", data);
  console.log("Data type:", typeof data);
  console.log("Is array:", Array.isArray(data));

  // Handle different data formats
  let dataArray = data;
  if (typeof data === 'string') {
    try {
      dataArray = JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse data:", e);
      container.innerHTML = "<p>Error parsing data</p>";
      return;
    }
  }

  if (!Array.isArray(dataArray)) {
    console.log("Data is not an array, attempting to convert...");
    container.innerHTML = `<p>Data format issue. Received: ${JSON.stringify(dataArray, null, 2)}</p>`;
    return;
  }

  if (!dataArray || dataArray.length === 0) {
    container.innerHTML = "<p>No products data found.</p>";
    return;
  }

  const html = `
        <table>
            <thead>
                <tr>
                    <th>Product Name</th>
                    <th>Items Sold</th>
                    <th>Total Sales</th>
                </tr>
            </thead>
            <tbody>
                ${dataArray
                  .map(
                    (row) => `
                    <tr>
                        <td>${row["orders_and_items.name"] || "N/A"}</td>
                        <td>${(
                          row["orders_and_items.total_order_items"] || 0
                        ).toLocaleString()}</td>
                        <td>$${(
                          row["orders_and_items.total_sales"] || 0
                        ).toLocaleString()}</td>
                    </tr>
                `
                  )
                  .join("")}
            </tbody>
        </table>
    `;

  container.innerHTML = html;
}

// Display sales data
function displaySalesData(data) {
  const container = document.getElementById("sales-container");

  if (!data || data.length === 0) {
    container.innerHTML = "<p>No sales data found.</p>";
    return;
  }

  const html = `
        <table>
            <thead>
                <tr>
                    <th>Location</th>
                    <th>Total Sales</th>
                    <th>Total Orders</th>
                </tr>
            </thead>
            <tbody>
                ${data
                  .map(
                    (row) => `
                    <tr>
                        <td>${row["locations.name"] || "N/A"}</td>
                        <td>$${(
                          row["orders_and_items.total_sales"] || 0
                        ).toLocaleString()}</td>
                        <td>${(
                          row["orders_and_items.total_orders"] || 0
                        ).toLocaleString()}</td>
                    </tr>
                `
                  )
                  .join("")}
            </tbody>
        </table>
    `;

  container.innerHTML = html;
}

// Make functions globally available
window.connectToLooker = connectToLooker;
window.fetchTopProducts = fetchTopProducts;
window.fetchSalesData = fetchSalesData;

// Initialize app when page loads
document.addEventListener("DOMContentLoaded", function () {
  updateStatus("Ready to connect to Looker");
});
