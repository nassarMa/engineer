# Oleya Studio store (demo)

Catalog site for Oleya Studio's 3D-printed home pieces, in Hebrew and Arabic.
Customers pick a product, a colour and a quantity, fill a short form, and the
order goes to the shop as a WhatsApp message. No payment and no backend yet:
see `docs/designs/2026-12-12-oleya-store.md`.

```bash
pnpm install
pnpm dev        # http://localhost:3200
pnpm run ci     # typecheck, lint, tests, static build into out/
pnpm preview    # single-page preview in preview/ (opens with no server)
```

- Products and prices: `src/lib/catalog.ts` (prices in agorot).
- Order number: `NEXT_PUBLIC_WHATSAPP_NUMBER` in international format
  (972...). Without it the site shows the message instead of opening WhatsApp.
- The product drawings are placeholders until real photos exist; prices are
  examples.
