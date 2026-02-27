# AI Screenshot Assistant Chrome Extension

AI Screenshot Assistant is a Chrome Extension that captures a screenshot of the current web page, allows you to annotate it, and then uses the OpenAI Vision API to answer questions about the annotated image.

## Installation

1. Clone or download this repository to your local machine.
2. Open the Chrome browser, and navigate to `chrome://extensions/`.
3. Enable "Developer mode" by toggling the switch in the top right corner of the page.
4. Click the "Load unpacked" button and select the folder containing the extension files.

The extension should now be installed and visible in your Chrome toolbar.

## Features

- **Screenshot & Annotate**: Instantly capture the visible part of any webpage and draw on it to highlight areas of interest.
- **Visual Q&A**: Ask questions about the content of your annotated screenshot. The AI understands both your question and the image context.
- **Powered by OpenAI Vision**: Leverages the advanced capabilities of OpenAI's GPT-4 Vision model to provide accurate and relevant answers.
- **Easy-to-use Interface**: A simple popup guides you through capturing, annotating, and asking questions.
- **Secure API Key Storage**: Your OpenAI API key is saved securely in your browser's local storage and is only required once.
- **Privacy-focused**: The extension only sends the annotated image and your question to the OpenAI API. No other data is transmitted.

## Usage

1. Click the AI Screenshot Assistant icon in the Chrome toolbar to open the popup.
2. If you haven't already, sign up for an API key from [OpenAI](https://platform.openai.com/account/api-keys). Make sure your account has access to the Vision models and has billing set up.
3. Enter your OpenAI API key in the "API Key" field. The key will be saved automatically for future use.
4. Click the **"Capture & Annotate"** button. The popup will close, and an annotation canvas will appear over the webpage.
5. Use your mouse to draw on the screenshot. A simple red line will be drawn.
6. Once you are done annotating, click the **"Submit"** button on the top right of the page. To start over, click "Cancel".
7. After submitting, open the popup again. It will now show a preview of your annotated image and a section to ask your question.
8. Enter your question in the "Enter your question" field and click the **"Ask"** button.
9. The AI's answer will appear in the "Response" box below.

## Troubleshooting

If you encounter any issues, please check the following:

1. Make sure your OpenAI API key is valid, has enough credits, and is enabled for Vision models.
2. Check the Chrome developer console for any error messages. You can do this by right-clicking the extension icon, selecting "Inspect popup," and opening the "Console" tab.
3. Some websites have strict Content Security Policies (CSPs) that might prevent the annotation script from running correctly.

If you still face issues, please open an issue in this GitHub repository with a detailed description of the problem.

## License

This project is licensed under the MIT License.