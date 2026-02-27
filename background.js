// --- Azure OpenAI Configuration ---
const AZURE_API_BASE = "https://gateway-omni-aug-aiguru.azure-api.net/omni-aug";
const AZURE_API_VERSION = "2024-12-01-preview";
const AZURE_MODEL_DEPLOYMENT = "gpt-4.1"; // This is your Azure deployment name

/**
 * Main message listener for the extension.
 */


// --- Listen for Keyboard Shortcut ---
chrome.commands.onCommand.addListener((command) => {
  if (command === "start-capture") {
    startCaptureProcess();
  }
});


chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "startCapture") {
    startCaptureProcess();
    sendResponse({ status: "initiated" });
    return false;
  } else if (request.action === "getAnswer") {
    getAnswerFromOpenAI(request.question, request.annotatedImageUrl)
      .then(answer => {
        sendResponse({ status: "success", answer: answer });
      })
      .catch(error => {
        sendResponse({ status: "error", message: error.message });
      });
    return true;
  }
});

/**
 * Coordinates the process of capturing the screen and injecting the content script.
 */
async function startCaptureProcess() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) {
    console.error("Could not find an active tab.");
    return;
  }

  try {
    // 1. Capture the visible area of the specified tab.
    await chrome.tabs.captureVisibleTab(null, { format: "jpeg", quality: 90});
    
    // 2. Inject the content.js script into the tab.
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });

    // 3. Send a message to the newly injected script to initialize the annotator UI.
    // The screenshot is re-captured here to pass to the content script.
    const screenshotUrl = await chrome.tabs.captureVisibleTab(null, { format: "jpeg", quality: 90 });
    chrome.tabs.sendMessage(tab.id, {
      action: "initAnnotator",
      screenshotUrl: screenshotUrl,
    });

  } catch (e) {
    console.error("Capture process failed:", e);
    // --- GRACEFUL ERROR HANDLING ---
    // Determine a user-friendly message and show a notification on the page.
    let userMessage = "Capture failed. Please try again or refresh the page.";
    if (e.message.includes("Cannot access a chrome:// URL") || e.message.includes("Cannot capture a chrome-untrusted:// URL")) {
        userMessage = "Capture failed: This type of page cannot be screenshotted.";
    }
    showErrorNotification(tab.id, userMessage);
  }
}

/**
 * Injects a temporary error notification banner onto the specified tab.
 * @param {number} tabId - The ID of the tab to show the notification on.
 * @param {string} message - The error message to display to the user.
 */
function showErrorNotification(tabId, message) {
  chrome.scripting.executeScript({
    target: { tabId: tabId },
    func: (msg) => {
      const banner = document.createElement('div');
      banner.id = 'capture-error-banner';
      banner.textContent = msg;
      banner.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%;
        background-color: #D32F2F; color: white; text-align: center;
        padding: 16px; z-index: 2147483647; font-family: sans-serif;
        font-size: 16px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        transform: translateY(-100%); animation: slideDown 0.5s ease forwards;
      `;
      
      const keyframes = document.createElement('style');
      keyframes.innerHTML = `
        @keyframes slideDown {
            to { transform: translateY(0); }
        }
      `;
      document.head.appendChild(keyframes);
      document.body.appendChild(banner);

      // Remove the banner after 4 seconds
      setTimeout(() => {
        banner.style.transition = 'opacity 0.5s ease';
        banner.style.opacity = '0';
        setTimeout(() => {
          banner.remove();
          keyframes.remove();
        }, 500);
      }, 4000);
    },
    args: [message]
  });
}

/**
 * Fetches an answer from the Azure OpenAI service.
 * @param {string} question - The user's question.
 * @param {string} base64Image - The data URL of the annotated screenshot.
 * @returns {Promise<string>} A promise that resolves with the AI's answer.
 */
async function getAnswerFromOpenAI(question, base64Image) {
  // Retrieve the user's saved API key from storage.
  const { apiKey } = await chrome.storage.local.get("apiKey");
  if (!apiKey) {
    throw new Error("API key is not set. Please set it in the extension popup.");
  }

  // Construct the full URL for the Azure OpenAI endpoint.
  const apiURL = `${AZURE_API_BASE}/openai/deployments/${AZURE_MODEL_DEPLOYMENT}/chat/completions?api-version=${AZURE_API_VERSION}`;

  // Create the payload for the API request, including the text and image.
  const payload = {
    messages: [
      // --- NEW: System message to instruct the AI ---
      {
        role: "system",
        content: "You're a friendly and eager assistant who loves helping! Keep answers clear and brief. For image questions, focus only on the red-marked areas to give relevant help."
      },
      {
        role: "user",
        content: [
          { type: "text", text: question },
          { type: "image_url", image_url: { "url": base64Image } },
        ],
      },
    ],
    max_tokens: 250, // Increased for potentially complex responses
  };

  // Make the API call using the fetch API.
  const response = await fetch(apiURL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": apiKey, // Azure uses the 'api-key' header.
    },
    body: JSON.stringify(payload),
  });

  // Handle non-successful responses.
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API Error: ${response.status} - ${errorText}`);
  }

  const data = await response.json();

  // Extract the message content from the response.
  if (data.choices && data.choices[0] && data.choices[0].message) {
    return data.choices[0].message.content.trim();
  } else {
    // Handle cases where the response format is unexpected.
    throw new Error("Invalid response format from the AI service.");
  }
}

// // A minimal background.js for debugging purposes.
// chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
//   if (request.action === "getAnswer") {
//     const sampleLatexResponse = `The formula for the circumference of a circle is:

// $$
// C = 2\\pi r
// $$

// where $C$ is the circumference and $r$ is the radius of the circle.

// Alternatively, if you know the diameter $d$:

// $$
// C = \\pi d
// $$`;

//     sendResponse({ status: "success", answer: sampleLatexResponse });
//   }
//   // Required to keep the message channel open for async response
//   return true; 
// });

// // Listener for when the user clicks the extension's icon
// chrome.action.onClicked.addListener((tab) => {
//   chrome.scripting.executeScript({
//     target: { tabId: tab.id },
//     function: () => {
//       // Take a screenshot
//       chrome.runtime.sendMessage({ action: "captureScreenshot" });
//     }
//   });
// });

// // Listener to handle the screenshot capture message from the content script
// chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
//   if (request.action === "captureScreenshot") {
//     chrome.tabs.captureVisibleTab(null, { format: "jpeg", quality: 90 }, (screenshotUrl) => {
//       // Send the screenshot to the content script to initialize the annotator
//       chrome.tabs.sendMessage(sender.tab.id, { action: "initAnnotator", screenshotUrl: screenshotUrl });
//     });
//     return true; // Keep the message channel open
//   }
// });