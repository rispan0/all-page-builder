# Daisy Bakehouse page: plan

## Please read first
This builder **cannot run React, JSX or Next.js files**. Your five files cannot be copied in as they are, and there is no `app/page.tsx`.

What I can do is rebuild them as native page sections (HTML, CSS and JavaScript) with the same look, text, colors, fonts, photo and video links, animations and interactions. The code will be different; the page should not be.

**Approve** = build it that way. **Deny** = stop, and use the files in a React/Next.js project instead.

## What gets built (in this order)
| Part | From your file | What it does |
|---|---|---|
| Header | Header Daisy (navbar) | Floating cream glass bar, 4 links, cart with count, "Order a box", mobile menu |
| 1. Hero | Header Daisy (video) | Video scrubbed by scrolling, 11 step tags, product card with quantity, progress bar |
| 2. Cookies | Products Showcase | 6 cookies, filter tabs, Add to cart |
| 3. Gift boxes | Offer | Box size, ribbon color, live gift note, price |
| 4. Reviews | Testimonial | Score and two moving rows that pause on hover |
| Footer (as the last section) | Footer | Email signup with check, link columns, visit info |

The footer is built as a section because the site footer cannot run the signup form. The page keeps your five parts only; I add no extra sections.

## How it is rebuilt
- Desktop keeps your 1600px design, scaled to the screen width. Phones get your mobile layout.
- Colors and the Young Serif and Outfit fonts are locked to your values.
- All text and asset links are copied word for word.
- Reveal-on-scroll keeps your fade, lift and blur. With "reduce motion" on, the page stays still.
- The cart count is shared: every Add to cart button updates the header.
- The light/dark switch is hidden, because your design has one theme.

## Before you publish
- **Reviews:** the names, quotes, "4.9", "2,314 reviews", "97%" and "Verified order" are sample content. I copy them as you wrote them, but showing them to real customers as genuine would mislead them. Replace them with real reviews first.
- **Selling:** "Add to cart" only counts items. There is no checkout or payment.
- **Email signup:** it shows a thank-you message but sends and stores nothing, so no 10% code goes out.
- **Links and contacts:** social and legal links go nowhere; address, email and phone are samples.

## Steps
- [ ] Set up the fonts, header and the five sections
- [ ] Hero: video scrubbing, step tags, product card, cart count
- [ ] Cookies, Gift boxes, Reviews, Footer with their interactions
- [ ] Check desktop and phone, including several scroll positions of the video

## Checks before I call it done
- No console errors and no broken images, video or fonts.
- The video follows scrolling both ways, and the step tag matches the moment.
- Filters, box options, note, quantity, cart count, menu and signup work by mouse and keyboard.
- No sideways scrolling at 390px; text stays readable if the video or a script fails.
