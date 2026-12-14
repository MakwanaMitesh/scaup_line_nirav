# DEVELOPMENT STATUS — NIRAV PLATFORM

## Current Phase: Step 18 Completed (Production Deployment and Final Documentation)

### 1. Step 18 Production Readiness & Hardening Completed
- [x] **Frontend Production Optimization & Code Splitting**:
  - Implemented `React.lazy()` and `Suspense` with bespoke page loaders across all page components in both `frontend-admin` and `frontend-customer`.
  - Configured Vite `rollupOptions.output.manualChunks` splitting chunks into `vendor` (React, ReactDOM, React Router), `lucide` (icons), and `axios`.
  - Initial bundle size reduced from 633 kB down to 8.85 kB (`index.js`), with individual page chunks loaded on demand (2 kB - 33 kB).
  - Configured zero-hardcoding production API URLs using `import.meta.env.VITE_API_BASE_URL` with relative reverse proxy fallback.
  - Eliminated all hardcoded `http://localhost:5001` occurrences across components and services.
- [x] **Backend Production Hardening**:
  - Environment-aware logging with `morgan` (`combined` in production, `dev` in development).
  - Secure production CORS whitelist supporting `ALLOWED_ORIGINS` environment variable with credentials support.
  - HTTP security headers via `helmet` and IP rate-limiting (`express-rate-limit`) on auth (50 req / 15m) and API (2000 req / 15m).
  - Dual healthcheck endpoints (`/health` and `/api/health`) for load balancer health probes.
  - Graceful shutdown handling (`SIGTERM` / `SIGINT`) cleanly closing HTTP server and disconnecting Prisma PostgreSQL connection pools.
- [x] **PostgreSQL & Prisma Production Management**:
  - Versioned migration baselining applied via `prisma migrate deploy` (`Database schema is up to date!`).
  - Indexed primary query paths: `enquiryNumber`, `phone`, `email`, `quotationNumber`, `status`, `createdAt`.
  - Automated PostgreSQL backup strategy: created `scripts/backup-db.sh` (timestamped `pg_dump` with gzip compression and 30-day retention) and `scripts/restore-db.sh` for disaster recovery. Tested and verified producing 44KB compressed database archives.
- [x] **Media & File Storage Architecture**:
  - `mediaService.js` configured for production Cloudinary credentials with fallback to secure `/uploads`.
  - Multi-file handling with Multer: whitelisted images (`JPG`, `PNG`, `WEBP`) and vector design documents (`PDF`, `AI`, `PSD`, `CDR`, `ZIP`) with 50MB bound.
- [x] **Comprehensive Production Documentation**:
  - Exhaustive `README.md` created covering monorepo architecture, prerequisites, installation steps, PostgreSQL setup, Prisma migration commands, master admin setup, PM2 process management, and complete Nginx reverse proxy configuration with SSL.
  - Documented `.env.example` templates created across backend, admin frontend, customer frontend, and root.
- [x] **Step 18 Final Verification Test Suite (`test_step18_final_production_verification.js`)**:
  - Verified all 11 critical production criteria against live services with **100% PASS (11/11)**:
    1. Customer website works (HTTP 200).
    2. Admin panel works (HTTP 200).
    3. Categories are dynamic (retrieving 25 categories from PostgreSQL).
    4. Multiple images work (gallery associations).
    5. Dynamic forms work (retrieving dynamic custom fields).
    6. Enquiries are saved (atomic transactional commit).
    7. WhatsApp integration works (valid click-to-chat deep link).
    8. Quotations work (calculation, itemization, and PDF generation).
    9. Design approval works (sequential proof upload & explicit approval).
    10. Printing workflow works (press assignment & Quality Check inspection).
    11. Courier management works (packaging, AWB tracking, delivery confirmation).

---

## Previous Phase: Step 17 Completed (Complete Security Audit and Application Testing)

### 1. Step 17 Features & Security Audit Completed
- [x] **Comprehensive Security Hardening & Defenses**:
  - **Admin Authentication & JWT Validation**: Protected routes require valid Bearer token (`verifyToken`). Tampered/malformed/missing tokens immediately yield `401 Unauthorized` (`SEC-1` verified).
  - **Password Hashing**: Verified `bcrypt` with salt rounds ($2a$/$2b$, 60-char length) protecting stored administrative credentials (`SEC-2` verified).
  - **Protected APIs & Role-Based Access Control (RBAC)**: `requireRole(['SUPER_ADMIN', 'ADMIN'])` guards high-privilege endpoints against unauthorized roles (`SEC-3` verified).
  - **SQL & Parameter Injection Defense**: 100% Prisma parameterized query layer ensuring all search queries, filters, and dynamic fields are immune to SQL injection attacks (`SEC-4` verified).
  - **Cross-Site Scripting (XSS) Protection**: Strict payload validation, JSON responses, and parameterized models preventing stored/reflected XSS (`SEC-5` verified).
  - **File Upload Security & Bounds**: Strict MIME-type whitelisting (PDF, JPG, PNG, WEBP), 15MB file size ceiling, and explicit rejection of prohibited extensions (.exe, .sh, .bat) via Multer error handling (`SEC-6` verified).
  - **Rate Limiting & HTTP Security Headers**:
    - `helmet` configured with `crossOriginResourcePolicy: { policy: "cross-origin" }`, `nosniff`, and secure frame protections (`SEC-7` verified).
    - `express-rate-limit` installed with an authentication limiter (50 attempts per 15 min) and general API limiter (2000 requests per 15 min).
  - **Data Scrubbing & Error Shielding**: Meta Cloud API tokens and sensitive credentials scrubbed from public endpoints; stack traces hidden from clients in production.
- [x] **Full Functional Test Suite (26 Workflows Verified 100% Against Live PostgreSQL & APIs)**:
  - `WF-01`: Admin login authentication with JWT generation.
  - `WF-02`: Category creation with slug generation and metadata.
  - `WF-03`: Category editing and description updates.
  - `WF-04`: Category activation and deactivation toggle.
  - `WF-05`: Multiple category image upload with display order.
  - `WF-06`: Category image reordering (`reorderCategoryImages`).
  - `WF-07`: Dynamic Form Builder: text, number, select, radio, and file fields.
  - `WF-08`: Customer category browsing and active status filtering.
  - `WF-09`: Multiple category cart/service selection.
  - `WF-10`: Dynamic form validation (required checks, numeric bounds).
  - `WF-11`: Reference/artwork file attachments.
  - `WF-12`: Customer atomic transactional enquiry submission (`#ENQ-...`).
  - `WF-13`: WhatsApp message generation with phone normalization and URL encoding.
  - `WF-14`: Customer management: search, filters, and unified enquiry/order history.
  - `WF-15`: Enquiry management: status transitions, internal notes, WhatsApp links.
  - `WF-16`: Quotation generation with multi-line items and server-side calculations.
  - `WF-17`: Quotation PDF generation with branding and itemized breakdown.
  - `WF-18`: Order conversion with advance payment recording and duplicate conversion prevention.
  - `WF-19`: Design upload (first version with artwork files and specs).
  - `WF-20`: Design revisions (sequential version tracking v1 -> v2).
  - `WF-21`: Customer design approval recording and WhatsApp proofing link.
  - `WF-22`: Printing production assignment, press scheduling, and 5-stage lifecycle.
  - `WF-23`: Quality Check inspection (Pass/Fail criteria, defect remarks, reprint loop).
  - `WF-24`: Packaging management (dimensions, gross weight, photo proofs, ready status).
  - `WF-25`: Courier tracking (carrier selector, AWB tracking link, 8-stage statuses, delivery confirmation).
  - `WF-26`: Executive business reports and database-driven settings configuration.
- [x] **Cross-Device Responsive UI & Build Verification**:
  - Mobile Drawer & Hamburger Navigation added in `AdminLayout.jsx` and `Header.jsx`.
  - Responsive breakpoints tested across Desktop (`>=1024px`), Laptop (`1024px`), Tablet (`768px-1023px`), and Mobile (`<768px`).
  - Production builds verified with exit code 0 (`npm run build` on both `frontend-admin` and `frontend-customer`).
- [x] **Automated Verification Script**:
  - `test_step17_security_and_functional.js`: Executed all 7 security checks and 26 functional workflows with 100% success rate (exit code 0).

---

## Previous Phase: Step 16 Completed (Reports and Business Settings)

### 1. Step 16 Features Completed
- [x] **PostgreSQL Schema Enhancements (`model BusinessSetting`)**:
  - `businessLogo`: Storage for brand logo image URL or uploaded file.
  - `contactNumber`: Direct voice/customer support telephone number.
  - `gstNumber`: Legal GSTIN identification number.
  - `legalEntityName`: Registered corporate/LLP entity name.
  - `defaultGstPercent`: Commercial tax default (18%).
  - `socialLinks`: JSON object with Instagram, Facebook, LinkedIn, Twitter/X, and YouTube URLs.
  - `defaultQuotationTerms`: Customizable default quotation terms & conditions text.
  - `currency` & `currencySymbol`: Currency configuration (`INR`, `₹`).
  - `timezone`: Standard business timezone (`Asia/Kolkata`).
- [x] **Database-Driven Settings Architecture**:
  - `settingsController.js`: Full admin CRUD (`PUT /api/admin/settings`) and public sanitized endpoint (`GET /api/settings` and `GET /api/public/settings`).
  - Zero hardcoding: Frontend customer website and admin portal dynamically source all business names, logos, addresses, contact details, GST, and WhatsApp numbers from PostgreSQL.
  - Protected API keys: Sensitive Meta Cloud API tokens are strictly scrubbed from public endpoints.
  - `SettingsContext.jsx`: React context in customer portal providing reactive settings and WhatsApp links.
- [x] **Executive Reporting & Business Intelligence Engine (`reportService.js` & `reportController.js`)**:
  - Real database queries and calculations using atomic Prisma aggregations.
  - **Volume & Pipeline Counters**: Total enquiries, converted enquiries with conversion rate %, total production orders, completed deliveries, cancelled leads.
  - **Financial Metrics**: Total quotation pipeline (₹), Confirmed order revenue (₹), Received bank/UPI payments (₹), Outstanding balance due (₹).
  - **Date Range Filters**: Presets (`TODAY`, `7_DAYS`, `30_DAYS`, `THIS_MONTH`, `THIS_YEAR`, `ALL`) + Custom Start and End date range selectors.
  - **Category Filter & Performance Breakdown**: Orders count, total revenue, and percentage revenue share for each service category with visual progress indicators.
  - **12-Month Performance Trends**: Chronological month-by-month matrix tracking enquiry intake, completed orders, and revenue realization.
  - **Printing Production Summary**: Live status distribution across all 5 press states (`WAITING_FOR_PRINTING`, `PRINTING_STARTED`, `PRINTING_IN_PROGRESS`, `PRINTING_COMPLETED`, `PRINTING_ON_HOLD`).
  - **Courier Logistics Manifest**: Live distribution across all 8 courier statuses (`READY_FOR_DISPATCH`, `SHIPMENT_BOOKED`, `SHIPPED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELIVERY_FAILED`, `RETURNED`).
- [x] **Salespro-Themed Admin Interfaces**:
  - `Reports.jsx`: Executive reporting suite with KPI summary cards, date preset pills, category dropdown, visual category breakdown table, 12-month matrix, and operational press & courier matrices.
  - `Settings.jsx`: 5 organized tabs (`General & Profile`, `Address & GST`, `Social Media`, `Quotation Terms`, `WhatsApp Templates & Cloud API`) with logo preview/uploader and live smartphone click-to-chat simulator.
  - Mounted `/reports` route in `App.jsx`.
- [x] **Automated Verification**:
  - `test_step16_reports_settings.js`: Verified all 10 test suites end-to-end against live database and APIs.

---

## Previous Phase: Step 15 Completed (Packaging and Courier Management)

### 1. Step 15 Features Completed
- [x] **PostgreSQL Schema Enhancements**:
  - `model PackagingRecord`: Added `packagingImages` (string array of photo evidence URLs), `startedAt` (commencement timestamp), `completedAt`, and `updatedAt` tracking.
  - `enum CourierStatus`: Extended to include all 8 required statuses: `READY_FOR_DISPATCH`, `SHIPMENT_BOOKED`, `SHIPPED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELIVERY_FAILED`, and `RETURNED`.
  - `model CourierDelivery`: Added `customCourierName` (for custom/local carriers), `dispatchedAt` (actual dispatch date), `recipientContact`, `deliveryNotes`, and `statusHistory` (JSON audit trail of status transitions).
- [x] **Courier & Logistics Service (`courierService.js`)**:
  - Auto-generation of direct carrier tracking URLs based on AWB and carrier patterns (Blue Dart, Delhivery, DTDC, FedEx, Trackon, Shree Tirupati, Speed Post, etc.).
  - 5 Standard WhatsApp Notification Templates with phone normalization and URL encoding:
    1. *Order Ready for Dispatch* (QC Passed, box count, weight, and delivery destination summary).
    2. *Order Shipped* (Carrier name, AWB number, direct tracking link, dispatch date, and estimated delivery).
    3. *Tracking Number Update* (Carrier and AWB update notice).
    4. *Delivery Status Update* (Real-time in-transit / out-for-delivery alerts).
    5. *Order Delivered* (Delivery timestamp, destination, and satisfaction feedback request).
  - Pluggable `shiprocketAdapter` class scaffold ready for future Shiprocket API activation.
- [x] **Logistics Backend Controller (`logisticsController.js`)**:
  - `GET /api/admin/logistics/packaging`: Filter and search packaging orders with QC validation check.
  - `POST /api/admin/logistics/packaging/:enquiryId/start`: Marks packaging as Started (`status: 'IN_PACKAGING'`). Strictly blocks unapproved orders.
  - `POST /api/admin/logistics/packaging/:enquiryId/complete`: Marks packaging as Completed (`status: 'PACKAGED'`), records dimensions, boxes, gross weight, notes, photos, and auto-transitions `Enquiry.status` to `READY_TO_DISPATCH`.
  - `POST /api/admin/logistics/packaging/:enquiryId/photos`: Uploads/attaches consignment box photos.
  - `GET /api/admin/logistics/courier`: Search and filter shipments across all 8 statuses and carriers.
  - `POST /api/admin/logistics/courier/:enquiryId/book`: Saves courier carrier, AWB, auto-generated tracking link, and dispatch dates.
  - `PATCH /api/admin/logistics/courier/:enquiryId/status`: Transitions status across the 8-stage lifecycle and appends audit record to `statusHistory`.
  - `POST /api/admin/logistics/courier/:enquiryId/confirm-delivery`: Confirms delivery, records actual delivery timestamp and recipient signature note, updating order status to `DELIVERED`.
  - `GET /api/admin/logistics/courier/:enquiryId/whatsapp/:templateType`: Generates prefilled WhatsApp text and `wa.me` links on demand.
- [x] **Salespro-Themed Admin Interface**:
  - `PackagingManagement.jsx`: 4 metric cards (*Ready for Packing*, *In Packaging*, *Packaged & Boxed*, *Total Consignments*), status filter pills, search bar, and interactive `PackagingModal.jsx` (box dimensions presets, weight, photo gallery, and 1-click customer WhatsApp notice).
  - `CourierManagement.jsx`: 4 metric cards (*Ready to Dispatch*, *Active In-Transit*, *Out for Delivery*, *Delivered Orders*), 8 status filter pills, carrier dropdown, search by AWB / customer / city, and interactive `ShipmentModal.jsx` (carrier selector, AWB tracking link generator with live test action, status transition dropdown, delivery confirmation recorder, and 5-template WhatsApp notification center).
  - Mounted routes `/packaging` and `/courier-management` in `App.jsx`.
- [x] **Automated Verification**:
  - `test_step15_packaging_courier.js`: Verified all 10 test suites end-to-end against live database and APIs.

---

## Previous Phase: Step 14 Completed (Printing Production and Quality Management)

### 1. Step 14 Features Completed
- [x] **PostgreSQL Schema Enhancements**:
  - `enum PrintJobStatus`: Added all 5 required statuses: `WAITING_FOR_PRINTING`, `PRINTING_STARTED`, `PRINTING_IN_PROGRESS`, `PRINTING_COMPLETED`, and `PRINTING_ON_HOLD`.
  - `PrintJob` model: Added `assignedOperator`, `expectedCompletionDate`, `reprintCount` (default 0), `startedAt`, and `completedAt`.
  - `enum QCStatus`: Enhanced with `PENDING`, `PASSED`, `FAILED`, and `REJECTED_REPRINT`.
  - `QualityCheck` model: Added `remarks`, `qcImages` (inspected photo evidence string array), `reprintedAt` timestamp, and `reprintReason`.
- [x] **Printing Production Backend (`productionController.js`)**:
  - `GET /api/admin/production/printing`: Filter and search active print jobs with machine assignments, sheet counters, and status badges.
  - `GET /api/admin/production/printing/:id`: Detailed view of job with approved design artwork, paper & plate configurations.
  - `POST /api/admin/production/printing/:id/assign`: Assign press machine, operator, expected completion date, paper stock, and plate setups.
  - `PATCH /api/admin/production/printing/:id/status`: Manage the 5-stage lifecycle (`WAITING_FOR_PRINTING`, `PRINTING_STARTED`, `PRINTING_IN_PROGRESS`, `PRINTING_COMPLETED`, `PRINTING_ON_HOLD`).
  - **Design Approval & Advance Gatekeeper**: Blocks print start if design is unapproved or advance payment is unsatisfied.
  - **Automated QC Handoff**: Marking a print job as `PRINTING_COMPLETED` automatically initializes a `QualityCheck` record (`status: PENDING`) and updates order status to `QC_IN_PROGRESS`.
- [x] **Quality Control & Reprint Loop Backend (`productionController.js`)**:
  - `GET /api/admin/production/quality`: Search and list QC inspections with pass/fail ratios and defect logs.
  - `POST /api/admin/production/quality/:id/inspect`:
    - When `PASSED`: Marks QC as `PASSED`, records inspection date and inspector notes, transitioning order status to `QC_PASSED` (authorizing Packaging).
    - When `FAILED`: Marks QC as `FAILED`, saves defect remarks & inspection photos, increments `PrintJob.reprintCount`, resets `PrintJob.status` back to `WAITING_FOR_PRINTING` (with 0 sheets printed), and returns `Enquiry.status` to `PRINT_QUEUE` for complete production transparency.
- [x] **Strict Packaging Gatekeeper (`operationController.js`)**:
  - Guard in `updatePackaging`: Prohibits any packaging updates unless `QualityCheck.status === 'PASSED'`, returning `HTTP 400 Bad Request: "Packaging blocked: Order cannot move to Packaging until Quality Check has been explicitly PASSED by the inspector."`.
- [x] **Salespro-Themed Admin Interface**:
  - `PrintingManagement.jsx`: 5 metric cards (*Total Print Jobs*, *Waiting for Press*, *Running / Started*, *Press Completed*, *Jobs on Hold*), status filter pills, search bar, and interactive `PrintJobModal.jsx` for scheduling, press machine selection, operator assignment, and progress sheet tracking.
  - `QualityCheck.jsx`: 4 metric cards (*Pending Inspection*, *Passed Inspection*, *Failed / Reprints*, *Pass Rate %*), compliance indicators, search, and `QualityCheckModal.jsx` with a 4-point inspection checklist (Color Matching, Finishing & Cutting, Paper & Material, Registration & Alignment), defect photo uploader, and instant Pass / Fail decision actions.
  - `StatusBadge.jsx`: Unified badge themes for all printing and quality check statuses.
  - `App.jsx`: Mounted `/printing-management` and `/quality-check` routes.
- [x] **Automated Verification**:
  - `test_step14_production_qc.js`: Verified all 9 test suites end-to-end against live database and APIs.

---

## Previous Phase: Step 09 Completed (Complete Customer Enquiry System)

### 1. Step 09 Features Completed
- [x] **ServiceType Schema & Normalization**:
  - `enum ServiceType`: Added `DESIGN_AND_PRINTING`, `ONLY_DESIGNING`, `ONLY_PRINTING` to PostgreSQL schema.
  - Attached to each `EnquiryItem` record with automated normalization and display labels.
- [x] **Interactive Customer Service Type Selector (`CategoryDetail.jsx`)**:
  - Three distinct service options with badges and descriptions:
    - `Design + Printing` ("Recommended": Graphic layouts, proofing, offset/digital printing & door delivery)
    - `Only Designing` (Custom vector design, typography & open source files AI/PDF)
    - `Only Printing` (Customer provides ready artwork; plate verification, printing, finishing)
  - Automatically added into multi-service enquiry basket.
- [x] **Multi-Service Enquiry Cart & Review (`Cart.jsx`)**:
  - Allows reviewing all selected services, quantities, dynamic field answers, and uploaded reference attachments.
  - Per-item Service Type switcher directly within the cart.
  - Production quantity adjustment stepper (`-`, direct number input, `+`).
  - Item removal with instant state update.
  - Quick "+ Add another category / service" link returning to service catalogue.
- [x] **Customer & Delivery Information Capture**:
  - Full Name (required)
  - WhatsApp Phone Number (required)
  - Email Address (optional)
  - Company / Brand Name (optional)
  - Delivery Street Address (Doorstep courier)
  - City, State, and Postal Code (PIN code)
  - General urgency and turnaround instructions
  - Zero login / account requirement for frictionless conversion.
- [x] **Robust Backend Transaction & Duplicate Prevention (`enquiryController.js`)**:
  - Wrapped in atomic PostgreSQL `prisma.$transaction`.
  - Duplicate prevention intercepting identical rapid clicks from the same phone number within 45 seconds without creating duplicate database rows.
  - Comprehensive prefilled WhatsApp Click-to-Chat deep link generated with formatted delivery details and service scopes.
  - Public tracking & confirmation endpoint `GET /api/enquiries/track/:enquiryNumber`.
- [x] **Dedicated Customer Confirmation Screen (`EnquiryConfirmation.jsx`)**:
  - Clean creative print studio aesthetic.
  - Prominent Reference ID badge (e.g. `ZW-513`).
  - Direct "Chat with Print Specialist on WhatsApp" primary button.
  - "Print / Save PDF" browser action.
  - 5-Stage Live Production Lifecycle Tracker (Enquiry Received -> Custom Quotation -> Design Proofing -> Offset/Digital Print -> Doorstep Courier).
  - Itemized service breakdown with dynamic specification snapshot table.

---

## Previous Phase: Step 08 Completed (Dynamic Category Form Builder)

### 1. Step 08 Features Completed
- [x] **CategoryFormField Schema Extension**:
  - `fieldType`: Extended enum to support all 9 required types (`TEXT`, `TEXTAREA`, `NUMBER`, `SELECT`, `RADIO`, `CHECKBOX`, `MULTI_SELECT`, `FILE`, `DATE`).
  - Validation bounds: `minVal`, `maxVal` (numeric limits) and `minLen`, `maxLen` (string character bounds).
  - Flags: `isRequired`, `isActive`, `isDeleted` (soft deletion flag protecting historical data).
  - Helper & defaults: `placeholder`, `defaultValue`, `helpText`, `options` (JSON array of strings/objects).
- [x] **Backend Form Builder REST APIs (`formBuilderController.js`)**:
  - `GET /api/admin/form-builder/categories`: Category stats with total and active field counts.
  - `GET /api/admin/form-builder/categories/:categoryId/fields`: Retrieve all non-deleted fields sorted by `sortOrder`.
  - `POST /api/admin/form-builder/categories/:categoryId/fields`: Add custom field with auto-generated unique machine key.
  - `PUT /api/admin/form-builder/fields/:fieldId`: Update field configuration, bounds, and options.
  - `POST /api/admin/form-builder/fields/:fieldId/duplicate`: 1-click clone generating unique identifier (`_copy`).
  - `PATCH /api/admin/form-builder/fields/:fieldId/toggle-status`: Instant active/inactive visibility toggle.
  - `DELETE /api/admin/form-builder/fields/:fieldId`: Soft deletion archiving machine key and preserving customer enquiry answers.
  - `POST /api/admin/form-builder/categories/:categoryId/reorder`: Persist custom display sequence.
  - `POST /api/admin/form-builder/categories/:categoryId/preset`: Apply pre-configured industry suites.
- [x] **Server-Side Dynamic Validation & Historical Preservation (`enquiryController.js`)**:
  - Validates all active required fields on submission (`400 Bad Request` with clear field label message).
  - Validates numeric bounds (`minVal`, `maxVal`) and string length limits (`minLen`, `maxLen`).
  - Stores immutable `_answersSnapshot` (`fieldId`, `fieldName`, `label`, `fieldType`, `value`, `displayValue`) in `EnquiryItem.formValues` alongside raw keys.
  - Historical answers remain completely intact and legible in admin order view even if a field is modified or soft-deleted later.
- [x] **Admin Dynamic Form Builder UI (`FormBuilder.jsx`)**:
  - Faithful Salespro aesthetic: 3-column layout (Categories Selector, Center Field Builder & Reorder, Right Live Customer Preview).
  - Add & Edit Modal with full field configuration: Label, machine key, 9 field types, dynamic options chip manager, placeholder, help text, min/max limits, required toggle, active switch.
  - One-click field duplication and move up/down sequence reordering.
  - Live interactive preview simulating customer experience in real time (Desktop & Mobile modes).
  - Industry presets modal for Visiting Card, Wedding Card, Banner, and Packaging Box.
- [x] **Customer Website Dynamic Rendering (`DynamicFormEngine.jsx`)**:
  - Clean creative print studio aesthetic (`#202020`, `#E87532`, `#F7F6F3`).
  - Automatic rendering of all 9 field types from database: Dropdowns, radio button groups, multi-select pill tags, text, numbers with min/max, textareas, checkboxes, date pickers, and per-field file uploads.
  - Inactive fields are automatically omitted; zero hardcoding.

---

## Previous Phase: Step 07 Completed (Category Image Gallery Management)

### 1. Features Completed
- [x] **CategoryImage Schema Extension**:
  - `publicId`: Cloudinary unique asset identifier for automated cleanup upon replacement or deletion.
  - `title`: Image title / headline.
  - `caption`: Description / alt text.
  - `sortOrder`: Display sequence for custom sorting & drag-and-drop.
  - `isFeatured`: Category cover selection flag.
  - `isActive`: Toggle visibility on the public customer website.
  - `createdAt` and `updatedAt` timestamps.
- [x] **Cloudinary & Storage Service Integration (`mediaService.js`)**:
  - Direct Cloudinary uploader with transformation optimizations (`quality: auto:best`, `fetch_format: auto`).
  - Graceful local disk fallback for offline development.
  - Automatic cleanup of prior Cloudinary / disk assets upon image replacement or deletion.
  - Whitelisting validation for `JPG`, `JPEG`, `PNG`, and `WebP` files up to `20MB`.
- [x] **Category Image Gallery REST APIs**:
  - `GET /api/admin/categories/:id/images`: Fetch all gallery items sorted by display order.
  - `POST /api/admin/categories/:id/images/upload`: Multi-file / single-file upload with progress tracking.
  - `PUT /api/admin/categories/images/:imageId`: Update title, caption, featured cover status, and active toggle.
  - `POST /api/admin/categories/images/:imageId/replace`: Replace file on Cloudinary while preserving metadata.
  - `POST /api/admin/categories/:id/images/reorder`: Persist custom display sequence.
  - `DELETE /api/admin/categories/images/:imageId`: Delete database record and purge Cloudinary storage.
- [x] **Admin Gallery Management Interface (`CategoryImages.jsx`)**:
  - Category selector dropdown with live image counts.
  - Responsive visual grid cards displaying badge `#`, featured star tag, and active status indicators.
  - Single & bulk drag-and-drop upload modal with thumbnail previews and progress bar.
  - Move Up / Move Down display ordering controls.
  - "Set as Featured" one-click action (automatically syncs category cover).
  - Edit title/caption modal and replace image file modal.
- [x] **Customer Website Dynamic Integration (`CategoryDetail.jsx`)**:
  - Interactive stage showcase with hover navigation arrows.
  - Responsive thumbnail gallery strip with active border indicators.
  - Shows only active images in exact admin-defined sort order.
  - Admin uploads, replacements, and status changes reflect dynamically on the customer portal without code changes.

### 2. Files Modified or Created
- `backend/prisma/schema.prisma`: Extended `CategoryImage` model.
- `backend/src/services/mediaService.js`: Cloudinary storage and cleanup service.
- `backend/src/controllers/imageController.js`: Full CRUD, reorder, replace, and upload controller.
- `backend/src/routes/adminRoutes.js`: Exposed gallery routes.
- `frontend-admin/src/pages/CategoryImages.jsx`: Dedicated image gallery management view.
- `frontend-admin/src/App.jsx`: Connected `/category-images` route.
- `frontend-customer/src/pages/CategoryDetail.jsx`: Upgraded customer product gallery with carousel, thumbnail strip, and captions.

### 3. Tests & Verification
- Upload test: Uploaded sample image with metadata to visiting card category (`201 Created`).
- Featured Cover test: Promoted uploaded image to featured cover and verified database persistence.
- Public customer reflection test: Confirmed image was dynamically served via `/api/categories/visiting-card`.
- Deletion & cleanup test: Deleted image and verified database & storage removal.
- Build test: `npm run build` in both `frontend-customer` and `frontend-admin` passed with 0 errors.

---

## Step 11: Complete Customer & Enquiry Management Module

### 1. Key Implementation Highlights
- [x] **PostgreSQL Schema Enhancements**:
  - Extended `EnquiryStatus` enum with standard lead qualification statuses: `NEW`, `CONTACTED`, `REQUIREMENT_DISCUSSION`, `QUOTATION_PENDING`, `QUOTATION_SENT`, `CONVERTED_TO_ORDER`, `NOT_INTERESTED`, and `CANCELLED`.
  - Maintained backward compatibility with production lifecycle stages (`DESIGN_IN_PROGRESS`, `PRINT_QUEUE`, `QC_PASSED`, `DISPATCHED`, `DELIVERED`).
  - Added indexes on `phone`, `email`, and `city` for fast lookups.
- [x] **Customer Management Backend (`customerController.js`)**:
  - `GET /api/admin/customers`: Paginated customer directory with search across name, email, phone, company, and city, plus city filtering.
  - `GET /api/admin/customers/:id`: In-depth customer dossier returning total orders, total spend (sum of confirmed payments), previous enquiries, and chronological communication history.
  - `PUT /api/admin/customers/:id`: Safe contact details updater with duplicate phone normalization and detection.
  - `POST /api/admin/customers/:id/notes`: Logs staff communication events into the activity timeline.
- [x] **Enquiry Management Backend (`enquiryController.js`)**:
  - `GET /api/admin/enquiries`: Paginated enquiry list with multi-parameter filtering (enquiry number, customer name, phone number, category, status, date range) and automatic WhatsApp deep links.
  - `GET /api/admin/enquiries/:id`: Detailed view including items, category specifications snapshot (`_answersSnapshot`), reference artwork file links, and activity timeline.
  - `PATCH /api/admin/enquiries/:id/status`: Transitions status across the 8-state workflow and creates an activity timeline entry.
  - `POST /api/admin/enquiries/:id/notes`: Appends internal staff notes and logs the acting staff member.
- [x] **Salespro-Themed Admin Interface**:
  - `Customers.jsx`: Customer table with avatar badges, search bar, city filter, customer edit modal, direct WhatsApp Click-to-Chat trigger, and comprehensive customer profile modal with 3 tabs: Previous Enquiries, Contact & Delivery Info, and Communication History with "Log Note" action.
  - `Enquiries.jsx`: Full enquiry management page with search, status filters (All 8 statuses), category filter, toggle between Table View and Kanban Board View, and full integration with `OrderDetailModal.jsx`.
  - `OrderDetailModal.jsx`: Enhanced modal supporting live status changing dropdown, one-click WhatsApp chat button, reference file downloads/previews, and internal staff note logger with timeline history.
  - `App.jsx`: Mounted `/enquiries` route to `<Enquiries />`.

### 2. Files Modified or Created
- `backend/prisma/schema.prisma`: Added new enquiry statuses and indexes.
- `backend/src/controllers/customerController.js`: Full Customer CRUD and communication logger.
- `backend/src/controllers/enquiryController.js`: Enhanced enquiry filtering, status transitions, and internal note logger.
- `backend/src/routes/adminRoutes.js`: Mounted customer and enquiry management routes.
- `frontend-admin/src/pages/Customers.jsx`: Replaced placeholder with complete Customer Management UI.
- `frontend-admin/src/pages/Enquiries.jsx`: Created complete Enquiry Management view with Table and Board views.
- `frontend-admin/src/components/OrderDetailModal.jsx`: Upgraded with status updater, internal note logger, and WhatsApp chat.
- `frontend-admin/src/App.jsx`: Wired `/enquiries` to `<Enquiries />`.
- `test_step11_customer_enquiry.js`: Comprehensive 9-step automated test suite.

### 3. Verification & Test Results
- Automated verification (`node test_step11_customer_enquiry.js`): All 9 test suites passed:
  1. Admin authentication & JWT verification.
  2. Live enquiry submission via customer endpoint.
  3. Customer search by normalized phone and city filtering.
  4. Detailed customer profile, spend metrics, and WhatsApp link generation.
  5. Communication note logging into activity timeline.
  6. Customer profile update and duplicate phone protection.
  7. Enquiry search (number, customer, phone) and category/status filtering.
  8. Status transitions across `CONTACTED`, `REQUIREMENT_DISCUSSION`, `QUOTATION_PENDING`, `QUOTATION_SENT`, and `CONVERTED_TO_ORDER`.
  9. Internal staff note logging and chronological timeline persistence.
- Production build: `npm run build` in both `frontend-admin` and `frontend-customer` completed cleanly with 0 errors.


---

## Step 12: Complete Quotation Management System

### 1. Key Implementation Highlights
- [x] **PostgreSQL Schema Enhancements**:
  - Enhanced `Quotation` model with `revisionNumber`, `customerSnapshot` (JSON), `quotationDate`, breakdown charges (`designCharges`, `printingCharges`, `materialCharges`, `finishingCharges`, `additionalCharges`), `subtotal`, `discount`, `taxableAmount`, `taxPercent` (18% GST), `taxAmount`, `courierCharges`, `grandTotal`, `advanceAmount`, `remainingAmount`, `convertedToOrder` (boolean flag), `convertedAt`, `pdfUrl`, and `termsConditions`.
  - Added `QuotationItem` model supporting multiple line items with individual unit price, quantity, service finishing charges, and line totals.
  - Added `QuotationRevision` model to preserve immutable historical snapshots whenever quotations are edited or re-issued.
- [x] **Server-Side Financial Integrity Engine (`quotationService.js`)**:
  - Strictly calculates all line item totals, charges, discounts, GST tax (18%), courier fees, advance payable (50% default or customized), and balance due.
  - Rejects/discards manipulated client-side totals.
- [x] **Professional Vector PDF Generation (`pdfService.js`)**:
  - Uses `pdfkit` to generate branded, high-resolution A4 commercial quotation documents.
  - Includes company header with tagline, contact details, bill-to customer details, itemized table with specifications, commercial summary block, payment & bank account details, terms & conditions, and authorized signatory footer.
  - Stored under `/uploads/quotations/` with on-demand download endpoint `/api/admin/quotations/:id/pdf`.
- [x] **WhatsApp Sharing & Deep Links**:
  - Automatically formats commercial estimate with item breakdown, totals, advance amount, balance, terms, and direct PDF download link.
  - Generates multi-device click-to-chat links (`https://wa.me/...`).
- [x] **Strict Duplicate Conversion Guard**:
  - Endpoint `POST /api/admin/quotations/:id/convert-to-order` converts accepted quotation to a production order.
  - Sets `convertedToOrder: true`, updates Enquiry to `CONVERTED_TO_ORDER`, logs advance payment record, and initializes production stages (`PrintJob`, `QualityCheck`, `PackagingRecord`, `CourierDelivery`).
  - Blocks subsequent conversion attempts with `400 Bad Request` and detailed duplicate warning.
- [x] **Salespro-Themed Admin Interface (`Quotations.jsx`, `QuotationModal.jsx`, `QuotationDetailModal.jsx`)**:
  - Metric cards: Total Quotations, Accepted & Converted, Pending Decisions, Total Quoted Pipeline (₹).
  - Search by quote #, customer, phone, enquiry #, and filter by status (`DRAFT`, `SENT`, `ACCEPTED`, `REJECTED`, `EXPIRED`).
  - Interactive multi-item quotation builder with live financial summary recalculation.
  - Integrated detail dossier with Itemized Breakdown, Revision History, and Customer Info tabs.
  - Connected direct "Create Quotation" action into `Enquiries.jsx` and `OrderDetailModal.jsx`.

### 2. Files Modified or Created
- `backend/prisma/schema.prisma`: Enhanced `Quotation`, created `QuotationItem` and `QuotationRevision`.
- `backend/src/services/quotationService.js`: Calculation engine and WhatsApp quotation text formatter.
- `backend/src/services/pdfService.js`: Branded A4 vector PDF generator using `pdfkit`.
- `backend/src/controllers/quotationController.js`: Full Quotation CRUD, revisions, status lifecycle, order conversion, and PDF streaming.
- `backend/src/routes/adminRoutes.js`: Mounted quotation routes.
- `frontend-admin/src/pages/Quotations.jsx`: Salespro quotation directory with metric cards, filters, and actions.
- `frontend-admin/src/components/QuotationModal.jsx`: Multi-line item quotation builder modal.
- `frontend-admin/src/components/QuotationDetailModal.jsx`: Detailed dossier modal with PDF download, WhatsApp share, status updater, and order conversion.
- `frontend-admin/src/components/StatusBadge.jsx`: Added styling for quotation statuses (`DRAFT`, `SENT`, `ACCEPTED`, `REJECTED`, `EXPIRED`, `CONVERTED_TO_ORDER`).
- `frontend-admin/src/components/OrderDetailModal.jsx`: Added direct PDF and order conversion actions.
- `frontend-admin/src/pages/Enquiries.jsx`: Added direct "Create Quotation" button in enquiries table.
- `frontend-admin/src/App.jsx`: Mounted `/quotations` route.
- `test_step12_quotations.js`: Automated 9-step test suite.

### 3. Verification & Test Results
- Automated verification (`node test_step12_quotations.js`): All 9 test suites passed:
  1. Admin authentication & JWT verification.
  2. Live customer enquiry submission.
  3. Server-side commercial calculation engine: exact subtotal, discount, taxable value, 18% GST, courier charges, grand total, and advance calculations verified. Client-submitted spoofed totals ignored.
  4. Vector PDF generation verified on disk (`%PDF-` valid header, >3.8 KB).
  5. PDF download/streaming endpoint verified (`application/pdf`).
  6. WhatsApp quotation message format and `wa.me` deep links verified.
  7. Quotation revision history verified (immutable Rev-1 and Rev-2 snapshots preserved with change reason).
  8. Status transitions across `DRAFT` -> `SENT` -> `ACCEPTED`.
  9. Order conversion verified (enquiry status updated to `CONVERTED_TO_ORDER`, advance payment logged, production pipeline records initialized), and duplicate conversion attempt rejected with HTTP 400.
- Production build: `npm run build` in both `frontend-admin` and `frontend-customer` completed cleanly with 0 errors.

