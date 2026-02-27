(() => {
  // --- UI Themes for Light & Dark Mode ---
  const themes = {
    dark: {
      mainText: '#ffffff',
      containerBorder: 'rgba(255, 255, 255, 0.15)',
      headerBg: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0))',
      headerBorder: 'rgba(255, 255, 255, 0.1)',
      previewBg: 'rgba(0, 0, 0, 0.2)',
      inputBg: 'rgba(0, 0, 0, 0.25)',
      buttonBg: 'rgba(255, 255, 255, 0.15)',
      buttonBorder: 'rgba(255, 255, 255, 0.2)',
      buttonHoverBg: 'rgba(255, 255, 255, 0.25)',
      closeBtnBg: 'rgba(255, 255, 255, 0.1)',
      closeBtnHoverBg: 'rgba(255, 255, 255, 0.2)',
      userBubbleBg: 'rgba(80, 120, 255, 0.5)',
      userBubbleBorder: 'rgba(80, 120, 255, 0.7)',
      aiBubbleBg: 'rgba(255, 255, 255, 0.15)',
      aiBubbleBorder: 'rgba(255, 255, 255, 0.2)',
      scrollbarThumb: 'rgba(255, 255, 255, 0.3)'
    },
    light: {
      mainText: '#000000',
      containerBorder: 'rgba(0, 0, 0, 0.2)',
      headerBg: 'linear-gradient(135deg, rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0))',
      headerBorder: 'rgba(0, 0, 0, 0.1)',
      previewBg: 'rgba(255, 255, 255, 0.2)',
      inputBg: 'rgba(255, 255, 255, 0.3)',
      buttonBg: 'rgba(0, 0, 0, 0.08)',
      buttonBorder: 'rgba(0, 0, 0, 0.15)',
      buttonHoverBg: 'rgba(0, 0, 0, 0.15)',
      closeBtnBg: 'rgba(0, 0, 0, 0.08)',
      closeBtnHoverBg: 'rgba(0, 0, 0, 0.15)',
      userBubbleBg: 'rgba(0, 100, 255, 0.4)',
      userBubbleBorder: 'rgba(0, 100, 255, 0.5)',
      aiBubbleBg: 'rgba(0, 0, 0, 0.05)',
      aiBubbleBorder: 'rgba(0, 0, 0, 0.1)',
      scrollbarThumb: 'rgba(0, 0, 0, 0.3)'
    }
  };
  
  // --- Global state for the script ---
  let canvas, ctx, drawing = false;

  // --- Main listener for messages from the background script ---
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "initAnnotator") {
      cleanup();
      init(request.screenshotUrl);
      sendResponse({ status: "annotator initialized" });
    }
    return true;
  });

  function init(screenshotUrl) {
    const container = document.createElement('div');
    container.id = 'annotator-container';
    container.style.cssText = `position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 99999999; cursor: crosshair;`;
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');
    container.appendChild(canvas);
    const image = new Image();
    image.onload = () => {
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      ctx.drawImage(image, 0, 0);
    };
    image.src = screenshotUrl;
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `position: fixed; top: 10px; right: 10px; z-index: 100000000;`;
    const theme = themes[detectColorScheme()];
    const submitButton = createStyledButton('Confirm Annotation', theme);
    submitButton.onclick = submitAnnotation;
    buttonContainer.appendChild(submitButton);
    container.appendChild(buttonContainer);
    document.body.appendChild(container);
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mousemove', draw);
  }

  function startDrawing(e) {
    drawing = true;
    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    ctx.moveTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
  }

  function stopDrawing() { 
    drawing = false; 
    ctx.closePath(); 
  }

  function draw(e) {
    if (!drawing) return;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'red';
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    ctx.lineTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
    ctx.stroke();
  }

  function submitAnnotation() {
    const dataUrl = canvas.toDataURL('image/jpeg');
    cleanupAnnotationUI();
    createChatInterface(dataUrl);
  }

  function createChatInterface(annotatedImageUrl) {
    const theme = themes[detectColorScheme()];
    const styleSheet = document.createElement("style");
    styleSheet.id = 'ai-chat-styles';
    styleSheet.innerHTML = `
      #ai-chat-container strong, #ai-chat-container b { font-weight: bold !important; }
      #ai-chat-container .katex { color: ${theme.mainText} !important; }
      #ai-chat-container .katex-display { color: ${theme.mainText} !important; }
      #ai-chat-container p { margin: 0 0 10px 0; &:last-child { margin-bottom: 0; } }
      #ai-chat-container *::-webkit-scrollbar { width: 8px; }
      #ai-chat-container *::-webkit-scrollbar-track { background: transparent; }
      #ai-chat-container *::-webkit-scrollbar-thumb { background-color: ${theme.scrollbarThumb}; border-radius: 10px; border: 2px solid transparent; background-clip: content-box; }
      @keyframes fadeIn { to { transform: scale(1); opacity: 1; } }
      .chat-close-btn::before, .chat-close-btn::after { content: ''; position: absolute; top: 50%; left: 50%; width: 16px; height: 1.5px; background-color: ${theme.mainText}; border-radius: 2px; transition: transform 0.3s ease; }
      .chat-close-btn::before { transform: translate(-50%, -50%) rotate(45deg); }
      .chat-close-btn::after { transform: translate(-50%, -50%) rotate(-45deg); }
      .chat-close-btn:hover::before, .chat-close-btn:hover::after { transform: translate(-50%, -50%) rotate(180deg); }
    `;
    document.head.appendChild(styleSheet);

    const chatContainer = document.createElement('div');
    chatContainer.id = 'ai-chat-container';
    chatContainer.style.cssText = `
      position: fixed; top: 20px; right: 20px; width: 380px; height: 600px; max-height: 90vh; z-index: 100000000;
      display: flex; flex-direction: column; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: ${theme.mainText}; background: transparent; backdrop-filter: blur(45px); -webkit-backdrop-filter: blur(45px);
      border-radius: 20px; border: 1.5px solid ${theme.containerBorder}; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3);
      transform: scale(0.95); opacity: 0; animation: fadeIn 0.3s ease forwards; overflow: hidden;
    `;

    const header = document.createElement('div');
    header.style.cssText = `padding: 0 16px; height: 50px; flex-shrink: 0; font-weight: 600; font-size: 16px; display: flex; justify-content: space-between; align-items: center; cursor: move; border-bottom: 1.5px solid ${theme.headerBorder}; background: ${theme.headerBg};`;
    header.textContent = 'AI Assistant';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'chat-close-btn';
    closeBtn.style.cssText = `width: 28px; height: 28px; border: none; background: ${theme.closeBtnBg}; border-radius: 50%; cursor: pointer; position: relative; transition: background 0.2s ease;`;
    closeBtn.onmouseover = () => closeBtn.style.background = theme.closeBtnHoverBg;
    closeBtn.onmouseout = () => closeBtn.style.background = theme.closeBtnBg;
    closeBtn.onclick = cleanup;
    header.appendChild(closeBtn);
    chatContainer.appendChild(header);

    let isDragging = false, offsetX, offsetY;
    header.addEventListener('mousedown', (e) => { isDragging = true; offsetX = e.clientX - chatContainer.offsetLeft; offsetY = e.clientY - chatContainer.offsetTop; e.preventDefault(); });
    document.addEventListener('mousemove', (e) => { if (!isDragging) return; chatContainer.style.left = `${e.clientX - offsetX}px`; chatContainer.style.top = `${e.clientY - offsetY}px`; });
    document.addEventListener('mouseup', () => { isDragging = false; });

    const previewContainer = document.createElement('div');
    previewContainer.style.cssText = `padding: 10px; background: ${theme.previewBg}; flex-shrink: 0;`;
    const previewImage = document.createElement('img');
    previewImage.src = annotatedImageUrl;
    previewImage.style.cssText = `width: 100%; height: auto; max-height: 160px; object-fit: contain; display: block;`;
    previewContainer.appendChild(previewImage);
    chatContainer.appendChild(previewContainer);

    const messagesContainer = document.createElement('div');
    messagesContainer.style.cssText = `flex-grow: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 12px;`;
    chatContainer.appendChild(messagesContainer);

    const inputContainer = document.createElement('div');
    inputContainer.style.cssText = `display: flex; gap: 8px; padding: 12px; flex-shrink: 0; border-top: 1.5px solid ${theme.headerBorder};`;

    const inputField = document.createElement('input');
    inputField.type = 'text';
    inputField.style.cssText = `flex: 1; padding: 12px; border: none; border-radius: 10px; background: ${theme.inputBg}; color: ${theme.mainText}; outline: none; font-size: 14px;`;
    const sendButton = createStyledButton('Send', theme);
    
    inputField.placeholder = 'Loading libraries...';
    sendButton.disabled = true;
    sendButton.textContent = '...';

    Promise.all([loadKaTeX(), loadShowdown()])
      .then(() => {
        console.log('Rendering libraries loaded successfully.');
        inputField.placeholder = 'Ask about the image...';
        sendButton.disabled = false;
        sendButton.textContent = 'Send';
      })
      .catch(error => {
        console.error('Failed to load required libraries:', error);
        addMessage('Error: Failed to load rendering libraries.', 'Error');
        inputField.placeholder = 'Ask about the image...';
        sendButton.disabled = false;
        sendButton.textContent = 'Send';
      });

    inputField.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !sendButton.disabled) sendMessage(); });
    sendButton.onclick = sendMessage;
    inputContainer.appendChild(inputField);
    inputContainer.appendChild(sendButton);
    chatContainer.appendChild(inputContainer);
    document.body.appendChild(chatContainer);
    
    async function sendMessage() {
      const question = inputField.value.trim();
      if (!question) return;
      addMessage(question, 'You');
      inputField.value = '';
      sendButton.disabled = true; sendButton.textContent = '...';
      try {
        const response = await chrome.runtime.sendMessage({ action: 'getAnswer', question: question, annotatedImageUrl: annotatedImageUrl });
        addMessage(response.status === 'success' ? response.answer : `Error: ${response.message}`, response.status === 'success' ? 'AI' : 'Error');
      } catch (error) {
        addMessage(`Communication Error: ${error.message}`, 'Error');
      } finally {
        sendButton.disabled = false; sendButton.textContent = 'Send';
      }
    }
    
    function addMessage(text, sender) {
      const msgWrapper = document.createElement('div');
      msgWrapper.style.cssText = `display: flex; justify-content: ${sender === 'You' ? 'flex-end' : 'flex-start'};`;
      const msgElement = document.createElement('div');
      msgElement.style.cssText = `padding: 10px 14px; border-radius: 16px; background: ${sender === 'You' ? theme.userBubbleBg : theme.aiBubbleBg}; border: 1px solid ${sender === 'You' ? theme.userBubbleBorder : theme.aiBubbleBorder}; max-width: 80%; word-wrap: break-word; line-height: 1.5; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transform: scale(0.8); opacity: 0; animation: fadeIn 0.3s ease forwards;`;
      
      let processedText = text;
    
      // For AI messages, ALWAYS use the Showdown converter.
      // For other messages, just escape the text and use CSS for line breaks.
      if (sender === 'AI' && window.showdown) {
          const converter = new showdown.Converter({
            noHeaderId: true,
            simplifiedAutoLink: true,
            literalMidWordUnderscores: true,
            literalMidWordAsterisks: true
          });
          processedText = converter.makeHtml(text);
      } else {
        // Basic escaping for user messages or if showdown fails to load.
        processedText = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        msgElement.style.whiteSpace = "pre-wrap"; // Use CSS to handle newlines
      }
    
      msgElement.innerHTML = processedText;
      
      if (sender === 'AI' && window.renderMathInElement) {
        setTimeout(() => {
            try {
                renderMathInElement(msgElement, {
                  delimiters: [
                    { left: '$$', right: '$$', display: true },
                    { left: '$', right: '$', display: false },
                    { left: '\\(', right: '\\)', display: false },
                    { left: '\\[', right: '\\]', display: true }
                  ],
                  ignoredTags: [],
                  throwOnError: true
                });
            } catch (e) {
                console.error("KaTeX threw an error:", e);
            }
        }, 100);
      }
    
      msgWrapper.appendChild(msgElement);
      messagesContainer.appendChild(msgWrapper);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }

  function cleanupAnnotationUI() {
    const container = document.getElementById('annotator-container');
    if (container) container.remove();
  }

  function cleanup() {
    cleanupAnnotationUI();
    const chatContainer = document.getElementById('ai-chat-container');
    if (chatContainer) chatContainer.remove();
    const styleSheet = document.getElementById('ai-chat-styles');
    if (styleSheet) styleSheet.remove();
    const katexCSS = document.getElementById('katex-css');
    if (katexCSS) katexCSS.remove();
    const katexJS = document.getElementById('katex-js');
    if (katexJS) katexJS.remove();
    const katexAutoRender = document.getElementById('katex-auto-render');
    if (katexAutoRender) katexAutoRender.remove();
    const showdownJS = document.getElementById('showdown-js');
    if (showdownJS) showdownJS.remove();
  }

  function createStyledButton(text, theme) {
    const button = document.createElement('button');
    button.textContent = text;
    styleButton(button, theme);
    return button;
  }

  function styleButton(button, theme) {
    button.style.cssText = `background: ${theme.buttonBg}; border: 1px solid ${theme.buttonBorder}; color: ${theme.mainText}; padding: 12px 18px; cursor: pointer; border-radius: 10px; font-size: 14px; font-weight: 600; backdrop-filter: blur(10px); transition: background 0.2s ease, transform 0.1s ease;`;
    button.onmouseover = () => button.style.background = theme.buttonHoverBg;
    button.onmouseout = () => button.style.background = theme.buttonBg;
    button.onmousedown = () => button.style.transform = 'scale(0.96)';
    button.onmouseup = () => button.style.transform = 'scale(1)';
  }

  function loadScript(id, url) {
    return new Promise((resolve, reject) => {
      if (document.getElementById(id)) return resolve();
      const script = document.createElement('script');
      script.id = id;
      script.src = url;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load script: ${url}`));
      document.head.appendChild(script);
    });
  }

  function loadKaTeX() {
    return new Promise(async (resolve, reject) => {
      try {
        if (!document.getElementById('katex-css')) {
          const css = document.createElement('link');
          css.id = 'katex-css'; css.rel = 'stylesheet'; css.href = chrome.runtime.getURL('libs/katex.min.css');
          document.head.appendChild(css);
        }
        await loadScript('katex-js', chrome.runtime.getURL('libs/katex.min.js'));
        await loadScript('katex-auto-render', chrome.runtime.getURL('libs/auto-render.min.js'));
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }

  function loadShowdown() {
    return loadScript('showdown-js', chrome.runtime.getURL('libs/showdown.min.js'));
  }

  function detectColorScheme() {
    try {
      const bgColor = window.getComputedStyle(document.body).backgroundColor;
      if (!bgColor || bgColor === 'rgba(0, 0, 0, 0)') return 'light';
      const rgb = bgColor.match(/\d+/g);
      if (!rgb || rgb.length < 3) return 'light';
      const [r, g, b] = rgb.map(Number);
      const brightness = ((r * 299) + (g * 587) + (b * 114)) / 1000;
      return brightness > 128 ? 'light' : 'dark';
    } catch (error) {
      return 'light';
    }
  }
})();