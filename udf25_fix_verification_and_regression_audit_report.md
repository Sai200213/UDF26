# Unique Delta Force Portal (`udf25`) — Fix Verification & Regression Audit Report

**Target Repository Snapshot:** `udf25` (uploaded archive `sai200213/udf25`, commit `0d5d38eed50cc20eea11118130006e88809e5874` — post-`udf23` remediation build)  
**Hostnames Covered:** `udfonline.in`, `admin.udfonline.in`, `employee.udfonline.in`  
**Baseline Audited Against:** `udf23_fix_verification_and_regression_audit_report.md` (`UDF-AUD-01` – `UDF-AUD-478`, 242 prior open items: 224 from `01`–`460` + 18 from `461`–`478`)  
**Audit Scope:** Line-by-line verification of all **478 prior findings** (including regression check of all 236 previously `FIXED` items), deep security/authorization/index/config audit of all modified code and 6 newly added Cloud Functions (**9 newly discovered regressions & findings: `UDF-AUD-479` – `UDF-AUD-487`**), and full syntax, rules, claims, index, hosting, and TypeScript import/prop integrity checks.

## 1. Overall Fix Verification & Regression Summary

### 1.1 Prior Findings (`UDF-AUD-01` – `UDF-AUD-460`) Verification

| Severity | Total | FIXED | PARTIALLY FIXED | UNFIXED | Full Fix Rate |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **CRITICAL** | 28 | 28 | 0 | 0 | 100.0% |
| **HIGH** | 190 | 171 | 18 | 1 | 90.0% |
| **MEDIUM** | 209 | 184 | 18 | 7 | 88.0% |
| **LOW** | 33 | 30 | 3 | 0 | 90.9% |
| **TOTAL** | **460** | **413** (89.8%) | **39** (8.5%) | **8** (1.7%) | **89.8%** |

### 1.2 Prior `udf23` New Findings (`UDF-AUD-461` – `UDF-AUD-478`) Verification

| Severity | Total | FIXED | PARTIALLY FIXED | UNFIXED | Full Fix Rate |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **CRITICAL** | 2 | 2 | 0 | 0 | 100.0% |
| **HIGH** | 10 | 10 | 0 | 0 | 100.0% |
| **MEDIUM** | 6 | 6 | 0 | 0 | 100.0% |
| **LOW** | 0 | 0 | 0 | 0 | — |
| **TOTAL** | **18** | **18** (100.0%) | **0** (0.0%) | **0** (0.0%) | **100.0%** |

### 1.3 Combined Prior Findings (`UDF-AUD-01` – `UDF-AUD-478`) Verification

| Severity | Total | FIXED | PARTIALLY FIXED | UNFIXED | Full Fix Rate |
| :--- | ---: | ---: | ---: | ---: | ---: |
| **CRITICAL** | 30 | 30 | 0 | 0 | 100.0% |
| **HIGH** | 200 | 181 | 18 | 1 | 90.5% |
| **MEDIUM** | 215 | 190 | 18 | 7 | 88.4% |
| **LOW** | 33 | 30 | 3 | 0 | 90.9% |
| **TOTAL** | **478** | **431** (90.2%) | **39** (8.2%) | **8** (1.7%) | **90.2%** |

- **Net Progress Since `udf23`:** **195 findings fully closed** (`177` from `UDF-AUD-01`–`460` + `18/18` from `UDF-AUD-461`–`478`), including **100% of all 30 prior CRITICAL findings** (closing the final 5 backlog CRITICALs: `UDF-AUD-03`, `UDF-AUD-05`, `UDF-AUD-06`, `UDF-AUD-25`, `UDF-AUD-136`, plus both `udf23` CRITICALs: `UDF-AUD-461`, `UDF-AUD-462`) and **100% of `UDF-AUD-421`–`478`**. Remaining open prior findings dropped from **242 → 47** (`39 PARTIALLY FIXED` + `8 UNFIXED`).
- **Previously `FIXED` Regression Check (236 items):** **0 regressions detected** across previously closed items.

### 1.4 Newly Discovered Regressions & Findings (`UDF-AUD-479` – `UDF-AUD-487`)

| Severity | Count | Key Themes |
| :--- | ---: | :--- |
| **CRITICAL** | **0** | None |
| **HIGH** | **5** | `updateEmployeeIdServer` trusts client `oldId` enabling cross-site HR record/Storage corruption (`UDF-AUD-479`); `updateEmployeeIdServer` checks non-existent `EMPLOYEES_EDIT`/`SUBMISSIONS_EDIT` permissions (`UDF-AUD-480`); 7 missing composite indexes break site-scoped `searchAllEmployees` and `getDashboardAnalytics` leave counts (`UDF-AUD-481`); `assertPortalWritable` omits `blockWritesOnLimit` circuit-breaker check (`UDF-AUD-482`); `updateStaffUserServer` blocks `MANAGE_STAFF` delegates by hardcoding `isSuperAdmin` (`UDF-AUD-483`) |
| **MEDIUM** | **4** | 6 new callable Cloud Functions missing `/api/*` rewrites in `firebase.json` (`UDF-AUD-484`); `firestore.rules` still allows direct unauthenticated `contact_messages` creates bypassing `submitContactInquiryServer` rate limit (`UDF-AUD-485`); `AdminPortalPage` Client ID Library sidebar vs route guard mismatch (`UDF-AUD-486`); `completeOwnStaffPasswordChange` omits `isActiveStaff` check and refresh-token revocation (`UDF-AUD-487`) |
| **LOW** | **0** | None |
| **TOTAL NEW** | **9** | **`UDF-AUD-479` through `UDF-AUD-487`** |

## 2. Syntax, Rules & Build Integrity Check

| Check | Target(s) | Result | Details |
| :--- | :--- | :--- | :--- |
| Node.js Syntax Check (`node --check`) | `functions/index.js` (10,675 lines) | **PASS** | Zero JS syntax errors; **65 exported functions** (+6 new since `udf23`), **0 duplicate exports**. |
| Node.js Syntax Check (`node --check`) | 20 other `.js`/`.mjs`/`.cjs` files (`functions/googleFormMapping.js`, `public/sw.js`, `scripts/*`, etc.) | **PASS** | All 21 checked JS/MJS/CJS files pass `node --check` cleanly. |
| Firestore Rules & Claims Parity | `firestore.rules` (782 lines) vs `FIRESTORE_RULES_PERMS` (`functions/index.js`) | **PASS (Syntax & Claims) / WARN (Logic)** | Balanced braces (`87/87`) and parens (`1359/1359`). `82` permissions in `FIRESTORE_RULES_PERMS`, `75` used in `firestore.rules`, **0 missing permissions** (`UDF-AUD-464` fixed). `isPortalWritable()` enforces `manualEmergencyLock`, `manualReadOnly`, and `blockWritesOnLimit`. **Warning:** `contact_messages` `allow create` (`L190-198`) still permits direct client writes bypassing `submitContactInquiryServer` (`UDF-AUD-485`). |
| Storage Rules Structural Check | `storage.rules` (38 lines) | **PASS** | Balanced braces (`7/7`) and parens (`5/5`). Dead `isValidUpload()` removed (`UDF-AUD-255` fixed). All private reads/writes remain denied at rules layer and brokered via Cloud Functions. |
| Firestore Composite Indexes | `firestore.indexes.json` (38 indexes) | **WARN (7 Missing)** | Valid JSON; `attendance (siteId ASC, date DESC)` added (`UDF-AUD-463` fixed). **Missing 7 indexes** required by `UDF-AUD-205` and `UDF-AUD-208` site-scoped queries (`UDF-AUD-481`). |
| Firebase & Package JSON Configs | `firebase.json`, `firestore.indexes.json`, `package.json`, `tsconfig.json`, `functions/package.json` | **WARN (Rewrite Drift)** | All 5 JSON files parse cleanly. `'unsafe-inline'` removed from `script-src` in `firebase.json` (`UDF-AUD-282` fixed), and CSP headers added to `vercel.json`/`netlify.toml` (`UDF-AUD-283` fixed). **Rewrite drift:** 6 new `secureOnCall` functions lack `/api/*` rewrites across all 3 hosting targets in `firebase.json` (`UDF-AUD-484`). |
| TypeScript / TSX Import & Prop Integrity | 138 `.ts`/`.tsx` files (`src/`, `components/`, `hooks/`, `utils/`, root) | **PASS (Static)** | **0 broken relative imports**. `<SEOHead>` prop mismatch in `BusinessSolutionsPage.tsx` fixed (`canonicalUrl="https://udfonline.in/business"`, `UDF-AUD-471` fixed). *(Note: `node_modules` is excluded from the archive, so full `tsc --noEmit` / `vite build` requires `npm install`.)* |

## 3. Complete Fix Verification Table (`UDF-AUD-461` – `UDF-AUD-478`)

All **18 findings** discovered in `udf23` are verified **FIXED (100.0%)** in `udf25`:

| ID | Severity | `udf25` Status | Exact File(s) & Lines (`udf25`) | Verification Evidence |
| :--- | :--- | :--- | :--- | :--- |
| `UDF-AUD-461` | **CRITICAL** | **FIXED** | `GOOGLE_APPS_SCRIPT_v7.2.js:155-240` | `verifyViaApi` rejects `restrictedRoles`, fetches `roles/{roleId}` + `permissionOverrides`, and `doPost` enforces per-action `actionPermissionsMap` with `permanent_delete_employee` restricted strictly to `isSuperAdmin`. |
| `UDF-AUD-462` | **CRITICAL** | **FIXED** | `functions/index.js:4495-4580` | `getUploadUrl` `context === 'employee'` and `'profile'` replaced stale JWT `isAdmin` short-circuit with live `resolveStaffAuthz` (`isActiveStaff`, `isDisabled`, `sitesManaged`) and require `verifiedEmail` for `staff_accounts` matching. |
| `UDF-AUD-463` | **HIGH** | **FIXED** | `firestore.indexes.json` (`attendance: siteId ASC, date DESC`) | Added composite index `attendance (siteId ASCENDING, date DESCENDING)` matching `AdminWebsiteManager.tsx:165`. |
| `UDF-AUD-464` | **HIGH** | **FIXED** | `functions/index.js` (`FIRESTORE_RULES_PERMS`); `firestore.rules:631, 639` | Added `INVITES_SET_EXPIRY` to `FIRESTORE_RULES_PERMS`; parity check confirms 0 missing rules permissions. |
| `UDF-AUD-465` | **HIGH** | **FIXED** | `firestore.rules:740-762` | `recycle_bin` `allow update` and `allow delete` enforce `canStaffViewSite(resource.data.get('siteId', ''))` and block mutating `request.resource.data.itemType` to `STAFF\|ROLE\|USER\|WORKFLOW`. |
| `UDF-AUD-466` | **HIGH** | **FIXED** | `functions/index.js:6098-6114, 6347-6390` | `REVERT` clamps `targetLevel` strictly backwards (`<= currentLevel - 1`), and `processRequestReviewServer` executes status validation + leave balance deduction/refund atomically inside `db.runTransaction`. |
| `UDF-AUD-467` | **HIGH** | **FIXED** | `functions/index.js:6904-6939, 7038-7055` | `relieveEmployeeServer` preserves `lastSiteId`/`previousSiteId` before clearing `currentSiteId`; `rejoinEmployeeServer` enforces `origSiteId` independently and rejects `resolvedSiteId === 'Unassigned'` for site-restricted staff. |
| `UDF-AUD-468` | **HIGH** | **FIXED** | `functions/index.js:7739-7759`; `src/services/employeeService.ts:2151-2157` | `syncRecordToDriveAndSheetsCore` resolves records via `resolveEmployeeDocAdmin`/`resolveSubmissionDocAdmin`, and `updateSubmissionStatus` invokes `approveEmployeeFolder` after `approveOnboardingServerCall` / `approvalBatch.commit()`. |
| `UDF-AUD-469` | **HIGH** | **FIXED** | `firestore.rules:485-490` | Broadcast `notifications` `allow update` enforces `!(request.auth.uid in resource.data.get('readBy', []))`, `request.resource.data.readBy is list`, `hasAll`, `size() <= +1`, and `request.auth.uid in request.resource.data.readBy`. |
| `UDF-AUD-470` | **HIGH** | **FIXED** | `firestore.rules:568-571, 585-588` | `bgv_records` vendor read/update gated behind `hasPermission('BGV_VENDOR')`, removed `token.name` matching, and requires `request.auth.token.get('email_verified', false) == true`. |
| `UDF-AUD-471` | **HIGH** | **FIXED** | `components/BusinessSolutionsPage.tsx:96` | Replaced `canonicalPath="/business"` with required `canonicalUrl="https://udfonline.in/business"`. |
| `UDF-AUD-472` | **HIGH** | **FIXED** | `components/AdminWebsiteManager.tsx:158-166` | `loadAttendanceRecords` returns early with `setAttendanceRecords([])` when `!hasAttendanceScopeAll && (!allowedSiteIds \|\| allowedSiteIds.length === 0)`. |
| `UDF-AUD-473` | **MEDIUM** | **FIXED** | `functions/index.js:2350-2392` | `collectAuthUids()` in `adminControlEmployeeAuth` now includes `d.googleUid`, revoking refresh tokens and clearing claims for `googleUid`-only links on `unlink_google`. |
| `UDF-AUD-474` | **MEDIUM** | **FIXED** | `functions/index.js:7556-7569` | `completeTrainingQuizServer` adds `migratedPoints` from `user_engagement/{uid}` into `FieldValue.increment(quizPoints + migratedPoints)` on `targetDocId` before deleting `uidEngSnap.ref`. |
| `UDF-AUD-475` | **MEDIUM** | **FIXED** | `functions/index.js:8081-8088` | `appendSubmissionToSheetsServer` now appends to `range: 'Sheet1!A:AU'` (matching all 47 columns) with `valueInputOption: 'RAW'`. |
| `UDF-AUD-476` | **MEDIUM** | **FIXED** | `src/components/guards/AuthGuard.tsx:42-48`; `src/routes/AppRoutes.tsx:194-195` | `AuthGuard` targets `/` on `appTarget === 'admin'`, and `AppRoutes` uses `<PreserveSearchNavigate to="/" />` on `/admin/login` to preserve `?redirect=`. |
| `UDF-AUD-477` | **MEDIUM** | **FIXED** | `components/AdminCorrectionRequestsPage.tsx:155-160` | `filteredRequests` fails closed for non-global staff when `allowedSiteIds` is empty or `req.siteId`/`req.currentSiteId` is missing. |
| `UDF-AUD-478` | **MEDIUM** | **FIXED** | `components/AdminPortalPage.tsx:490, 513, 598, 880`; `components/AdminSiteManagementPage.tsx:762` | Aligned sidebar and route guards for Master Employee List (`EMPLOYEES_VIEW`, `VIEW_MASTER_EMPLOYEE_LIST`) and Site Management (`SITES_EDIT_INFO`), and filtered out inactive/deleted sub-units in Hierarchy View. |

## 4. Complete Action List — Remaining Open Prior Findings (47 Total)

All **47 remaining open prior findings** (`8 UNFIXED` + `39 PARTIALLY FIXED`) across `UDF-AUD-01` – `UDF-AUD-478`, grouped by severity (`UNFIXED` listed before `PARTIALLY FIXED`).

### 4.1 Remaining CRITICAL Findings (0 Total)

All **30 CRITICAL findings** (`UDF-AUD-01` – `UDF-AUD-478`) are **FIXED**.

### 4.2 Remaining HIGH Findings (19 Total: 1 UNFIXED, 18 PARTIALLY FIXED)

| ID | Status | File(s) & Lines (`udf25`) | Remaining Gap / Evidence |
| :--- | :--- | :--- | :--- |
| `UDF-AUD-158` | **UNFIXED** | `firebase.json:43, 439, 771` | `Content-Security-Policy` headers across all three hosting targets still omit `pagead2.googlesyndication.com` / AdSense domains (required if AdSense remains active on `udfonline.in`). |
| `UDF-AUD-08` | **PARTIALLY FIXED** | `src/services/authService.ts:83-89` | `DataContext.tsx` no longer queries `employees` by `employeeId`, but `authService.ts:83-89` still issues `where("linkedGoogleEmail", "==", ...)` against `employees`, which fails with `permission-denied` under `firestore.rules` employee `allow list` before falling back. |
| `UDF-AUD-21` | **PARTIALLY FIXED** | `src/components/guards/AuthGuard.tsx`, `src/routes/AppRoutes.tsx` | Guest/public redirect loops and admin/employee deep links are fixed; minor cross-subdomain session edge cases remain when switching between `admin.udfonline.in` and `employee.udfonline.in` with stale `localStorage.portalType` (see `UDF-AUD-301`). |
| `UDF-AUD-22` | **PARTIALLY FIXED** | `components/AdminInvitesPage.tsx:323-360` | Global `referredEmployees` queries are filtered and capped (`limit(250)`), but non-SuperAdmin per-site referral list queries still lack server-side pagination for high-volume recruiters. |
| `UDF-AUD-72` | **PARTIALLY FIXED** | `components/employeeFormFields/EmployeeFileUploadField.tsx` | Pre-compression ceiling raised to 15 MB and cropper flow hardened; very large multi-page PDFs can still fail client-side compression without a streaming fallback. |
| `UDF-AUD-102` | **PARTIALLY FIXED** | `App.tsx`, `components/AdminLeaveManagementPage.tsx` | Fallback `getDoc` handles approved leaves outside live state, but client-side leave deletion still bypasses a server-side atomic balance refund transaction. |
| `UDF-AUD-114` | **PARTIALLY FIXED** | `components/BusinessSolutionsPage.tsx:96, 328-336` | `<SEOHead>` and `submitContactInquiryServer` are now wired, but `servicesList` remains hardcoded instead of loading dynamically from `websiteConfig`. |
| `UDF-AUD-122` | **PARTIALLY FIXED** | `components/AdminStaffProfilePage.tsx:37-95` | `isDisabled` and `sitesManaged`/`supervisorIds` checks are fixed; profile view still relies on client-side `roles` array lookup rather than server-verified effective permissions. |
| `UDF-AUD-123` | **PARTIALLY FIXED** | `components/BlogPage.tsx`, `components/BlogsPage.tsx` | Private post visibility filtering is enforced; public blog listing still lacks cursor-based pagination for large article catalogs. |
| `UDF-AUD-126` | **PARTIALLY FIXED** | `components/AdminRoleManagementPage.tsx:720-738` | `saveUserOverrides` persists `allowedPrefillFieldIds` and calls `refreshStaffClaims`, but still updates `staff_accounts` directly from the client instead of routing through `updateStaffUserServer`. |
| `UDF-AUD-128` | **PARTIALLY FIXED** | `components/AdminSiteManagementPage.tsx:70-75, 762, 802-807` | Hierarchy View now enforces site scoping and hides inactive sub-units, but action buttons in Hierarchy View still need granular `SITES_EDIT_INFO` vs `SITES_MANAGE` gating. |
| `UDF-AUD-129` | **PARTIALLY FIXED** | `components/AdminReviewSubmissionsPage.tsx` | Biodata print Reg. No. and `canAssignId` checks are fixed; some legacy print templates still read positional form keys instead of UUID-resolved helpers. |
| `UDF-AUD-130` | **PARTIALLY FIXED** | `components/AdminPortalPage.tsx:529, 838` | Master Employee List and Site Management guards are aligned (`UDF-AUD-478`), but `ADMIN_PORTAL_CLIENT_ID_LIBRARY` sidebar (`L529`, `MANAGE_SYSTEM` only) still mismatches its route guard (`L838`, `MANAGE_WORKFLOWS \|\| MANAGE_SYSTEM \|\| EMPLOYEES_MANAGE_CLIENT_IDS`) — see `UDF-AUD-486`. |
| `UDF-AUD-131` | **PARTIALLY FIXED** | `components/AdminAccountUpdateManagementPage.tsx`, `src/services/requestService.ts` | Subscribes across all statuses, but still streams full `account_update_requests` without cursor pagination or archival windowing. |
| `UDF-AUD-133` | **PARTIALLY FIXED** | `components/AdminLeaveManagementPage.tsx`, `src/contexts/DataContext.tsx` | Historical fetch on `ALL`/`APPROVED`/`REJECTED` is fixed, but remains capped without cursor pagination for multi-year leave histories. |
| `UDF-AUD-137` | **PARTIALLY FIXED** | `components/AdminAuditLogPage.tsx`, `firestore.rules:501-505` | `useAuth()` and `actorId` rules are fixed; module/date filters in `AdminAuditLogPage` still apply client-side on the capped stream rather than server-side composite queries. |
| `UDF-AUD-161` | **PARTIALLY FIXED** | `src/services/siteService.ts:27-66`, `firestore.rules` | `updateSiteDetails` uses `runTransaction`, but all sites remain stored in a single `settings/sites` document (1 MB size ceiling and write contention under concurrent edits). |
| `UDF-AUD-164` | **PARTIALLY FIXED** | `src/services/storageService.ts:491-551` | `uploadProfilePhoto` routes through `getUploadUrl` (`context: 'profile'`), but replacing an avatar does not clean up previous differently-named legacy avatar files in Storage. |
| `UDF-AUD-276` | **PARTIALLY FIXED** | `components/AdminWebsiteManager.tsx:43-54, 158-166` | `loadAttendanceRecords` is site-scoped and bounded (`limit(200)`), but `updatePortalConfigField` and other mutators still lack client-side `hasPerm(Permission.MANAGE_SYSTEM)` guards before invoking Firestore writes. |

### 4.3 Remaining MEDIUM Findings (25 Total: 7 UNFIXED, 18 PARTIALLY FIXED)

| ID | Status | File(s) & Lines (`udf25`) | Remaining Gap / Evidence |
| :--- | :--- | :--- | :--- |
| `UDF-AUD-154` | **UNFIXED** | `components/common/CookieConsent.tsx` | Writing `'declined'` to `localStorage` still has no consumer gating analytics/third-party scripts. |
| `UDF-AUD-159` | **UNFIXED** | `components/common/PublicHeader.tsx` | Public header navigation still includes `/dashboard` entry rather than consistently routing portal links to subdomain URLs. |
| `UDF-AUD-301` | **UNFIXED** | `src/context/AuthContext.tsx` | `onAuthStateChanged` still reads `localStorage.getItem('portalType')` without validating it against the active hostname/`VITE_APP_TARGET`. |
| `UDF-AUD-311` | **UNFIXED** | `components/AdminInvitesPage.tsx` | Still restores `adminInvitesActiveTab` from `sessionStorage` without validating tab permission for the currently signed-in staff user. |
| `UDF-AUD-359` | **UNFIXED** | `components/SectionItem.tsx` | `moveField` still computes `currentIndex` on `sortedFields` and passes that index into the unsorted `section.fields` reorder handler. |
| `UDF-AUD-367` | **UNFIXED** | `src/services/authService.ts` | `getCurrentUser` timeout fallback still resolves `null` without calling `unsubscribe()` on the `onAuthStateChanged` listener. |
| `UDF-AUD-393` | **UNFIXED** | `tsconfig.json:2-28` | Still omits `"strict": true`, `"noImplicitAny": true`, and `"strictNullChecks": true`. |
| `UDF-AUD-44` | **PARTIALLY FIXED** | `App.tsx`, `components/AdminLeaveManagementPage.tsx` | Clamps negative balances in UI, but historical leave balance adjustments remain client-aggregated rather than ledger-backed. |
| `UDF-AUD-124` | **PARTIALLY FIXED** | `components/AdminWorkflowConfigPage.tsx` | `addLevel` filters out disabled roles, but existing saved workflow configs referencing newly disabled roles are not surfaced with a warning badge. |
| `UDF-AUD-140` | **PARTIALLY FIXED** | `components/BulkImportModal.tsx` | Halts on duplicate check failure, but large CSV preview tables still render unvirtualized DOM rows. |
| `UDF-AUD-142` | **PARTIALLY FIXED** | `components/common/DocumentCaptureModal.tsx` | Enforces `maxSizeMB` and MIME checks; camera track cleanup on rapid modal unmount still has a minor race window. |
| `UDF-AUD-143` | **PARTIALLY FIXED** | `components/events/EmployeeTimelinePage.tsx` | Added `RESIGNATION` styling and UUID name resolution; timeline still lacks pagination for employees with hundreds of events. |
| `UDF-AUD-153` | **PARTIALLY FIXED** | `components/PrivacyPolicyPage.tsx`, `components/TermsOfServicePage.tsx` | Legal pages now use `<PublicHeader />` and `/careers` links; minor footer/effective-date metadata remains static. |
| `UDF-AUD-156` | **PARTIALLY FIXED** | `components/employee/EmployeeDisciplinaryPage.tsx`, `src/components/common/SecureDocumentLink.tsx` | `SecureDocumentLink` safely extracts storage paths, but disciplinary evidence links lack an inline loading/error retry indicator. |
| `UDF-AUD-263` | **PARTIALLY FIXED** | `components/AdminCorrectionRequestsPage.tsx:155-160` | Null-guards `createdBy` and fails closed on site scoping (`UDF-AUD-477`), but bulk-expired cleanup still requires manual per-row revocation. |
| `UDF-AUD-287` | **PARTIALLY FIXED** | `components/AdminDisciplinaryPage.tsx` | Defaults `siteId` to `""`, but initial form state still permits selecting an employee before site context finishes loading. |
| `UDF-AUD-288` | **PARTIALLY FIXED** | `components/AdminDisciplinaryPage.tsx` | Fails closed on missing `action.siteId`, but lacks a server-side Cloud Function wrapper for disciplinary creation/deletion audit integrity. |
| `UDF-AUD-313` | **PARTIALLY FIXED** | `components/AdminBgvManagementPage.tsx` | Checks `recVendorId === authId` first, but vendor dropdown still displays display-name labels without UID disambiguation when two vendors share a name. |
| `UDF-AUD-317` | **PARTIALLY FIXED** | `components/AdminMasterEmployeeListPage.tsx` | Column preferences are scoped per `authUser.id`, but stale deleted Form Builder field IDs are not pruned on load. |
| `UDF-AUD-342` | **PARTIALLY FIXED** | `src/services/driveService.ts` | Strips display names on folder ops, but still retains client-side Apps Script fallback paths alongside server-side Drive sync. |
| `UDF-AUD-350` | **PARTIALLY FIXED** | `src/utils/subUnitUtils.ts` | Adds compounded `siteKey::subKey` entries, but still writes bare `subKey` fallback entries that can collide across sites with identical sub-unit names. |
| `UDF-AUD-355` | **PARTIALLY FIXED** | `components/common/PublicHeader.tsx` | Desktop and mobile portal buttons redirect to subdomain URLs, while secondary nav links still reference `/dashboard`. |
| `UDF-AUD-386` | **PARTIALLY FIXED** | `scripts/search_user_rest.mjs` | Removed hardcoded personal Gmail; CLI script still requires manual API key env verification before execution. |
| `UDF-AUD-392` | **PARTIALLY FIXED** | `package.json` | Upgraded `xlsx` to `0.20.3` from SheetJS CDN tarball; lockfile/CDN pin still carries supply-chain availability risk if CDN changes. |
| `UDF-AUD-412` | **PARTIALLY FIXED** | `src/services/authService.ts` | `logoutUser` clears `sessionStorage` and `portalType`, but per-user `localStorage` caches (e.g., column prefs/drafts) remain across shared-device logins. |

### 4.4 Remaining LOW Findings (3 Total: 0 UNFIXED, 3 PARTIALLY FIXED)

| ID | Status | File(s) & Lines (`udf25`) | Remaining Gap / Evidence |
| :--- | :--- | :--- | :--- |
| `UDF-AUD-19` | **PARTIALLY FIXED** | `scripts/check_user_exact.js:1`, `scripts/inspect_test_data.js:1` | `createAdmin.js` import, fallback salt `UDF_PORTAL_SALT_2026_!!`, and `bulkImportUtils.ts` `Math.random()` are all fixed; only `scripts/check_user_exact.js:1` and `scripts/inspect_test_data.js:1` still import `../functions/node_modules/firebase-admin/lib/index.js`. |
| `UDF-AUD-272` | **PARTIALLY FIXED** | `src/services/adminService.ts` | `seedInitialData` checks `roles` collection, but still ignores the `defaultStaff` parameter in its signature. |
| `UDF-AUD-413` | **PARTIALLY FIXED** | `components/AdminStaffProfilePage.tsx:78-82` | Excludes disabled staff, but still identifies Field Officers via hardcoded `"field officer"` role-name substring rather than a permission capability. |

## 5. Newly Discovered Regressions & Findings (`UDF-AUD-479` – `UDF-AUD-487`)

### 5.1 Executive Summary Table (`UDF-AUD-479` – `UDF-AUD-487`)

| ID | Severity | Category | Target File(s) | Exact Lines | Summary |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `UDF-AUD-479` | **HIGH** | Security Vulnerability / Cross-Site Data Corruption | `functions/index.js` | `functions/index.js:10204, 10237, 10258-10271, 10304-10352` | `updateEmployeeIdServer` trusts client-supplied `oldId` over server-resolved `employeeId`, enabling cross-site HR record & Storage corruption, fails to filter `'none'` from `linkedUids`, and skips token revocation. |
| `UDF-AUD-480` | **HIGH** | Broken Feature / Invalid Permission Check | `functions/index.js`, `types.ts` | `functions/index.js:10179-10187` | `updateEmployeeIdServer` checks non-existent permissions `EMPLOYEES_EDIT` and `SUBMISSIONS_EDIT`, permanently locking out all non-SuperAdmin staff. |
| `UDF-AUD-481` | **HIGH** | Broken Feature / Missing Composite Indexes | `firestore.indexes.json`, `src/services/employeeService.ts` | `src/services/employeeService.ts:4601-4602, 4985-4999` | 7 missing composite indexes break `UDF-AUD-208` site-scoped Timeline Search (`searchAllEmployees`) and `UDF-AUD-205` site-scoped Dashboard Leave Analytics (`getDashboardAnalytics`), silently returning empty/zero results. |
| `UDF-AUD-482` | **HIGH** | Security / Circuit-Breaker Parity Gap | `functions/index.js`, `firestore.rules` | `functions/index.js:224-235`; `firestore.rules:43-49` | `assertPortalWritable` omits `blockWritesOnLimit`, allowing all Cloud Function write endpoints to bypass the daily quota circuit breaker enforced by `firestore.rules`. |
| `UDF-AUD-483` | **HIGH** | Broken Feature / Authorization Mismatch & Tx Read | `functions/index.js`, `components/AdminStaffManagementPage.tsx` | `functions/index.js:10389-10395, 10507`; `components/AdminPortalPage.tsx:514` | `updateStaffUserServer` hardcodes `isSuperAdmin`-only (breaking `MANAGE_STAFF` delegates), passes hardcoded `true` to `assertPortalWritable` before authz check, and reads all `staff_accounts` inside `db.runTransaction`. |
| `UDF-AUD-484` | **MEDIUM** | Hosting Configuration / Rewrite Parity Drift | `firebase.json`, `functions/index.js` | `firebase.json`; `functions/index.js:818, 1447, 10168, 10381, 10595, 10629` | All 6 newly added `secureOnCall` functions are missing `/api/*` rewrites across all 3 hosting targets in `firebase.json`. |
| `UDF-AUD-485` | **MEDIUM** | Security Vulnerability / Rate-Limit Bypass | `firestore.rules`, `functions/index.js` | `firestore.rules:188-198`; `functions/index.js:10629-10675` | `contact_messages` `allow create` still permits direct unauthenticated Firestore writes, bypassing `submitContactInquiryServer`'s 5-per-15-min IP rate limit. |
| `UDF-AUD-486` | **MEDIUM** | UI Authorization Mismatch | `components/AdminPortalPage.tsx` | `components/AdminPortalPage.tsx:529, 838` | `Client ID Library` sidebar visibility only checks `MANAGE_SYSTEM`, hiding the link from staff authorized by the route guard (`MANAGE_WORKFLOWS`, `EMPLOYEES_MANAGE_CLIENT_IDS`). |
| `UDF-AUD-487` | **MEDIUM** | Security / Staff Auth Hardening | `functions/index.js` | `functions/index.js:818-881` | `completeOwnStaffPasswordChange` omits an explicit `callerAuthz.isActiveStaff` check and does not revoke existing refresh tokens after updating the staff user's password. |

### 5.2 Detailed Breakdown & Copy-Paste `diff` Patches (`UDF-AUD-479` – `UDF-AUD-487`)

#### `UDF-AUD-479` — `updateEmployeeIdServer` trusts client-supplied `oldId` over server-resolved `employeeId`, enabling cross-site HR record & Storage corruption.

- **Severity:** **HIGH**
- **Category:** Security Vulnerability / Cross-Site Data Corruption
- **Target File(s):** `functions/index.js`
- **Exact Lines (`udf25`):** `functions/index.js:10204, 10237, 10258-10271, 10304-10352`
- **Root Cause & Line Trace:**
  1. At `L10237`, `updateEmployeeIdServer` computes `const effectiveOldId = String(cleanOldIdInput || empData.employeeId || subData.employeeId || '').trim().toUpperCase()`, giving precedence to the untrusted client-supplied `request.data.oldId` (`cleanOldIdInput`).
  2. At `L10204`, if `resolveEmployeeDocAdmin(db, cleanSubId)` returns `null`, it falls back to `resolveEmployeeDocAdmin(db, cleanOldIdInput)` without verifying that the resolved employee document belongs to `cleanSubId`.
  3. At `L10258-10271` and `L10304-10326`, `effectiveOldId` drives both Storage folder copying (`employees/${effectiveOldId}/`) and batch-rewriting all 10 linked collections (`leave_requests`, `leave_balances`, `resignations`, `account_updates`, `bgv_records`, `disciplinary_actions`, `attendance`, `correction_requests`, `notifications`, `legacy_employee_imports`).
  4. At `L10336-10352`, `linkedUids` does not filter out the sentinel string `'none'` and never calls `admin.auth().revokeRefreshTokens(targetUid)` after updating the `employeeId` custom claim.
- **Real-World Impact:** A site-restricted admin can pass a `submissionId` from their own site alongside a victim employee's `employeeId` from another branch as `oldId`, causing the server to copy the victim's Storage files and re-key all of the victim's HR/leave/BGV/attendance records to `newId`, bypassing branch isolation.
- **Recommended Remediation (`diff`):**

```diff
--- a/functions/index.js
+++ b/functions/index.js
@@ -10201,7 +10201,10 @@ exports.updateEmployeeIdServer = secureOnCall({ timeoutSeconds: 120 }, async (re
     ]);
 
     const subSnap = await resolveSubmissionDocAdmin(db, cleanSubId, cleanSubId);
-    const empSnap = (await resolveEmployeeDocAdmin(db, cleanSubId)) || (cleanOldIdInput ? await resolveEmployeeDocAdmin(db, cleanOldIdInput) : null);
+    const serverSubEmpId = subSnap?.exists ? String(subSnap.data()?.employeeId || '').trim().toUpperCase() : '';
+    const empSnap = (await resolveEmployeeDocAdmin(db, cleanSubId)) || (serverSubEmpId ? await resolveEmployeeDocAdmin(db, serverSubEmpId) : null);
+    if (subSnap?.exists && empSnap?.exists && empSnap.id !== subSnap.id && serverSubEmpId && String(empSnap.data()?.employeeId || '').trim().toUpperCase() !== serverSubEmpId) {
+        throw new functions.https.HttpsError('failed-precondition', 'Resolved employee and submission records do not match.');
+    }
 
     if ((!subSnap || !subSnap.exists) && (!empSnap || !empSnap.exists)) {
         throw new functions.https.HttpsError('not-found', `Record "${cleanSubId}" not found.`);
@@ -10234,7 +10237,10 @@ exports.updateEmployeeIdServer = secureOnCall({ timeoutSeconds: 120 }, async (re
         throw new functions.https.HttpsError('already-exists', `Employee ID "${cleanNewId}" is already taken.`);
     }
 
-    const effectiveOldId = String(cleanOldIdInput || empData.employeeId || subData.employeeId || '').trim().toUpperCase();
+    const effectiveOldId = String(empData.employeeId || subData.employeeId || '').trim().toUpperCase();
+    if (cleanOldIdInput && effectiveOldId && cleanOldIdInput !== effectiveOldId) {
+        throw new functions.https.HttpsError('failed-precondition', `Provided oldId "${cleanOldIdInput}" does not match current record Employee ID "${effectiveOldId}".`);
+    }
     const nowIso = new Date().toISOString();
 
     const rewriteIdPathsDeep = (val, oldPref, newPref) => {
@@ -10340,12 +10346,13 @@ exports.updateEmployeeIdServer = secureOnCall({ timeoutSeconds: 120 }, async (re
         subData.linkedUid,
         subData.uid,
         subData.googleUid
-    ].filter(Boolean)));
+    ].filter(u => typeof u === 'string' && u.trim() !== '' && u !== 'none')));
     for (const targetUid of linkedUids) {
         try {
             const u = await admin.auth().getUser(targetUid);
             const claims = { ...(u.customClaims || {}), employeeId: cleanNewId };
             await admin.auth().setCustomUserClaims(targetUid, claims);
+            await admin.auth().revokeRefreshTokens(targetUid);
         } catch (claimErr) {
             console.warn(`[updateEmployeeIdServer] Claim sync warning for ${targetUid}:`, claimErr.message);
         }
```

#### `UDF-AUD-480` — `updateEmployeeIdServer` checks non-existent permissions `EMPLOYEES_EDIT` and `SUBMISSIONS_EDIT`, locking out all non-SuperAdmin staff.

- **Severity:** **HIGH**
- **Category:** Broken Feature / Invalid Permission Check
- **Target File(s):** `functions/index.js`, `types.ts`
- **Exact Lines (`udf25`):** `functions/index.js:10179-10187`
- **Root Cause & Line Trace:** `updateEmployeeIdServer` checks `authz.permissions.includes('EMPLOYEES_EDIT') || authz.permissions.includes('SUBMISSIONS_EDIT')`. Neither string exists in the `Permission` enum in `types.ts` (the defined permissions are `EMPLOYEES_CORRECT_ID`, `EMPLOYEES_EDIT_PROFILE`, and `SUBMISSIONS_APPROVE`).
- **Real-World Impact:** Every non-SuperAdmin HR Manager or Operations Lead who is explicitly granted `EMPLOYEES_CORRECT_ID` or `EMPLOYEES_EDIT_PROFILE` receives `permission-denied` when attempting to update an Employee ID.
- **Recommended Remediation (`diff`):**

```diff
--- a/functions/index.js
+++ b/functions/index.js
@@ -10178,8 +10178,9 @@ exports.updateEmployeeIdServer = secureOnCall({ timeoutSeconds: 120 }, async (re
 
     const canEdit = authz.isSuperAdmin || (
         authz.isActiveStaff && (
-            authz.permissions.includes('EMPLOYEES_EDIT') ||
-            authz.permissions.includes('SUBMISSIONS_EDIT')
+            authz.permissions.includes('EMPLOYEES_CORRECT_ID') ||
+            authz.permissions.includes('EMPLOYEES_EDIT_PROFILE') ||
+            authz.permissions.includes('SUBMISSIONS_APPROVE')
         )
     );
     if (!canEdit) {
```

#### `UDF-AUD-481` — 7 missing composite indexes in `firestore.indexes.json` break site-scoped Timeline Search (`UDF-AUD-208`) and Dashboard Leave Analytics (`UDF-AUD-205`).

- **Severity:** **HIGH**
- **Category:** Broken Feature / Missing Composite Indexes
- **Target File(s):** `firestore.indexes.json`, `src/services/employeeService.ts`
- **Exact Lines (`udf25`):** `src/services/employeeService.ts:4601-4602, 4985-4999`
- **Root Cause & Line Trace:**
  1. `searchAllEmployees` (`src/services/employeeService.ts:4985-4999`) executes 6 site-scoped `in` + range (`>=` / `<=`) queries: `employees (currentSiteId, applicantName)`, `employees (currentSiteId, employeeId)`, `employees (currentSiteId, phoneNumber)`, `onboarding_submissions (siteId, applicantName)`, `onboarding_submissions (siteId, employeeId)`, and `onboarding_submissions (siteId, phoneNumber)`. None of these 6 composite indexes exist in `firestore.indexes.json`.
  2. `getDashboardAnalytics` (`src/services/employeeService.ts:4601-4602`) executes `where("leaveType", "==", type.typeId), where("status", "==", "Pending"|"Approved"), where("siteId", "in", chunk)` on `leave_requests`. No composite index covering `(leaveType, status, siteId)` exists in `firestore.indexes.json`.
- **Real-World Impact:** All 7 queries throw `FAILED_PRECONDITION: The query requires an index` in Firestore and are silently swallowed by `.catch(...)` (`L4612`, `L5024`), causing site-restricted staff to see **0 results** in Timeline Search and **0 pending/approved leaves** by type on the Admin Dashboard.
- **Recommended Remediation (`diff`):**

```diff
--- a/firestore.indexes.json
+++ b/firestore.indexes.json
@@ -299,6 +299,63 @@
         { "fieldPath": "siteId", "order": "ASCENDING" },
         { "fieldPath": "createdAt", "order": "DESCENDING" }
       ]
+    },
+    {
+      "collectionGroup": "leave_requests",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "leaveType", "order": "ASCENDING" },
+        { "fieldPath": "status", "order": "ASCENDING" },
+        { "fieldPath": "siteId", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "employees",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "currentSiteId", "order": "ASCENDING" },
+        { "fieldPath": "applicantName", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "employees",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "currentSiteId", "order": "ASCENDING" },
+        { "fieldPath": "employeeId", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "employees",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "currentSiteId", "order": "ASCENDING" },
+        { "fieldPath": "phoneNumber", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "onboarding_submissions",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "siteId", "order": "ASCENDING" },
+        { "fieldPath": "applicantName", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "onboarding_submissions",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "siteId", "order": "ASCENDING" },
+        { "fieldPath": "employeeId", "order": "ASCENDING" }
+      ]
+    },
+    {
+      "collectionGroup": "onboarding_submissions",
+      "queryScope": "COLLECTION",
+      "fields": [
+        { "fieldPath": "siteId", "order": "ASCENDING" },
+        { "fieldPath": "phoneNumber", "order": "ASCENDING" }
+      ]
     }
   ],
   "fieldOverrides": []
```

#### `UDF-AUD-482` — `assertPortalWritable` omits `blockWritesOnLimit`, bypassing the Firestore circuit breaker across all Cloud Function mutations.

- **Severity:** **HIGH**
- **Category:** Security / Circuit-Breaker Parity Gap
- **Target File(s):** `functions/index.js`, `firestore.rules`
- **Exact Lines (`udf25`):** `functions/index.js:224-235`; `firestore.rules:43-49`
- **Root Cause & Line Trace:** `firestore.rules:47` blocks client writes whenever `settings/portal_config.blockWritesOnLimit == true`, but `assertPortalWritable` (`functions/index.js:224-235`) only inspects `manualEmergencyLock` and `manualReadOnly`.
- **Real-World Impact:** When the write-quota circuit breaker engages (`blockWritesOnLimit: true`), Cloud Function endpoints (bulk import, onboarding approval, notifications, contact inquiries, corrections, etc.) continue writing to Firestore using Admin SDK credentials, defeating cost/quota protection.
- **Recommended Remediation (`diff`):**

```diff
--- a/functions/index.js
+++ b/functions/index.js
@@ -232,6 +232,9 @@ async function assertPortalWritable(db, isSuperAdmin = false) {
     if (pc.manualReadOnly === true) {
         throw new functions.https.HttpsError('failed-precondition', 'System is currently in Read-Only maintenance mode. Mutations are temporarily disabled.');
     }
+    if (pc.blockWritesOnLimit === true) {
+        throw new functions.https.HttpsError('resource-exhausted', 'Daily database write limit reached. Writes are temporarily paused.');
+    }
 }
```

#### `UDF-AUD-483` — `updateStaffUserServer` hardcodes `isSuperAdmin`-only (breaking `MANAGE_STAFF` delegates), skips `assertPortalWritable` for non-SuperAdmins, and performs a non-transactional full collection scan inside `db.runTransaction`.

- **Severity:** **HIGH**
- **Category:** Broken Feature / Authorization Mismatch & Transaction Anti-Pattern
- **Target File(s):** `functions/index.js`, `components/AdminPortalPage.tsx`, `components/AdminStaffManagementPage.tsx`
- **Exact Lines (`udf25`):** `functions/index.js:10389-10395, 10426-10431, 10503-10509`
- **Root Cause & Line Trace:**
  1. `AdminPortalPage.tsx:514` grants Staff Management access to any staff holding `Permission.MANAGE_STAFF`, and `AdminStaffManagementPage.tsx:355` saves edits via `updateStaffUserServer`. However, `functions/index.js:10392` rejects anyone where `!callerAuthz.isSuperAdmin`, breaking staff editing for delegated HR Managers.
  2. `L10390` calls `await assertPortalWritable(db, true)` with hardcoded `true` before verifying caller privileges.
  3. `L10507` runs `await db.collection('staff_accounts').select().get()` (non-transactional) *inside* `db.runTransaction`, causing redundant full-collection reads on every transaction retry.
  4. `L10426` checks `SUPER_ADMIN_ROLE_IDS.has(currentData.roleId)` without blocking non-SuperAdmins from assigning a SuperAdmin role (`SUPER_ADMIN_ROLE_IDS.has(cleanRoleId)`).
- **Real-World Impact:** Delegated `MANAGE_STAFF` admins cannot save any staff edits; high contention on `settings/sites` causes unnecessary full-collection scans on retries.
- **Recommended Remediation (`diff`):**

```diff
--- a/functions/index.js
+++ b/functions/index.js
@@ -10387,12 +10387,13 @@ exports.updateStaffUserServer = secureOnCall({ timeoutSeconds: 60 }, async (requ
     const callerUid = request.auth.uid;
     const callerToken = request.auth.token || {};
     const callerAuthz = await resolveStaffAuthz(db, callerUid, callerToken);
-    await assertPortalWritable(db, true);
 
-    if (!callerAuthz.isSuperAdmin) {
-        throw new functions.https.HttpsError('permission-denied', 'Only active SuperAdmins can update staff accounts.');
+    const canManageStaff = callerAuthz.isSuperAdmin || (callerAuthz.isActiveStaff && callerAuthz.permissions.includes('MANAGE_STAFF'));
+    if (!canManageStaff) {
+        throw new functions.https.HttpsError('permission-denied', 'Missing MANAGE_STAFF permission to update staff accounts.');
     }
+    await assertPortalWritable(db, callerAuthz.isSuperAdmin);
 
     const {
         uid,
@@ -10423,12 +10424,15 @@ exports.updateStaffUserServer = secureOnCall({ timeoutSeconds: 60 }, async (requ
     }
 
     const currentData = (staffSnap.exists ? staffSnap.data() : legacyUserSnap.data()) || {};
-    if (cleanUid !== callerUid && SUPER_ADMIN_ROLE_IDS.has(currentData.roleId)) {
+    if (cleanUid !== callerUid && (SUPER_ADMIN_ROLE_IDS.has(currentData.roleId) || currentData.type === 'SuperAdmin')) {
         throw new functions.https.HttpsError('permission-denied', 'Cannot modify another SuperAdmin account.');
     }
     if (cleanUid === callerUid && !SUPER_ADMIN_ROLE_IDS.has(cleanRoleId)) {
         throw new functions.https.HttpsError('permission-denied', 'Cannot demote your own SuperAdmin role.');
     }
+    if (!callerAuthz.isSuperAdmin && SUPER_ADMIN_ROLE_IDS.has(cleanRoleId)) {
+        throw new functions.https.HttpsError('permission-denied', 'Only a SuperAdmin can assign a SuperAdmin role.');
+    }
 
     const lowerUsername = cleanUsername.toLowerCase();
     const currentEmail = String(currentData.email || '').trim().toLowerCase();
@@ -10500,14 +10504,14 @@ exports.updateStaffUserServer = secureOnCall({ timeoutSeconds: 60 }, async (requ
 
     // Atomic Firestore transaction across staff_accounts (+ users if exists) and settings/sites
+    const activeStaffSnap = await db.collection('staff_accounts').select().get();
+    const validStaffIds = new Set(activeStaffSnap.docs.map(d => d.id));
+    validStaffIds.add(cleanUid);
+
     let resultingSites = null;
     await db.runTransaction(async (tx) => {
         const sitesRef = db.collection('settings').doc('sites');
         const sitesSnap = await tx.get(sitesRef);
 
-        const activeStaffSnap = await db.collection('staff_accounts').select().get();
-        const validStaffIds = new Set(activeStaffSnap.docs.map(d => d.id));
-        validStaffIds.add(cleanUid);
-
         tx.set(staffRef, allowlistedUpdates, { merge: true });
```

#### `UDF-AUD-484` — 6 newly added `secureOnCall` Cloud Functions are missing `/api/*` hosting rewrites in `firebase.json`.

- **Severity:** **MEDIUM**
- **Category:** Hosting Configuration / Rewrite Parity Drift
- **Target File(s):** `firebase.json`, `functions/index.js`
- **Exact Lines (`udf25`):** `functions/index.js:818, 1447, 10168, 10381, 10595, 10629`; `firebase.json` (all 3 hosting targets)
- **Root Cause & Line Trace:** `firebase.json` maintains `/api/<functionName>` rewrites for all 51 previous callable functions across `main-site`, `admin-portal`, and `employee-portal`, but omits all 6 new callable functions: `completeOwnStaffPasswordChange`, `verifyEmployeeResetDetails`, `updateEmployeeIdServer`, `updateStaffUserServer`, `getEngagementLeaderboardServer`, and `submitContactInquiryServer`.
- **Real-World Impact:** Direct Firebase SDK `us-central1` calls work, but any same-origin `/api/*` proxy call or fallback against the custom domains returns the SPA `index.html` instead of invoking the Cloud Function.
- **Recommended Remediation (`diff`):**

```diff
--- a/firebase.json
+++ b/firebase.json
@@ -261,6 +261,12 @@
         { "source": "/api/redeemRewardServer", "function": "redeemRewardServer" },
         { "source": "/api/sendNotificationServer", "function": "sendNotificationServer" },
         { "source": "/api/completeBgvReviewServer", "function": "completeBgvReviewServer" },
+        { "source": "/api/completeOwnStaffPasswordChange", "function": "completeOwnStaffPasswordChange" },
+        { "source": "/api/verifyEmployeeResetDetails", "function": "verifyEmployeeResetDetails" },
+        { "source": "/api/updateEmployeeIdServer", "function": "updateEmployeeIdServer" },
+        { "source": "/api/updateStaffUserServer", "function": "updateStaffUserServer" },
+        { "source": "/api/getEngagementLeaderboardServer", "function": "getEngagementLeaderboardServer" },
+        { "source": "/api/submitContactInquiryServer", "function": "submitContactInquiryServer" },
         { "source": "**", "destination": "/index.html" }
```
*(Apply the same 6 rewrite entries to the `admin-portal` and `employee-portal` hosting target arrays in `firebase.json`.)*

#### `UDF-AUD-485` — `contact_messages` `allow create` in `firestore.rules` still allows direct unauthenticated writes, bypassing `submitContactInquiryServer` IP rate limiting.

- **Severity:** **MEDIUM**
- **Category:** Security Vulnerability / Rate-Limit Bypass
- **Target File(s):** `firestore.rules`
- **Exact Lines (`udf25`):** `firestore.rules:188-198`
- **Root Cause & Line Trace:** Both `ContactPage.tsx` and `BusinessSolutionsPage.tsx` now route inquiries through the IP-rate-limited `submitContactInquiryServer` (`functions/index.js:10629-10675`, 5 requests / 15 min), but `firestore.rules:190-198` still permits unauthenticated client `allow create` directly on `contact_messages`.
- **Real-World Impact:** Automated spam bots can write directly to `contact_messages` via the Firestore REST API without triggering the server-side rate limiter, exhausting daily Firestore write quotas and flooding the inbox.
- **Recommended Remediation (`diff`):**

```diff
--- a/firestore.rules
+++ b/firestore.rules
@@ -186,16 +186,8 @@ service cloud.firestore {
     // ─── Contact Messages ────────────────────────────────────────────────────
     match /contact_messages/{id} {
-      // SEC-18: Enforce field-level validation and anti-spam constraints on public inquiries
-      allow create: if isPortalWritable() &&
-                       request.resource.data.name is string &&
-                       request.resource.data.name.size() >= 2 && request.resource.data.name.size() <= 100 &&
-                       request.resource.data.get('email', '') is string &&
-                       (request.resource.data.get('email', '') == '' || (request.resource.data.get('email', '').size() >= 5 && request.resource.data.get('email', '').size() <= 120)) &&
-                       request.resource.data.get('message', '') is string &&
-                       request.resource.data.get('message', '').size() >= 5 && request.resource.data.get('message', '').size() <= 3000 &&
-                       // Honeypot check: bot field must remain empty
-                       request.resource.data.get('honeypot', '') == '';
+      // SEC-18: Public inquiries must flow through IP-rate-limited submitContactInquiryServer
+      allow create: if false;
       allow read: if isSuperAdmin() || hasPermission('MANAGE_SYSTEM');
       allow update, delete: if (isPortalWritable() || isSuperAdmin()) && (isSuperAdmin() || hasPermission('MANAGE_SYSTEM'));
     }
```

#### `UDF-AUD-486` — `AdminPortalPage` Client ID Library sidebar visibility mismatches its route guard.

- **Severity:** **MEDIUM**
- **Category:** UI Authorization Mismatch
- **Target File(s):** `components/AdminPortalPage.tsx`
- **Exact Lines (`udf25`):** `components/AdminPortalPage.tsx:529, 838`
- **Root Cause & Line Trace:** Sidebar navigation (`L529`) only renders `Client ID Library` when `hasPermission(Permission.MANAGE_SYSTEM)`, whereas the route guard (`L838`) authorizes `Permission.MANAGE_WORKFLOWS`, `Permission.MANAGE_SYSTEM`, or `Permission.EMPLOYEES_MANAGE_CLIENT_IDS`.
- **Real-World Impact:** Staff holding `MANAGE_WORKFLOWS` or `EMPLOYEES_MANAGE_CLIENT_IDS` cannot navigate to Client ID Library from the sidebar.
- **Recommended Remediation (`diff`):**

```diff
--- a/components/AdminPortalPage.tsx
+++ b/components/AdminPortalPage.tsx
@@ -526,7 +526,7 @@ export const AdminPortalPage: React.FC<AdminPortalPageProps> = ({
         { id: AppView.ADMIN_PORTAL_FORM_BUILDER, view: AppView.ADMIN_PORTAL_FORM_BUILDER, label: 'Form Builder', icon: <FormInput size={18} />, visible: hasPermission(Permission.MANAGE_FORMS) },
         { id: AppView.ADMIN_PORTAL_PORTAL_MODULES, view: AppView.ADMIN_PORTAL_PORTAL_MODULES, label: 'Portal Modules', icon: <Layout size={18} />, visible: hasPermission(Permission.MANAGE_SYSTEM) },
         { id: AppView.ADMIN_PORTAL_WEBSITE_MANAGER, view: AppView.ADMIN_PORTAL_WEBSITE_MANAGER, label: 'Website Manager', icon: <Globe size={18} />, visible: hasPermission(Permission.MANAGE_SYSTEM) },
-        { id: AppView.ADMIN_PORTAL_CLIENT_ID_LIBRARY, view: AppView.ADMIN_PORTAL_CLIENT_ID_LIBRARY, label: 'Client ID Library', icon: <ShieldHalf size={18} />, visible: hasPermission(Permission.MANAGE_SYSTEM) },
+        { id: AppView.ADMIN_PORTAL_CLIENT_ID_LIBRARY, view: AppView.ADMIN_PORTAL_CLIENT_ID_LIBRARY, label: 'Client ID Library', icon: <ShieldHalf size={18} />, visible: hasPermission(Permission.MANAGE_SYSTEM) || hasPermission(Permission.MANAGE_WORKFLOWS) || hasPermission(Permission.EMPLOYEES_MANAGE_CLIENT_IDS) },
         { id: AppView.ADMIN_PORTAL_WORKFLOW_CONFIG, view: AppView.ADMIN_PORTAL_WORKFLOW_CONFIG, label: 'Approval Workflows', icon: <GitBranch size={18} />, visible: hasPermission(Permission.MANAGE_WORKFLOWS) },
```

#### `UDF-AUD-487` — `completeOwnStaffPasswordChange` omits an explicit `isActiveStaff` check and does not revoke existing refresh tokens after password rotation.

- **Severity:** **MEDIUM**
- **Category:** Security / Staff Auth Hardening
- **Target File(s):** `functions/index.js`
- **Exact Lines (`udf25`):** `functions/index.js:818-881`
- **Root Cause & Line Trace:** `completeOwnStaffPasswordChange` invokes `resolveStaffAuthz(db, uid, token)` (`L826`) without asserting `callerAuthz.isActiveStaff || callerAuthz.isSuperAdmin`, and calls `admin.auth().updateUser(uid, { password: newPassword })` (`L842`) without calling `admin.auth().revokeRefreshTokens(uid)` to invalidate any other active sessions from before the mandatory password change.
- **Real-World Impact:** A recently authenticated non-staff account (e.g., an employee Auth user) can invoke the staff password-change endpoint (generating misleading `STAFF`/`AUTH` audit entries), and compromised pre-change sessions on other devices remain valid until token expiry.
- **Recommended Remediation (`diff`):**

```diff
--- a/functions/index.js
+++ b/functions/index.js
@@ -824,6 +824,9 @@ exports.completeOwnStaffPasswordChange = secureOnCall(async (request) => {
     const token = request.auth.token || {};
     const db = admin.firestore();
     const callerAuthz = await resolveStaffAuthz(db, uid, token);
+    if (!callerAuthz.isActiveStaff && !callerAuthz.isSuperAdmin) {
+        throw new functions.https.HttpsError('permission-denied', 'Active staff account required.');
+    }
     await assertPortalWritable(db, callerAuthz.isSuperAdmin);
 
     const authTimeSec = Number(token.auth_time || 0);
@@ -840,6 +843,7 @@ exports.completeOwnStaffPasswordChange = secureOnCall(async (request) => {
 
     try {
         await admin.auth().updateUser(uid, { password: newPassword });
+        await admin.auth().revokeRefreshTokens(uid);
 
         const [saSnap, stSnap, uSnap] = await Promise.all([
```
