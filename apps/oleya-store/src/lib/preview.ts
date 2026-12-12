// Preview mode: one self-contained page with hash routes (#/he/p/<slug>), so the
// store can be opened from any folder or sub-path (a private preview link, a
// zip) without a web server. The real build keeps normal per-page routes.
export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";
