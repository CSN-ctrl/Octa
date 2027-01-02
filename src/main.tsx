import { createRoot } from "react-dom/client";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/400-italic.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/great-vibes/400.css";
import App from "./App.tsx";
import "./index.css";
import { purgeWalletPrivateKeysFromBrowserStorage } from "./lib/wallet-private-key-cleanup";
import { initSentry } from "./lib/sentry";
import {
  clearStaleSupabaseSession,
  isStaleSupabaseRefreshError,
} from "./lib/supabase-auth-recovery";

purgeWalletPrivateKeysFromBrowserStorage();

// Initialize Sentry error tracking
const sentry = initSentry();
// IndexedDB removed - using Supabase only

// Suppress SES lockdown console messages (informational messages from WalletConnect's security system)
// These messages indicate SES is removing experimental/non-standard JavaScript intrinsics for security
// NOTE: We do NOT filter console.error to ensure actual errors are visible
if (typeof console !== "undefined") {
  const originalLog = console.log;
  const originalInfo = console.info;
  const originalWarn = console.warn;
  const originalDebug = console.debug;

  const isSESMessage = (message: string): boolean => {
    const m = message.trim();
    return (
      message.includes("SES Removing unpermitted intrinsics") ||
      message.includes("Removing unpermitted intrinsics") ||
      message.includes("Removing intrinsics.") ||
      message.includes("Removing intrinsics.%MapPrototype%") ||
      message.includes("Removing intrinsics.%WeakMapPrototype%") ||
      message.includes("Removing intrinsics.%DatePrototype%") ||
      message.includes("lockdown-install.js") ||
      message.includes("inpage.js") ||
      (message.includes("getOrInsert") && message.includes("Removing")) ||
      (message.includes("getOrInsertComputed") && message.includes("Removing")) ||
      (message.includes("toTemporalInstant") && message.includes("Removing")) ||
      // Indented continuation lines from SES (leading whitespace)
      (/^\s*Removing intrinsics\./.test(m) && message.includes("intrinsics.%"))
    );
  };
  
  const isCSPWarning = (message: string): boolean => {
    const msg = message.toLowerCase();
    return (
      msg.includes("content-security-policy") &&
      (msg.includes("blocked") || msg.includes("violates") || msg.includes("directive")) &&
      (msg.includes("default-src 'none'") || 
       msg.includes("script-src-elem") || 
       msg.includes("img-src") ||
       msg.includes("inpage.js") ||
       msg.includes("sandbox eval code") ||
       msg.includes("favicon.ico") ||
       msg.includes("consider using a hash") ||
       msg.includes("consider using a nonce"))
    );
  };

  /** Firefox / Cloudflare noise (WebSocket context) — not actionable in app code */
  const isHarmlessCookieNoise = (message: string): boolean => {
    const msg = message.toLowerCase();
    return (
      (msg.includes("__cf_bm") && (msg.includes("rejected") || msg.includes("invalid domain"))) ||
      (msg.includes("cookie") && msg.includes("invalid domain") && msg.includes("websocket"))
    );
  };

  /** Firefox third-party partitioning + Vercel Live iframe — browser privacy UX, not app bugs */
  const isBrowserPrivacyNoise = (message: string): boolean => {
    const msg = message.toLowerCase();
    return (
      (msg.includes("partitioned cookie") && msg.includes("storage access")) ||
      msg.includes("dynamic state partitioning") ||
      (msg.includes("vercel.live") &&
        (msg.includes("feedback") || msg.includes("_next-live") || msg.includes("third-party")))
    );
  };

  const shouldSuppressNoise = (message: string): boolean =>
    isSESMessage(message) ||
    isCSPWarning(message) ||
    isBrowserExtensionError(message) ||
    isHarmlessCookieNoise(message) ||
    isBrowserPrivacyNoise(message);

  const isBrowserExtensionError = (message: string): boolean => {
    const msg = message.toLowerCase();
    return (
      msg.includes("cannot redefine property: ethereum") ||
      msg.includes("cannot redefine property") && msg.includes("ethereum") ||
      msg.includes("evmask") ||
      (msg.includes("defineproperty") && msg.includes("ethereum"))
    );
  };
  
  // Suppress browser extension errors (like MetaMask trying to redefine ethereum)
  // This needs to be set up before any extensions try to inject
  const originalError = console.error;
  const originalDefineProperty = Object.defineProperty;
  
  // Wrap Object.defineProperty to catch ethereum property redefinition attempts
  // This must happen before extensions load
  try {
    Object.defineProperty = function(obj: any, prop: string | symbol, descriptor: PropertyDescriptor) {
      // Suppress ethereum property redefinition on window object
      if (prop === 'ethereum' && obj === window && window.ethereum) {
        // Silently ignore - extension is trying to inject but property already exists
        try {
          return originalDefineProperty.call(Object, obj, prop, descriptor);
        } catch (e: any) {
          // If redefinition fails (which is expected), just return the object
          if (e.message?.includes('Cannot redefine property')) {
            return obj;
          }
          throw e;
        }
      }
      return originalDefineProperty.call(Object, obj, prop, descriptor);
    } as typeof Object.defineProperty;
  } catch (e) {
    // If we can't override, just suppress console errors
  }
  
  // Also suppress the error in console.error
  console.error = (...args: any[]) => {
    const message = String(args.join(" "));
    if (!isBrowserExtensionError(message)) {
      originalError.apply(console, args);
    }
  };
  
  // Suppress uncaught errors for ethereum property
  window.addEventListener('error', (event) => {
    if (event.message?.includes('Cannot redefine property: ethereum') || 
        event.message?.includes('defineProperty') && event.message?.includes('ethereum')) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    }
  }, true);

  console.log = (...args: any[]) => {
    const message = String(args.join(" "));
    if (!shouldSuppressNoise(message)) {
      originalLog.apply(console, args);
    }
  };

  console.info = (...args: any[]) => {
    const message = String(args.join(" "));
    if (!shouldSuppressNoise(message)) {
      originalInfo.apply(console, args);
    }
  };

  console.warn = (...args: any[]) => {
    const message = String(args.join(" "));
    if (!shouldSuppressNoise(message)) {
      originalWarn.apply(console, args);
    }
  };

  console.debug = (...args: any[]) => {
    const message = String(args.join(" "));
    if (!shouldSuppressNoise(message)) {
      originalDebug.apply(console, args);
    }
  };
}

// Global error handlers for uncaught errors and promise rejections
const CHUNK_RECOVERY_FLAG = "octa_chunk_reload_once";

const isChunkLoadError = (value: unknown): boolean => {
  const msg = value instanceof Error ? value.message : String(value ?? "");
  const lower = msg.toLowerCase();
  return (
    lower.includes("error loading dynamically imported module") ||
    lower.includes("failed to fetch dynamically imported module") ||
    lower.includes("chunkloaderror") ||
    lower.includes("/assets/") && lower.includes(".js")
  );
};

const recoverFromStaleChunk = (): boolean => {
  try {
    if (sessionStorage.getItem(CHUNK_RECOVERY_FLAG) === "1") {
      sessionStorage.removeItem(CHUNK_RECOVERY_FLAG);
      return false;
    }
    sessionStorage.setItem(CHUNK_RECOVERY_FLAG, "1");
  } catch {
    return false;
  }
  window.location.reload();
  return true;
};

window.addEventListener("vite:preloadError", (event) => {
  const preloadErrorEvent = event as Event & { payload?: unknown };
  if (isChunkLoadError(preloadErrorEvent.payload) && recoverFromStaleChunk()) {
    event.preventDefault();
  }
});

window.addEventListener('error', (event) => {
  // Don't suppress errors we've already handled
  if (event.message?.includes('Cannot redefine property: ethereum')) {
    return; // Already handled above
  }
  
  console.error('Uncaught error:', {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    error: event.error,
    stack: event.error?.stack,
  });
  
  // Log to error tracking service
  sentry.captureException(event.error || new Error(event.message), {
    tags: {
      type: 'uncaught_error',
    },
  });
});

const isBenignRuntimeNoise = (reason: unknown): boolean => {
  const msg = (reason instanceof Error ? reason.message : String(reason ?? "")).toLowerCase();
  return (
    isStaleSupabaseRefreshError(reason) ||
    msg.includes("filter not found") ||
    msg.includes("eth_getfilterchanges")
  );
};

window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event.reason) && recoverFromStaleChunk()) {
    event.preventDefault();
    return;
  }

  if (isBenignRuntimeNoise(event.reason)) {
    event.preventDefault();
    if (isStaleSupabaseRefreshError(event.reason)) {
      void clearStaleSupabaseSession();
    }
    return;
  }

  console.error('Unhandled promise rejection:', {
    reason: event.reason,
    promise: event.promise,
  });
  
  // Log to error tracking service
  sentry.captureException(
    event.reason instanceof Error ? event.reason : new Error(String(event.reason)),
    {
      tags: {
        type: 'unhandled_promise_rejection',
      },
    }
  );
  
  // Prevent default browser behavior (console error)
  // event.preventDefault();
});

// Ensure root element exists before rendering
const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element not found. Make sure index.html has a <div id='root'></div> element.");
}

// Render app (IndexedDB removed - using Supabase only)
try {
  createRoot(rootElement).render(<App />);
} catch (error) {
  console.error("Failed to render app:", error);
  rootElement.innerHTML = `
    <div style="display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; text-align: center; font-family: system-ui, sans-serif; background: #1a1a1a; color: #fff;">
      <div>
        <h1 style="font-size: 24px; margin-bottom: 16px; color: #ef4444;">Failed to load application</h1>
        <p style="margin-bottom: 16px; color: #999;">${error instanceof Error ? error.message : "Unknown error"}</p>
        <button onclick="window.location.reload()" style="padding: 8px 16px; background: #6366f1; color: white; border: none; border-radius: 6px; cursor: pointer;">
          Reload Page
        </button>
        ${error instanceof Error && error.stack ? `
          <details style="margin-top: 20px; text-align: left;">
            <summary style="cursor: pointer; color: #999;">Error Details</summary>
            <pre style="background: #2a2a2a; padding: 12px; border-radius: 4px; overflow: auto; margin-top: 8px; font-size: 12px;">${error.stack}</pre>
          </details>
        ` : ''}
      </div>
    </div>
  `;
  throw error;
}
