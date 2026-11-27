# Security

## What the extension does and does not do

- No network requests and no telemetry.
- It never reads the contents of your files. Work reactions only use events and counts: a save happened, or the number of error diagnostics changed.
- The only file it ever reads is a pets file you pick yourself in **Import Pets**. Its contents are validated field by field.
- The webview runs under a strict Content Security Policy:
  - `default-src 'none'`;
  - a single script, allowed by nonce;
  - styles and images only from the extension (plus `data:` and `blob:` images);
  - no `eval`.
- Every message between the editor and the webview is validated on arrival.
- No runtime dependencies.

## Reporting a vulnerability

Please don't open a public issue. Use GitHub's private vulnerability reporting ("Report a vulnerability" under the Security tab), or the contact address on the Marketplace publisher page. You'll get an answer within a week.

## Known advisories in development tools

`npm audit` reports advisories in packages used only by the test runner (mocha's dependencies). They are never packaged into the extension.
