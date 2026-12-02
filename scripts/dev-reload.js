// background/dev-reload.js
const RELOAD_URL = "http://localhost:35729/reload";
let source;

function connect() {
  if (source) source.close();
  source = new EventSource(RELOAD_URL);

  source.onmessage = (event) => {
    if (event.data === "reload") {
      source.close();
      chrome.runtime.reload();
    }
  };

  source.onerror = () => {
    source.close();
    setTimeout(connect, 1000);
  };
}

connect();