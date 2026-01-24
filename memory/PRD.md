# Solstice Solar Platform - PRD

## Original Problem Statement
Build an app that caters to all stakeholders of the solar rooftop (commercial & industrial) industry with 3 core parts:
1. **AI Scanner Module** - Visual AI bot scans satellite images to identify industrial roofs, analyze solar potential, place virtual panels, attach business data, and save to lead database with map view
2. **CRM Module** - Sales partner earnings tracking, admin task management, estimates (cost/savings/ROI), RFQ/procurement system with vendor bidding
3. **Engineering Tool** - Technical data input, optimized plant design, Single Line Diagrams, Bill of Materials

## User Personas
- **Admin**: Quality control, supervision, vendor ratings, task assignment
- **Sales Partner**: Lead management, estimates, CRM pipeline, earnings tracking
- **Partner Engineer**: Technical inputs, plant design, BOM generation
- **Vendor/Manufacturer**: RFQ bidding, order fulfillment
- **Client/End User**: Project tracking, tickets, plant monitoring

## Core Requirements (Static)
- Multi-role authentication system
- AI-powered roof analysis with Gemini Vision
- Lead database with map visualization
- Estimate calculator with ROI projections
- RFQ/Bidding procurement system
- Engineering design tool with BOM
- Vendor rating system
- Client support ticketing

## What's Been Implemented (January 24, 2026)

### Backend (FastAPI + MongoDB)
- [x] JWT Authentication for all 5 roles
- [x] Complete CRUD for Leads, Estimates, RFQs, Bids, Tasks, Tickets
- [x] AI Roof Analysis endpoint (Gemini Vision integration)
- [x] Engineering Design endpoint with BOM generation
- [x] Dashboard stats by role
- [x] Vendor ratings system

### Frontend (React + Shadcn UI)
- [x] Landing page with Solstice branding
- [x] Login/Registration with role selection
- [x] Sales Partner Dashboard with earnings
- [x] Lead Database with Table + Map views
- [x] AI Scanner with mock satellite images
- [x] Estimates page with ROI calculations
- [x] RFQ Management with bidding
- [x] Task Management (Kanban style)
- [x] Engineering Tool with SLD visualization
- [x] Vendor Portal for bidding
- [x] Client Dashboard with plant monitoring
- [x] Ticket System

### Integrations
- [x] Gemini 3 Flash (Vision) - Roof analysis
- [x] Emergent LLM Key - Universal API key
- [x] MongoDB - Database

## Prioritized Backlog

### P0 (Critical - Not Blocking MVP)
- [ ] Real Google Maps integration for lead visualization
- [ ] PDF export for estimates and BOMs
- [ ] Email notifications for RFQ/bid updates

### P1 (High Priority)
- [ ] Real satellite image source (Google Maps Static API)
- [ ] Gemini Nano Banana - Virtual panel image generation
- [ ] Advanced plant monitoring dashboard with real data
- [ ] Payment integration for subscriptions

### P2 (Medium Priority)
- [ ] Mobile-responsive optimization
- [ ] Dark mode support
- [ ] Advanced analytics dashboard
- [ ] Bulk lead import/export
- [ ] Calendar integration for maintenance scheduling

### P3 (Nice to Have)
- [ ] Multi-language support
- [ ] White-label options for enterprise
- [ ] API documentation for third-party integrations
- [ ] Advanced reporting with charts

## Tech Stack
- **Frontend**: React 19, Tailwind CSS, Shadcn UI, Recharts
- **Backend**: FastAPI, Motor (MongoDB async)
- **Database**: MongoDB
- **AI**: Gemini 3 Flash (via Emergent Integrations)
- **Auth**: JWT with role-based access

## Next Tasks
1. Add PDF export for estimates
2. Integrate real map provider (Mapbox/Google Maps)
3. Add email notifications via SendGrid
4. Build mobile-responsive layouts
5. Add payment integration for premium features
