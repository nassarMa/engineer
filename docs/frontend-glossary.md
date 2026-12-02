# Front-end experience glossary

What each term means, an example from the Ember burger site, and where the
engineer brain holds the knowledge for it. Use it to find the right skill fast.

| Term | Meaning | Example in Ember | Where it lives |
|------|---------|------------------|----------------|
| UI, user interface | Everything the user sees and controls | Buttons, ingredient tiles, price labels | `frontend-ui-engineering`, `design-system`, `web-design-guidelines` |
| UX, user experience | How easy and enjoyable the product is to use | Building a burger without confusion | `ux-interaction-design`, `interview-me` for finding the real job |
| Interaction design | How the interface responds to actions | Selecting bacon makes bacon appear | `ux-interaction-design` (which interactions), `product-configurator` (state-driven visuals) |
| Micro-interaction | A small visual response to one action | The add button swaps to a check and the cart badge pops | `motion-design` (micro-interactions section) |
| Motion design | How objects animate and transition | Cheese drops onto the patty and settles | `motion-design` decides, `gsap-core`, `gsap-timeline`, `gsap-react` implement |
| Scroll-driven animation | Animation tied to scroll progress | Page background tweens to cream as the menu scrolls in | `motion-design`, `gsap-scrolltrigger` |
| Parallax | Layers moving at different rates | Hero burger drifts slower than the headline | `motion-design`, `gsap-scrolltrigger`, `gsap-performance` |
| Product configurator | An interface for customizing a product | Build Your Burger | `product-configurator` |
| Layered rendering | Composing a visual from independent parts | Bun, patty, cheese, vegetables as separate photographic layers | `product-configurator` (band pipeline and layout rule), `asset-direction-and-images` |
| Real-time preview | Showing changes immediately | The burger updates with every topping | `product-configurator`, `motion-design` |
| State management | Keeping track of selections | Extra cheese selected, bacon removed, one config for visual, price and cart | `product-configurator` (one state, three readers), `frontend-ui-engineering`, `vercel-react-best-practices` |
| Design system | Consistent colors, type, spacing, components | The same Ember tokens on every page | `design-system`, `frontend-design` for the direction it encodes |
| Responsive design | Layout adapts to screens | Desktop and phone burger builders | `frontend-ui-engineering`, `ux-interaction-design` (mobile ergonomics), `web-design-guidelines` |
| Performance optimization | Keeping it fast and smooth | Transform-only animations that hold 60 fps on phones | `performance-optimization`, `gsap-performance`, `asset-direction-and-images` (image loading), `web-performance-auditor` |
| Acceptance criteria | Conditions required for completion | Correct visual, price and cart after every change | `spec-driven-development`, `planning-and-task-breakdown`, `constraint-driven-development`, `.claude/references/definition-of-done.md`, Stage E in `product-configurator` |

Verification for all of the above: `visual-qa-playwright`.
