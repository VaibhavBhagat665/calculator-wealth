# Narrative-Driven, Multi-Phase Retirement Planning Calculator

A next-generation, compliance-driven financial calculator built for the **FinCal Innovation Hackathon**. This application moves beyond traditional, static retirement models by allowing users to map their post-career lives across three distinct phases: **Go-Go** (active years), **Slow-Go** (transition years), and **No-Go** (later life healthcare).

![App Preview](./public/screenshot.png) <!-- Update with actual screenshot if available -->

## 🚀 Key Features & Hackathon Differentiators

### 1. Multi-Phase Mathematical Engine
Instead of calculating a single, flat Present Value of an Annuity, this app uses Zustand to power complex, client-side calculations across sequential life phases:
- Inflates current expenses to the retirement start date.
- Calculates the Present Value (PV) of three separate, lifestyle-adjusted growing annuities (Go-Go, Slow-Go, No-Go) discounted back to the retirement age.
- Uses the inverse Future Value of a SIP formula to deliver precise monthly investment requirements.

### 2. D3.js "Capital Flow" Sankey Visualization
Replaces boring pie charts with an interactive **Vertical Sankey Diagram**. It maps the flow of capital from the accumulation phase down into the three decumulation buckets, providing a powerful narrative for user planning.

### 3. Strict Compliance & Accessibility (WCAG 2.1 AA)
Built specifically to pass the strictest financial compliance audits:
- **Zero "To-The-Moon" Graphics**: No green growth arrows, currency icons, or upward-trending visual metaphors that could be construed as guaranteed returns.
- **Mandated Brand Palette**: Strictly utilizes the required Blue (`#224c87`), Red (`#da3832`), and Grey (`#919090`).
- **Screen Reader Ready**: All dynamic math outputs are wrapped in ARIA live regions (`aria-live="polite"`).
- **Proper Typography**: Uses accurate Unicode symbols for mathematical operators (e.g., `−` instead of `-`).
- **Mandatory Disclaimers**: The required statutory disclaimer is permanently affixed to the application footer.

---

## 🏗️ Architecture

This is a **Decoupled (Headless) Architecture**:

- **Frontend**: Next.js 15.5.9 (App Router), React 18, Tailwind CSS v4, and shadcn/ui.
- **State Management**: Zustand (avoids prop-drilling, handles complex reactive math).
- **Visualization**: D3-Sankey & D3-Shape.
- **Backend Infrastructure**: Designed to interface with Headless Drupal 10 via JSON:API (using `next-drupal`). 
  - *Note: The Next.js app includes a graceful fallback mechanism. If the Drupal API is unreachable, it seamlessly falls back to hardcoded assumptions, ensuring 100% uptime for the user.*

---

## 💻 Local Development Setup

### Prerequisites
- Node.js 20 or higher
- npm 10+

### Installation & Execution

1. **Clone the repository and install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Open the App:** Navigate to [http://localhost:3000](http://localhost:3000)

4. **Build for Production:**
   ```bash
   npm run build
   npm start
   ```

---

## 🔌 Headless Drupal Configuration (Optional)

If you are connecting this application to a real Drupal backend:

1. Import the CORS configuration located in `drupal-config/services.yml` into your Drupal instance to allow Next.js to communicate with the JSON:API.
2. Follow the instructions in `drupal-config/content-type-guide.md` to create the `calculator_defaults` content type.
3. Add your Drupal URL to a `.env.local` file:
   ```env
   NEXT_PUBLIC_DRUPAL_BASE_URL="http://your-drupal-site.local"
   ```

---

## 🛠️ Built With

* **[Next.js 15](https://nextjs.org/)** - React framework for production
* **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first CSS framework
* **[shadcn/ui](https://ui.shadcn.com/)** - Accessible UI primitives (treated as local source code)
* **[Zustand](https://github.com/pmndrs/zustand)** - Bear necessities for state management
* **[D3.js](https://d3js.org/)** - Data-driven documents for the Sankey flow
* **[Next-Drupal](https://next-drupal.org/)** - Next.js client for Drupal JSON:API
