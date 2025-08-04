# Casino Gaming Platform

## Overview

This is a comprehensive casino gaming platform built with React (frontend) and Express.js (backend). The application integrates with external gaming APIs (GoldenGateX) and provides a complete casino management system including user registration, agent management, payment processing, and game integration.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Updates (August 4, 2025)

1. **Comprehensive Date Filtering System**
   - Added DateRangeFilter component supporting daily, weekly, monthly, 15-day views and custom date ranges
   - Integrated date filtering into Agent Management (代理管理) for team statistics
   - Added date filtering to Admin page for Deposit Records (充值记录)
   - Added date filtering to Admin page for Withdrawal Management (提现管理)
   - Added date filtering to Admin page for Financial Reports (财务报表)
   - Updated backend APIs to support date range queries with startDate and endDate parameters
   - Modified storage layer to handle date range filtering in getAllRechargeOrders, getAllWithdrawOrders
   - Added new methods getRechargeStatsByDateRange and getWithdrawalStatsByDateRange

## Recent Updates (August 4, 2025 - Earlier)

1. **Production Ready Database Reset**
   - Cleared all test users (14 accounts) and agents (9 accounts)
   - Removed all test transaction data: 16 credit history, 4 recharge records
   - Deleted 1,625 game rounds and 81 user sessions from testing
   - Reset all database sequence numbers to start from ID 1
   - Platform now ready for official operation

2. **Project File Cleanup and Optimization**
   - Removed 370MB+ of unused files to improve system performance
   - Deleted 8 backup compression files (~200MB)
   - Removed 6 duplicate project folders (~120MB)
   - Cleaned 466 temporary test images (~50MB)
   - Deleted 7 unused test scripts and temporary files
   - Reduced attached_assets from 479 to 14 essential files
   - Significantly improved startup speed and development experience

3. **Improved Default Landing Experience**
   - Changed default page to AG games "Coming Soon" display
   - Shows couple background image immediately after login
   - Prevents API calls to unavailable AG live casino games (errorCode 9)
   - Users see attractive content instead of error states

4. **Game User Creation Caching**
   - Implemented 24-hour cache for game user creation status
   - Prevents redundant "user already exists" API calls
   - Improves system performance during concurrent access
   - Cache is stored in memory and clears on server restart

5. **Proxy Server Integration Verification**
   - Confirmed all core gaming APIs working normally through proxy (134.122.207.42:5000)
   - PG electronic, CQ9, JDB fishing games all functional
   - Token caching and balance query systems operating correctly
   - Network latency ~156ms with good performance

## Recent Updates (July 13, 2025)

1. **Multi-Provider Game Support**
   - Expanded from PG-only to support all 21 game providers
   - Reorganized navigation using type-based categorization:
     - 电子游戏 (Slot Games): 19 providers with expandable submenu
     - 捕鱼游戏 (Fishing Games): Direct access to JDB Fishing
     - 迷你游戏 (Mini Games): Direct access to Aviator
   - Fixed game API to dynamically fetch games from any vendor

2. **Sidebar UI Enhancement**
   - Replaced "PG游戏" with "电子游戏" (Electronic Games)
   - Added expandable submenu for 19 slot game providers
   - Added new categories for fishing and mini games
   - Each provider shows game count where available
   - Fixed submenu scrolling with custom golden scrollbar

3. **Backend API Fix**
   - Modified `getGameList` to accept vendorCode parameter
   - Fixed routes to pass correct vendor code to API
   - All 21 providers now accessible through unified API

4. **Toast Notifications with Countdown**
   - All system notifications now auto-dismiss after 5 seconds
   - Added visual countdown timer (5, 4, 3, 2, 1) in the top-right corner
   - Applied to all alerts: login, logout, success messages, errors

5. **Mobile Game Launch Fix**
   - Mobile devices now directly navigate to games instead of opening new tabs
   - Desktop devices continue to open games in new windows

6. **Default Page Changed**
   - Home page now defaults to PG电子 games to show actual content
   - Improves user experience by displaying games immediately

7. **Game List Caching Optimization**
   - Increased cache time from 5 to 10 minutes to reduce server load
   - Disabled automatic refetch on component mount to use cached data
   - Significantly reduces unnecessary API calls when switching between tabs

8. **Language Support for Game Names**
   - Game names now correctly update when switching languages (中文/ภาษาไทย)
   - API requests now include proper language parameter (zh/th)
   - Cache keys include language to ensure correct content display

9. **Sidebar Navigation Multi-language Support**
   - Fixed hardcoded Chinese text for game categories
   - "电子游戏", "捕鱼游戏", "迷你游戏" now properly translate to Thai
   - Added translations: electronicGames, fishingGames, miniGames in i18n

10. **Transaction History Language Fix**
    - Transaction types now display in the selected language
    - Date formatting follows language setting (zh-CN or th-TH locale)
    - Fixed issue where Chinese text appeared in Thai interface

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **UI Library**: Radix UI components with Tailwind CSS styling
- **State Management**: React Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Internationalization**: Custom I18n provider for multi-language support

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM
- **Session Management**: Express-session with MemoryStore
- **Authentication**: Session-based authentication with token fallback
- **Password Hashing**: bcrypt for secure password storage
- **External Integration**: Axios for API communication with gaming providers

## Key Components

### Database Schema
- **Users**: User accounts with balance tracking and agent associations
- **Agents**: Agent accounts with invitation codes for user recruitment
- **Sessions**: Session storage for authentication
- **Financial Records**: Recharge, withdrawal, and credit history tracking
- **Game Integration**: User-game mapping and transaction records
- **Settings**: Customer service, recharge, and activity configuration

### Authentication System
- **User Authentication**: Username/password with session management (bcrypt hashing)
- **Admin Authentication**: Separate admin authentication with token-based access (username: admin, password: 123456)
- **Agent Authentication**: Agent-specific login with invitation code management
- **Session Security**: Secure session configuration with proper cookie settings

### Gaming Integration
- **External API**: Integration with GoldenGateX gaming platform
- **Token Management**: Cached token system for API authentication
- **User Mapping**: Automatic game user creation and mapping
- **Balance Synchronization**: Real-time balance updates between platform and games

### Payment System
- **Recharge Management**: Automated recharge processing with order tracking
- **Withdrawal Processing**: Withdrawal requests with admin approval workflow
- **Credit System**: Internal credit management and transaction history
- **Financial Reporting**: Comprehensive transaction reporting and analytics

## Data Flow

1. **User Registration**: New users register with optional agent invitation codes
2. **Authentication**: Session-based login with persistent user sessions
3. **Game Access**: Automatic game user creation and seamless game launching
4. **Financial Operations**: Recharge and withdrawal processing with balance updates
5. **Agent Management**: Agent recruitment tracking and commission management
6. **Admin Oversight**: Comprehensive admin dashboard for system management

## External Dependencies

### Gaming Provider
- **GoldenGateX API**: External gaming platform integration
- **Authentication**: Client ID and secret-based authentication
- **IP Whitelisting**: Server IP must be whitelisted for API access
- **Balance Management**: Real-time balance synchronization

### Database
- **PostgreSQL**: Primary database for all application data
- **Neon Database**: Serverless PostgreSQL hosting (configurable)
- **Connection Pooling**: Optimized connection pool configuration

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `GAME_CLIENT_ID`: Gaming API client identifier
- `GAME_CLIENT_SECRET`: Gaming API client secret
- `GOLDENGGATEX_API_URL`: Gaming API endpoint URL

## Deployment Strategy

### Development
- **Hot Reloading**: Vite development server with HMR
- **Asset Serving**: Static asset serving from `attached_assets` directory
- **Environment**: Development environment with debug logging

### Production
- **Build Process**: Vite build for frontend, esbuild for backend bundling
- **Static Assets**: Optimized asset serving with proper caching
- **Process Management**: PM2 for production process management
- **Security**: Production-ready session and security configurations

### Deployment Options
- **Replit**: Direct deployment on Replit platform
- **VPS**: Ubuntu server deployment with automated setup scripts
- **Baota Panel**: Web panel deployment with guided configuration

The system is designed to be scalable and maintainable, with clear separation of concerns between frontend and backend components, comprehensive error handling, and robust security measures throughout.