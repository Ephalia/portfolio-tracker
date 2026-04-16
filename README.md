# 💰 Personal Finance OS

**Privacy-first, fully offline personal finance and investment portfolio tracker.**

Track your stocks, cryptocurrencies, currencies, commodities, and real estate investments in one place. All your data stays on your computer, nothing is sent to any server.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.2.0-green.svg)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)
![Electron](https://img.shields.io/badge/Electron-40-blue.svg)
![React](https://img.shields.io/badge/React-19-blue.svg)

---

## ✨ Features

### 📊 Portfolio Management
- **Multi-Asset Support**: Stocks, cryptocurrencies, currencies, commodities, real estate, and precious metals
- **Detailed Dashboard**: Net worth, total cost, profit/loss analysis
- **Visual Charts**:
  - Portfolio distribution (Pie chart)
  - Performance trends (Area chart)
  - Asset-based detailed tables
  - Best/worst performers widget

### 💸 Cash Flow Tracking
- Income and expense tracking
- Category-based reporting
- Direct asset purchase from wallet
- Net liquid assets calculation

### 📈 Market Data
- **Automatic Price Updates**: Yahoo Finance integration
- **Live Exchange Rates**: USD/TRY, EUR/TRY, and more
- **Watchlist**: Track your favorite assets
- **Manual Price Entry**: Optional manual price override

### 🔒 Privacy & Security
- **100% Local Data**: All data stored in SQLite database
- **Offline Operation**: No internet required (except for market data)
- **Privacy Mode**: Blur sensitive data with one click
- **Data Control**: Your data is completely under your control
- **Rate Limiting**: Built-in API rate limiting protection
- **Input Validation**: Zod schema validation for all IPC handlers

### 💾 Data Management
- **Export Database**: Download all your data as JSON
- **Import Database**: Restore from backup
- **Reset Database**: Start fresh with one click
- **Beautiful Notifications**: Toast notifications for all actions

### 🎨 User Experience
- **Modern Interface**: Clean and minimalist design
- **Dark/Light Mode**: Eye-friendly theme options
- **Multi-Language**: Turkish and English interface
- **Multi-Currency**: TRY, USD, EUR, GBP, JPY, CHF support
- **Responsive Design**: Adapts to all screen sizes

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v16 or higher
- npm (comes with Node.js)

### Installation

1. **Clone the repository:**
```bash
git clone https://github.com/YOUR_USERNAME/personal-finance-os.git
cd personal-finance-os
```

2. **Install dependencies:**
```bash
npm install
```

### Running the Application

**Development mode:**
```bash
npm run dev
```

The application will start in development mode with hot-reload enabled.

### Building for Production

Build the application for your platform:
```bash
npm run build:win    # Windows
npm run build:mac    # macOS
npm run build:linux  # Linux
```

The compiled application will be created in the `dist` folder.

---

## 📖 Usage Guide

### First-Time Setup
1. Launch the application
2. Go to Settings and select your language and base currency
3. Add your first asset (Assets > Add Asset)
4. Record your transaction history (Transactions > Add Transaction)

### Adding Assets
1. Navigate to **Assets** page
2. Click **Add Asset** button
3. Select asset type (Stock, Crypto, Currency, etc.)
4. Enter symbol and name
5. Choose provider (Yahoo Finance or Manual)

### Recording Transactions
1. Navigate to **Transactions** page
2. Click **Add Transaction** button
3. Enter asset, transaction type, amount, and price
4. Add optional notes
5. Save

### Cash Flow Tracking
1. Navigate to **Cash Flow** page
2. Add income or expense
3. Select category
4. Enter amount and description
5. Alternative: Use "Buy from Wallet" to invest directly

### Data Management
1. Navigate to **Settings** page
2. Scroll to **Data Management** section
3. **Export**: Download your database as JSON backup
4. **Import**: Restore from a previous backup
5. **Reset**: Clear all data (requires confirmation)

---

## 🛠️ Development

### Project Structure
```
personal-finance-os/
├── src/
│   ├── main/              # Electron main process
│   │   ├── database.ts    # SQLite database
│   │   ├── providers.ts   # Market data providers
│   │   ├── ipc-handlers.ts # IPC communication
│   │   └── rateLimiter.ts # Rate limiting
│   ├── renderer/          # React application
│   │   ├── pages/         # Page components
│   │   ├── components/    # Reusable components
│   │   ├── stores/        # Zustand state management
│   │   └── hooks/         # Custom React hooks
│   ├── preload/           # Electron preload script
│   └── shared/            # Shared types
├── tests/                 # Test files
├── out/                   # Build outputs
└── dist/                  # Production builds
```

### Technology Stack

#### Core
- **[Electron 40](https://www.electronjs.org/)** - Cross-platform desktop framework
- **[React 19](https://react.dev/)** - UI library
- **[TypeScript](https://www.typescriptlang.org/)** - Type-safe JavaScript
- **[Vite](https://vitejs.dev/)** - Fast build tool
- **[Electron-Vite](https://electron-vite.org/)** - Vite integration for Electron

#### Data Management
- **[better-sqlite3](https://github.com/WiseLibs/better-sqlite3)** - Local SQLite database
- **[Zustand](https://github.com/pmndrs/zustand)** - Lightweight state management
- **[Zod](https://zod.dev/)** - TypeScript-first schema validation

#### UI Components
- **[TailwindCSS](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Radix UI](https://www.radix-ui.com/)** - Accessible UI primitives
- **[Recharts](https://recharts.org/)** - React charting library

#### API Integrations
- **[Axios](https://axios-http.com/)** - HTTP client
- **Yahoo Finance API** - Stock and crypto prices
- **[rate-limiter-flexible](https://github.com/animir/node-rate-limiter-flexible)** - Rate limiting

### Development Guidelines

#### Database Changes
- **Schema changes require migration code** - Use transaction-based migrations in `src/main/database.ts:initDatabase()`
- **Asset types are database-constrained** - Update CHECK constraint for new types
- **Foreign keys are enabled** - Asset deletion cascades to transactions and prices
- **SQLite DATETIME** - Uses ISO8601 string format

#### Code Organization
- **Cross-process types** - Define in `src/shared/types.ts`
- **New IPC channels** - Register in `src/main/ipc-handlers.ts` and add to ElectronAPI interface
- **Database location**: `app.getPath('userData')/finance.db`

#### Testing
```bash
npm test              # Run tests in watch mode
npm run test:run      # Run tests once
npm run test:coverage # Generate coverage report
```

#### Build Verification
After changes:
```bash
npm run build  # Compiles main/preload/renderer separately
```

---

## 🔧 Troubleshooting

### Application Won't Start
1. Delete `node_modules` folder
2. Run `npm install` again
3. Restart the application

### Database Issues
The application includes built-in database management:
1. Go to Settings > Data Management
2. Export your data first (backup)
3. Use Reset Database if needed
4. Import your backup if necessary

### Market Data Not Loading
1. Check your internet connection
2. Verify firewall/antivirus settings
3. Try manual price entry as alternative

### Build Errors
```bash
npm run postinstall  # Rebuild native modules
npm run build        # Try building again
```

---

## 📝 License

This project is licensed under the [MIT](LICENSE) License.

**Feel free to use, modify, and distribute.**

---

## 🤝 Contributing

Contributions are welcome! Please:
1. Fork the project
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 🙏 Acknowledgments

- Built with [Electron](https://www.electronjs.org/) and [React](https://react.dev/)
- Market data provided by [Yahoo Finance](https://finance.yahoo.com/)
- Icons and UI components from [Radix UI](https://www.radix-ui.com/)

---

## 📞 Support

For questions or suggestions:
- Open an issue on GitHub
- Submit a pull request

---

**⭐ If you like this project, please give it a star!**
