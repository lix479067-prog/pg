# replit.md

## Overview

This is a full-stack gaming platform built with React, Express, and TypeScript, designed to integrate external PG electronic games via API connections. The platform features a Chinese-language interface optimized for mobile devices, user authentication, and comprehensive reporting capabilities. It uses a modern tech stack with shadcn/ui components for the frontend and Drizzle ORM for database operations.

## System Architecture

The application follows a monorepo structure with clear separation between client, server, and shared components:

- **Frontend**: React with TypeScript, Vite build system, and shadcn/ui component library
- **Backend**: Express.js server with TypeScript
- **Database**: PostgreSQL with Drizzle ORM (fully integrated and operational)
- **Shared**: Common schemas and types used by both frontend and backend
- **Styling**: Tailwind CSS with custom casino-themed design system

## Key Components

### Frontend Architecture
- **React SPA**: Single-page application using Wouter for routing
- **Component Library**: shadcn/ui components with custom casino theming
- **State Management**: React Query for server state, local state with React hooks
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite with TypeScript support and development server integration

### Backend Architecture
- **Express Server**: RESTful API with middleware for logging and error handling
- **Authentication**: Session-based authentication with token management
- **Game Engine**: Modular game services for slot and fishing games
- **Storage Layer**: Abstracted storage interface with in-memory implementation (can be extended to database)
- **Development Integration**: Vite middleware integration for seamless development

### Database Schema
The application uses Drizzle ORM with PostgreSQL and includes:
- **Users**: Authentication and balance management
- **Games**: Game metadata including RTP, bet limits, and categories
- **Game Rounds**: Individual game session records with results
- **User Sessions**: Token-based session management
- **Game Settings**: Configurable game parameters

## Data Flow

1. **Authentication Flow**: Users register/login → Server generates tokens → Client stores tokens → Authenticated requests include tokens
2. **Game Flow**: User selects game → Game canvas loads → User places bet → Server processes game logic → Results returned with updated balance
3. **State Management**: React Query handles API calls, caching, and error states → Components reactively update based on query results

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database connection
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **@radix-ui/***: Unstyled, accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **wouter**: Lightweight React router
- **express**: Node.js web framework

### Development Dependencies
- **vite**: Build tool and development server
- **typescript**: Type safety and development experience
- **@replit/vite-plugin-***: Replit-specific development tools

## Deployment Strategy

The application is configured for Replit deployment with:
- **Development**: `npm run dev` - Runs both Vite dev server and Express server
- **Build**: `npm run build` - Builds React app and bundles Express server
- **Production**: `npm start` - Runs the production Express server with static file serving
- **Database**: Uses Drizzle migrations with `npm run db:push`

The Vite configuration includes Replit-specific plugins for development and the Express server is set up to serve the built React application in production.

## Current Status

The platform has been fully cleaned of internal game code and is ready for external game API integration. The platform currently maintains:
- User authentication and balance management system
- Comprehensive admin panel with user management and financial tracking
- Database structure for user accounts and transaction records
- Placeholder UI for PG and WG game categories

Next steps for integration:
- Select external game provider (PG or other)
- Implement iframe embedding for external games
- Set up webhook callbacks for game data synchronization
- Configure SSO authentication for seamless game access
- Integrate real-time balance updates and transaction recording

## Changelog

```
Changelog:
- January 12, 2025. Final Production Deployment Package - Created optimized production deployment package (casino_production_clean_20250712_194804.zip, 1.2MB) with complete database migration from current environment. Package includes all 9 user accounts, 2 agent accounts, system configurations, and 8 core image assets. Reduced size by 95% while maintaining 100% functionality. Includes Ubuntu 20.04 LTS specific deployment scripts, complete documentation, and validation system. All current environment data automatically migrated including admin/agent accounts, customer service settings, and activity configurations.
- January 12, 2025. Production Deployment Package Creation - Created complete production deployment package (casino_production_20250712_194138.zip, 24MB) containing all project files, 247 image assets, database initialization scripts, auto-deployment scripts for Ubuntu/Windows, complete documentation including Nginx configuration, PM2 setup, monitoring scripts, and comprehensive deployment guides. Package includes adjusted production configurations, removes Replit-specific dependencies, and provides one-click deployment solution for Ubuntu servers with宝塔面板 support.
- January 11, 2025. Complete Invitation System Data Flow Validation - Successfully validated entire invitation system data flow integrity. Created test user under agent001, performed recharge (200 yuan) and game transfer (100 yuan). Verified that agent dashboard correctly displays all member balance data (platform balance, game balance, total balance), admin panel properly shows user-agent relationships, and all team statistics update accurately in real-time across both agent and admin interfaces.
- January 11, 2025. Invitation Link URL Fix - Fixed agent invitation link generation from incorrect /register path to correct /?code=inviteCode format. Homepage now automatically detects invite codes in URL and opens registration dialog with pre-filled codes. Registration process correctly associates new users with inviting agents.
- January 11, 2025. Agent Dashboard Enhancement - Enhanced agent dashboard to display comprehensive team member financial data including platform balance, game balance, and calculated total balance. Fixed agent authentication API to properly fetch game balances for all team members. Admin panel also updated to show agent relationships for all users.
- January 11, 2025. Dual Withdrawal Method Implementation - Added support for both TRC20 and bank card withdrawal methods. Users can now choose between TRC20 wallet withdrawal or bank card withdrawal with fields for card number, account name, and bank name. Admin panel displays withdrawal method type and shows appropriate details based on the selected method. All financial data across platform updates correctly when withdrawal orders are confirmed.
- January 11, 2025. Recharge Toggle Implementation - Successfully implemented recharge enable/disable functionality with new database field `is_recharge_enabled` in recharge_settings table. Admin can now control recharge availability through systems settings with elegant toggle switch UI. When disabled, users see "充值通道暂不可用，请联系在线客服或者您的游戏经理充值" warning message and cannot access recharge functionality. Server-side validation prevents recharge submissions when disabled.
- January 9, 2025. Agent System Implementation - Successfully implemented complete agent/proxy system with agent registration, login, team management, and invite code functionality. Created agents table with proper database schema. Agent team members are correctly linked via invite codes and agent_id. Test agent created: username 'agent001' with invite code 'EXBY9Q'
- January 9, 2025. Admin Password Update - Changed admin panel password from 'casino888' to '123456' per user preference
- January 9, 2025. Deployment IP Whitelist Issue - Identified that game balance queries fail in production due to IP whitelist restrictions, development environment works normally, solution is to add deployment server IP to game API whitelist
- January 9, 2025. Withdrawal Flow Update - Updated withdrawal process to immediately deduct balance upon request creation (for security) while keeping status as 'pending', admin confirmation updates status to 'success' and transaction descriptions, failed withdrawals automatically refund balance with proper transaction history
- January 9, 2025. Withdrawal Order Details Dialog - Added comprehensive withdrawal order details dialog in admin panel with copyable TRC20 wallet address field, displaying order ID, username, withdrawal amount, status, creation/completion timestamps, and action buttons for pending orders, enhancing admin workflow to view details → copy TRC20 address → confirm withdrawal
- January 9, 2025. Withdrawal Workflow Fix - Fixed critical withdrawal process to properly require admin approval before balance deduction, withdrawals now stay in pending status until manually confirmed by admin, preventing premature fund transfers and ensuring proper oversight of all withdrawal requests
- January 11, 2025. TRC20 Automation Removal - Removed all TRC20 blockchain query automation including TronGrid API integration, automatic transaction verification, and blockchain query queue mechanism. Switched to pure manual recharge system where users submit recharge requests and admins manually confirm them through the admin panel. Deleted related documentation and simplified the recharge workflow.
- January 11, 2025. Full i18n Implementation - Completed comprehensive internationalization across all client components (Header, PersonalCenter, home, Sidebar, GameGrid, RechargePage) with Chinese-Thai language switching. System maintains full UTF-8 support for Thai usernames throughout database, APIs, and game integration. Website title now also switches between languages (中文: 大富豪电子娱乐城, ภาษาไทย: คาสิโนออนไลน์มหาเศรษฐี).
- January 9, 2025. Random Amount Generation - Fixed random amount range to 0.01-0.9 (not 0.001-0.01) ensuring effective duplicate prevention for concurrent recharges, users always receive their original input amount regardless of the random suffix used for identification
- January 9, 2025. Toast UI Enhancement - Added custom panda mascot icon to all toast notifications and implemented transparent dark theme styling (60% opacity black background) that seamlessly blends with the golden theme, replacing white toast boxes
- January 9, 2025. Recharge Order Completion - Implemented automatic order status update from 'pending' to 'completed' when blockchain transaction is confirmed, displaying TRC20 address and transaction hash in admin panel recharge orders table, ensuring complete transaction tracking from initiation to confirmation
- January 9, 2025. Admin Panel Optimization - Removed redundant team report functionality since user management already displays total recharge data and financial management provides comprehensive time-based statistics, streamlining admin interface from 5 tabs to 4 tabs for better user experience
- January 9, 2025. Recharge Orders Management - Added dedicated "充值订单" tab in admin panel to display all recharge orders with detailed information including order ID, username, original amount, actual transfer amount, status (pending/confirmed/completed), transaction hash, creation time, and confirmation time, with search functionality (by username/transaction hash/amount) and time filtering (all/today/week/month)
- January 9, 2025. Activity Settings System - Implemented comprehensive activity management feature allowing admin to upload up to 3 promotional images via URL, configure activity title/description/button text, enable/disable activities, with responsive display in client activity center automatically adapting to different device sizes
- January 9, 2025. Database Connection Pool Optimization - Fixed occasional database crash issues by optimizing connection pool configuration: increased max connections (10→20), extended idle timeout (10s→30s), added connection timeout (10s), enabled poolQueryViaFetch for Neon optimization, implemented graceful shutdown handling for proper connection cleanup, and added error event monitoring
- January 9, 2025. Project Cleanup - Removed 185 unused image files from attached_assets folder (reduced from 188 to 3 files), deleted obsolete files including admin-login.tsx, soundEffects.ts, and imageOptimizer.ts from old internal game system, significantly reduced project size by ~50MB while maintaining all active functionality
- January 8, 2025. Unified Game User Identification - Implemented MD5 hash-based user identification system to handle Chinese usernames compatibility with external game API, using pattern "u_" followed by first 8 characters of MD5 hash to ensure uniqueness while avoiding character encoding issues
- January 8, 2025. Fixed Balance Transfer User Mismatch - Resolved critical issue where balance transfers used different user identifiers than game launches, unified all operations to use username-based hashing ensuring consistency between deposit/withdraw operations and game access
- January 8, 2025. Complete User-Game Mapping System - Implemented comprehensive user_game_mapping table and storage functions to maintain persistent mapping between userId, username, and gameUserCode, ensuring all game callbacks correctly identify users through getUserByGameCode function, fixing critical data consistency issues across the entire platform
- June 28, 2025. Initial setup - Complete casino gaming platform with PG electronic games and WG fishing games
- June 28, 2025. Database integration - Added PostgreSQL database with full data persistence, user accounts, game history, and session management
- June 28, 2025. Mobile optimization - Implemented 3-column mobile layout for game cards, removed unnecessary floating menu button, added AG games "Coming Soon" placeholder
- July 4, 2025. 3D Visual Upgrade - Implemented CSS 3D Transform effects for Fortune Tiger slot machine, integrated 8 professional image assets from user, optimized image rendering and symbol ordering by value hierarchy
- July 5, 2025. Golden Theme Implementation - Applied golden warship background theme across entire interface, enhanced game components with golden borders and 3D text effects, optimized font clarity for mobile devices
- July 5, 2025. Registration Bonus Removal - Completely removed new user registration bonus (1000 coins), updated both memory storage and database schema to set initial balance to 0.00, removed promotional content from activity center
- July 5, 2025. Global Transparent Background - Implemented fully transparent sidebar and header backgrounds, integrated golden button graphics across all UI elements, achieved seamless global background penetration throughout entire interface
- July 5, 2025. Fortune Tiger Game Logic Enhancement - Implemented fixed payout tables with 3/4/5 symbol combinations, added weighted symbol distribution (Fortune God 5%, Tiger 15%, etc.), integrated Wild and Scatter special symbols with free spin mechanics, added 9 paylines (horizontal/diagonal/V-shape/Z-shape), created backend APIs for adjustable RTP and game settings
- July 5, 2025. Mobile Authentication Fix - Fixed mobile browser authentication issue by adding Authorization header to all API requests alongside cookie-based auth, ensuring both PC and mobile platforms can authenticate properly
- July 5, 2025. Admin Panel Authentication - Implemented dedicated admin authentication system with login form directly in /admin route, separate isAdmin middleware for all admin API endpoints, persistent session-based authentication with default credentials (admin/casino888), logout functionality, and automatic session checking on page load
- July 5, 2025. RTP Control Enhancement - Adjusted RTP range to 75%-85% for tighter control over game returns, removed RTP display from player-facing interfaces (GameCanvas), maintained backend RTP functionality for admin control, implemented comprehensive RTP mechanism through symbol weights and payout tables
- July 5, 2025. Team Report Feature - Added comprehensive team reporting system with recharge_records and credit_history tables for tracking all financial transactions, daily user statistics (win rate, net profit, game counts), real-time report dashboard in admin panel showing user balances/recharges/performance metrics, admin-initiated recharge functionality for testing, complete API endpoints for querying user stats and transaction history
- July 5, 2025. Balance Management Policy - Confirmed existing users retain their current balances, new users start with ¥0.00 balance, all report calculations verified accurate (win rates, profit/loss, statistics)
- July 6, 2025. Game-Specific Big Win Animations - Implemented architecture to support custom big win animations per game type, added gameType parameter to BigWinAnimation component, created themed text for Fortune Tiger game ("财神降临", "虎虎生威", etc.), prepared foundation for future game-specific animations with unique symbols and UI elements
- July 6, 2025. Auto-Spin Feature - Added auto-spin functionality to all PG slot games with pause/resume capability, automatic balance checking to stop when insufficient funds, 2-second delay between spins, custom blue/red button styling with animation effects, seamless integration with existing spin logic and error handling
- July 6, 2025. Mahjong Game Alternating Scroll Animation - Updated "麻将糊了" game to use alternating vertical scroll animation (odd columns scroll up, even columns scroll down), keeping same 5x3 grid structure as other games but with unique visual effect, added CSS @keyframes mahjong-scroll-up/down animations with translateY transform and opacity transitions, maintained consistent game mechanics and multipliers for fairness
- July 6, 2025. Animation Reset Fix - Fixed mahjong alternating scroll animation issue where animation only worked on first spin by adding spinKey state and key prop to force React to recreate reel elements on each spin, ensuring animation properly restarts every time
- July 6, 2025. Golden Theme Implementation - Changed "麻将糊了" winning highlight color from purple to golden (#FFD700) to match the overall golden theme, updated background gradients, frame borders, and symbol glows to use golden color scheme for better theme consistency
- July 6, 2025. Continuous Scrolling Animation - Implemented true slot machine behavior with continuous scrolling reels that never stop, click spin to stop at winning positions (not restart), added staggered stopping effect for each reel, maintained alternating up/down scroll for mahjong game
- July 6, 2025. Currency Display Standardization - Changed all currency displays from "元" to "金币" across the entire application, including game rules, win notifications, and bet displays, ensuring consistent virtual currency terminology throughout the platform
- July 6, 2025. Currency Symbol Update - Changed all currency displays from "金币" (coins) to ¥ symbol across all game rules, win notifications, and betting interfaces for cleaner, more professional appearance
- July 6, 2025. Dynamic Game Rules System - Implemented automatic game rule generation based on symbol IDs and payout tables, all games now display visual-only rules with symbol icons and payouts (no text descriptions), Wild/Scatter shown in English only, supports future games to auto-generate rules
- July 6, 2025. Performance Optimization - Completed major performance improvements: converted all Mahjong game PNG images to WebP format (90%+ size reduction, from 1.3MB to 47.2KB), synchronized frontend/backend symbol file paths for consistency, removed filter effects during spinning to eliminate color shifting issue, accelerated Mahjong alternating scroll animation (3s→1.2s) for smoother gameplay
- July 6, 2025. Animation Optimization - Removed unnecessary animations from header components to save resources: disabled ImpressiveEffects win animations, removed pulse animation from gradient overlays, removed bounce animation from game title when winning, significantly reducing GPU usage during gameplay
- July 6, 2025. Mahjong Win Notification - Added custom win notification for "麻将糊了" game using golden tiger icon, displaying "麻将糊了！" text when winning, similar to Fortune Tiger's win notification system
- July 6, 2025. 3D Demo Feature - Created CSS 3D cylindrical reel demo component (Slot3DDemo.tsx) showcasing potential visual upgrade using pure CSS transforms, added and then removed 3D demo button per user request, maintaining focus on performance and stability
- July 6, 2025. Major Architecture Shift - Complete pivot from internal game development to external PG game API integration, removed all internal game code including SlotGame, GameCanvas, game services, and game-related APIs, updated GameContext for external game integration, prepared platform for iframe embedding and webhook callbacks
- July 6, 2025. Complete Game Code Cleanup - Removed all remaining game components (FishingGame, BigWinAnimation, WinNotification, game utilities), cleaned up admin panel to retain only team reporting functionality, removed game-related database queries, platform now fully prepared for external game provider integration
- July 9, 2025. Financial Management System - Implemented comprehensive financial management interface in admin panel with withdrawal_records table, recharge/withdrawal statistics with time filtering (today/week/month), user search functionality, detailed transaction history display, and complete API endpoints for financial data queries
- July 9, 2025. Customer Service Settings Implementation - Completed functional customer service settings system with database table (customer_service_settings), admin panel configuration interface for online/telegram links and content, dynamic loading in customer service center that displays configured links as buttons, and API endpoints for settings management
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```