// --- Globals & Initial Setup ---
const apiKeyInput = document.getElementById("apiKey");
const captureBtn = document.getElementById("captureBtn");
const statusDiv = document.getElementById("status");

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', () => {
  // Load the saved API key from storage when the popup opens.
  chrome.storage.local.get("apiKey", (data) => {
    if (data.apiKey) {
      apiKeyInput.value = data.apiKey;
    }
  });
});

// Save the API key whenever the user types it into the input field.
apiKeyInput.addEventListener('change', () => {
    chrome.storage.local.set({ apiKey: apiKeyInput.value }, () => {
        updateStatus("API key saved.", "success");
    });
});

// Add click listener for the capture button.
captureBtn.addEventListener("click", handleCapture);


// --- Core Functions ---

/**
 * Validates the API key and sends a message to the service worker 
 * to begin the screen capture process.
 */
function handleCapture() {
    const apiKey = apiKeyInput.value;
    if (!apiKey) {
        updateStatus("Please enter your API key first.", "error");
        return;
    }

    updateStatus("Initializing capture...", "info");
    captureBtn.disabled = true;

    // Send a message to the background.js to start the main process
    chrome.runtime.sendMessage({ action: "startCapture" }, (response) => {
        // This callback handles the response from the service worker
        if (chrome.runtime.lastError) {
            updateStatus(`Error: ${chrome.runtime.lastError.message}`, "error");
            captureBtn.disabled = false;
        } else if (response && response.status === "initiated") {
            // On success, close the popup
            window.close();
        } else {
            updateStatus("Failed to initiate capture.", "error");
            captureBtn.disabled = false;
        }
    });
}

/**
 * Updates the status message text and color in the popup.
 * @param {string} message - The message to display.
 * @param {'info'|'success'|'error'} type - The type of message, which determines its color.
 */
function updateStatus(message, type = "info") {
    statusDiv.textContent = message;
    // Note: The colors here are basic. The final look depends on the CSS in popup.html.
    // We'll use the CSS variables defined in the HTML for a consistent theme.
    if (type === 'error') {
        statusDiv.style.color = '#D32F2F'; // A generic error red
    } else if (type === 'success') {
        statusDiv.style.color = '#388E3C'; // A generic success green
    } else {
        statusDiv.style.color = 'var(--status-info, #555)'; // Uses the theme color
    }
}