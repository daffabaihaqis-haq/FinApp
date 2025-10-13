# FINAPP: Your Personal Finance Command-Line

```
C:\> boot finapp.exe
LOADING SYSTEM...
INITIALIZING FINANCIAL CORE...
READY.
```

**[INSERT EPIC SCREENSHOT OR GIF OF THE APP IN ACTION HERE]**

Dial back to the golden age of computing with **FinApp**, a retro terminal-themed personal finance dashboard. This isn't your typical boring spreadsheet. FinApp is a powerful, privacy-first, client-side command center for your entire financial life, built with modern web technologies.

No servers. No tracking. No ads. Just your data, on your machine, with a slick, nostalgic interface.

## Core Features

### `C:\FINAPP\FEATURES`

  - [cite\_start]**💻 Retro Terminal UI**: A meticulously crafted interface with a terminal aesthetic, from the color palette to the monospace font[cite: 774, 775, 777]. Every component feels like a native part of your financial command-line.
  - [cite\_start]**🔒 Privacy First**: All your financial data is stored exclusively in your browser's `localStorage`[cite: 357]. Your information never leaves your computer. [cite\_start]Toggle "Privacy Mode" to instantly obfuscate all your sensitive values when you're in a public space[cite: 10, 30, 99, 682].
  - **📊 Comprehensive Dashboard**:
      - [cite\_start]**Net Worth Summary**: A clear breakdown of your assets and liabilities, categorized for easy analysis[cite: 5, 116].
      - [cite\_start]**Monthly Cashflow**: See your income versus your expenses at a glance to understand your financial position for the month[cite: 124, 138].
      - [cite\_start]**Detailed Spending Table**: Track projected expenses against actual spending, with a clear status for each item (PAID/UNPAID)[cite: 32, 163, 172].
  - [cite\_start]**📈 5-Year Net Worth Projection**: Simulate your financial future based on your current assets, debts, and settings[cite: 26, 184]. Watch your net worth grow over the next 60 months.
  - [cite\_start]**🧠 Debt Strategy Simulation**: Choose your debt payoff strategy (`Avalanche`, `Snowball`, or `None`) and let the simulation show you the path to being debt-free[cite: 63, 288, 289].
  - **💸 Multi-Profile Management**:
      - [cite\_start]Manage multiple financial profiles for different scenarios or individuals[cite: 686].
      - [cite\_start]Create new blank profiles or load existing ones from a file[cite: 706, 709].
      - [cite\_start]Download your complete financial profile as a JSON file for backup or migration[cite: 693].
  - [cite\_start]**💎 Real-time Crypto Tracking**: Automatically fetches the latest prices for your crypto assets from the CoinGecko API[cite: 6, 339].
  - [cite\_start]**🗓️ Historical Snapshots**: "Close" a month to create a permanent, un-editable record of your financial state for that period[cite: 19, 102, 311, 444]. You can then navigate back in time to view these historical snapshots.
  - [cite\_start]**✍️ Full CRUD Functionality**: A powerful and intuitive modal allows you to edit every aspect of your financial profile, from cash on hand to individual debt and investment items[cite: 7, 33, 472].

## Tech Stack

### `C:\FINAPP\TECH_STACK`

  - [cite\_start]**Framework**: React 19 [cite: 783]
  - [cite\_start]**Language**: TypeScript [cite: 3]
  - [cite\_start]**Build Tool**: Vite [cite: 784]
  - [cite\_start]**Styling**: Tailwind CSS (configured directly in `index.html`) [cite: 774]
  - **State Management**: React Hooks (`useState`, `useCallback`, `useEffect`, `useMemo`)
  - [cite\_start]**Icons**: Heroicons [cite: 6, 468, 498]
  - [cite\_start]**Date Utilities**: `date-fns` [cite: 78, 183, 199]

## Getting Started

### `C:\> system.run --install`

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/your-username/finapp.git
    cd finapp
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Run the development server:**

    ```bash
    npm run dev
    ```

4.  **Open the application:**
    [cite\_start]Navigate to `http://localhost:3000` in your browser[cite: 785]. [cite\_start]The app will boot up with sample data to get you started[cite: 347, 415].

## Architecture Overview

### `C:\FINAPP\ARCHITECTURE`

  - **100% Client-Side**: The application is a true single-page application (SPA). There is no backend. All logic, calculation, and storage happens directly in your browser.
  - [cite\_start]**Centralized State Logic**: The `useProfileManager` hook is the heart of the application[cite: 354, 400]. It handles loading data from `localStorage`, saving updates, and providing all necessary functions to manipulate the user's financial profile. This makes state management predictable and easy to follow.
  - [cite\_start]**Typed Data Models**: The entire financial structure is strongly typed using TypeScript interfaces defined in `types.ts`[cite: 37, 66]. This ensures data consistency and provides excellent developer tooling.
  - [cite\_start]**Component-Based UI**: The interface is broken down into logical, reusable components located in the `./components` directory[cite: 1].
  - [cite\_start]**Financial Engine**: All complex financial calculations, projections, and data adjustments are handled by pure functions within `services/financialModel.ts`[cite: 199]. This separates the core "business logic" from the UI, making it easier to test and maintain.

## Project Roadmap

### `C:\FINAPP\PLANS\FUTURE.LOG`

  - [ ] **Enhanced Visualizations**: Integrate a charting library (like the unused `recharts` import) to create historical charts for net worth, cash flow, and spending by category.
  - [ ] **Budgeting Module**: Implement a dedicated section for creating and tracking monthly budgets.
  - [ ] **Recurring Transactions**: Add support for automatically logging recurring income and expenses.
  - [ ] **Data Persistence Options**: Explore options like IndexedDB for more robust client-side storage or allow users to sync their encrypted JSON file with cloud storage services.
  - [ ] **Keyboard Navigation**: Enhance the terminal experience with full keyboard navigation.
  - [ ] **Theming**: Add more terminal color themes (e.g., "Amber", "Monochrome Green", "Classic Blue").

-----

```
C:\> shutdown
Are you sure you want to quit FinApp? [Y/N] Y
SAVING SESSION...
GOODBYE.
```
