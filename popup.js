document.addEventListener('DOMContentLoaded', () => {
    const setupView = document.getElementById('setup-view');
    const activeView = document.getElementById('active-view');
    const apiKeyInput = document.getElementById('apiKey');
    const saveBtn = document.getElementById('saveBtn');
    const changeKeyBtn = document.getElementById('changeKeyBtn');
    const statusDiv = document.getElementById('status');

    // Check for the API key as soon as the popup opens
    chrome.storage.local.get("apiKey", (data) => {
        if (data.apiKey && data.apiKey.trim() !== '') {
            // If key exists, show the active view and start capture
            setupView.style.display = 'none';
            activeView.style.display = 'block';
            statusDiv.textContent = 'Starting extension...';
            startCapture();
        } else {
            // If no key, show the setup view
            setupView.style.display = 'block';
            activeView.style.display = 'none';
        }
    });

    // When the user saves a new key
    saveBtn.addEventListener('click', () => {
        const apiKey = apiKeyInput.value;
        if (!apiKey || apiKey.trim() === '') {
            alert('Please enter a valid API key.');
            return;
        }
        chrome.storage.local.set({ apiKey: apiKey }, () => {
            statusDiv.textContent = 'Key saved! Starting...';
            startCapture();
        });
    });

    // Allow user to change the key
    changeKeyBtn.addEventListener('click', () => {
        // Just show the setup view
        activeView.style.display = 'none';
        setupView.style.display = 'block';
    });
});

function startCapture() {
    chrome.runtime.sendMessage({ action: "startCapture" }, (response) => {
        if (chrome.runtime.lastError) {
            // If something goes wrong, the popup might still be open
            // so we can show an error.
            const statusDiv = document.getElementById('status');
            if (statusDiv) {
                statusDiv.textContent = `Error: ${chrome.runtime.lastError.message}`;
            }
            console.error(chrome.runtime.lastError.message);
        } else if (response?.status === "initiated") {
            window.close(); // Success, close the popup
        }
    });
}