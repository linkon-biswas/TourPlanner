# Antigravity IDE Build Prompt — TourPlanner

Copy and paste the prompt below into Antigravity IDE (or tell me right here to start Phase 1!):

---

## Master Prompt (Phase 1 — MVP Setup)

```text
Build a responsive, modern web application called "TourPlanner" in this workspace using Next.js (App Router, TypeScript), Tailwind CSS, Lucide Icons, and Leaflet (react-leaflet with OpenStreetMap) for interactive maps.

Goal:
Help travelers and friend groups (especially in Bangladesh) enter their trip budget before traveling and instantly get an optimized day-by-day tour roadmap, cost breakdown, interactive route map, and latest local spot updates.

Requirements for Phase 1 (MVP):
1. Clean, vibrant Travel-Tech UI (mobile-first, responsive, Bangla-friendly / clean English with BDT ৳ currency).
2. Trip Input Planner Form:
   - Origin city (e.g., Dhaka, Gopalganj, Chattogram, Khulna)
   - Destination (initially rich data for Rajshahi, plus Sylhet, Cox's Bazar, Bandarban)
   - Total Budget per person (BDT ৳) or Total Group Budget + Group Size (number of friends)
   - Trip Duration (1 Day, 2 Days 1 Night, 3 Days 2 Nights)
   - Travel Style (Budget/Backpacker, Balanced, Comfort)
3. Smart Budget-to-Roadmap Engine:
   - Automatically allocate budget across: Main Transport (Bus/Train), Stay, Food, Local Transport, Entry Fees, and Emergency Buffer (10%).
   - Warn clearly if the budget is too tight for the selected duration/comfort and suggest cost-saving adjustments (e.g., non-AC bus/train, shared dorm/hotel, skipping distant spots).
   - Generate a geo-clustered Day-by-Day Itinerary (Morning, Afternoon, Evening, Night) with estimated local fares (Auto/Rickshaw/CNG), food recommendations, and time slots.
4. Interactive Split-Screen Roadmap + Map View:
   - Left panel: Budget summary bar, Day tabs, timeline cards with spot details, local transport tips, and "Latest Update" status badges (e.g., off-days, seasonal notes, last verified date).
   - Right panel (or toggleable tab on mobile): Interactive Leaflet OpenStreetMap showing numbered markers per day, polyline routes connecting the day's spots in order, and custom popups with spot name, entry fee, and open/closed status.
5. "Latest Updates" Alert Strip & Spot Details:
   - Show verified local alerts (e.g., "Varendra Research Museum closed on Thursdays", "Puthia entry/timings", seasonal tips).
   - Include a UI button on each spot: "Report Update / Price Change" (initially updates local state/toast; ready to hook to a backend later).
6. Share & Export:
   - Encode the current trip configuration in URL query parameters so users can copy and share the exact plan link with friends.
   - Include a clean "Print / Save as PDF" view.

Architecture & Code Quality:
- Keep destination datasets modular inside `src/data/destinations/` (starting with a comprehensive `rajshahi.ts` dataset with real coordinates, realistic BDT estimates, off-days, and food spots).
- Keep the budget optimizer logic pure and testable in `src/lib/planner.ts`.
- Ensure Leaflet loads safely on the client side only (`dynamic` import with `ssr: false`) so Next.js builds cleanly without `window is not defined` errors.
- Verify the app runs cleanly and passes TypeScript / lint / production build checks.
```

---

## Next Feature Prompts (Step-by-Step Add-ons)

Once Phase 1 is running, add features one by one:

### Step 2: Friend Group Cost Splitter & Packing Checklist
> "Add a Group Expense Splitter tab and Trip Checklist to the generated roadmap where friends can add members, log shared expenses (bus, hotel, food), see who owes whom, and compare actual spending against the planned budget."

### Step 3: Live Community Updates & Database (Supabase)
> "Connect TourPlanner to Supabase (PostgreSQL) so users can submit real-time spot updates (ticket price changes, road conditions, off-day alerts), upvote accurate reports, and save custom roadmaps to a shareable database ID."

### Step 4: AI Customizer + PWA Offline Mode
> "Add PWA support so saved roadmaps and route details work offline, and add an optional AI trip customizer endpoint to tweak itineraries based on user notes."
