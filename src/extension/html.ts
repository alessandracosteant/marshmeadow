import * as vscode from "vscode";

/** 32 random characters from crypto; a fresh nonce for every page load. */
export function makeNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/[+/=]/g, "");
}

/**
 * The CSP allows nothing by default; the only script is ours, with a nonce;
 * styles and images only from the extension (plus data:/blob: images).
 */
export function contentSecurityPolicy(cspSource: string, nonce: string): string {
  return [
    "default-src 'none'",
    `img-src ${cspSource} data: blob:`,
    `style-src ${cspSource}`,
    `script-src 'nonce-${nonce}'`,
  ].join("; ");
}

export interface PageStrings { stage: string; empty: string }

const escapeHtml = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

export function webviewHtml(webview: vscode.Webview, scriptUri: vscode.Uri, styleUri: vscode.Uri, text: PageStrings): string {
  const nonce = makeNonce();
  return `<!DOCTYPE html>
<html lang="${escapeHtml(vscode.env.language)}">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(webview.cspSource, nonce)}">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${styleUri.toString()}">
<title>Marshmeadow</title>
</head>
<body>
<canvas id="stage" role="img" aria-label="${escapeHtml(text.stage)}"></canvas>
<div id="bubble" class="bubble" hidden></div>
<p id="empty" class="empty" hidden>${escapeHtml(text.empty)}</p>
<p id="hint" class="hint" hidden></p>
<div id="live" class="visually-hidden" aria-live="polite"></div>
<script nonce="${nonce}" src="${scriptUri.toString()}"></script>
</body>
</html>`;
}
