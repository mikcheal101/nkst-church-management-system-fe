# Church Management System — Feature Documentation

> Track what exists, what's being added, and what's removed.
> **Update this file whenever a feature is added, modified, or removed.**

---

## Pages / Routes

| Route | Page | Description |
|-------|------|-------------|
| `/login` | Login | Sign-in with username/password |
| `/forgot-password` | ForgotPassword | Request password reset |
| `/reset-password` | ResetPassword | Confirm password reset with OTP |
| `/dashboard` | Dashboard | Overview with counters (members, contributions, churches, etc.) |
| `/members` | Members | List, search, filter, create, edit, delete members |
| `/members/:id` | PersonDetail | Member profile detail view + edit |
| `/churches` | Churches | CRUD for churches |
| `/churches/:id` | ChurchDetail | Church detail with member list by baptism status |
| `/pastors` | Pastors | Manage pastors |
| `/pastors/:id` | PastorDetail | Pastor detail |
| `/elders` | Elders | Manage elders |
| `/deacons` | Deacons | Manage deacons |
| `/announcements` | Announcements | Create and view announcements/events |
| `/contributions` | Contributions | Contribution requests and records |
| `/projects` | Projects | Project management |
| `/notifications` | Notifications | Notification templates |
| `/settings` | Settings | Church name, address, default currency, locale |
| `/profile` | Profile | View/edit own profile, change password |

---

## Member Features

### List (`/members`)
- Card grid with search (name, email, phone)
- Filters: position (Pastor/Elder/Deacon), gender, status (Communicant/Non-communicant)
- Sort: name (A-Z, Z-A), age
- Pagination with ellipsis
- Create / Edit / Delete actions

### Create/Edit Form (`Members.tsx` modal)

**Personal Information**
- First Name *, Last Name *, Middle Name
- Gender (Male/Female)
- Address

**Contact**
- Email
- Phone

**Baptism**
- Baptised toggle — when ON reveals conditional **Baptism Details**:
  - Serial Number *
  - Date of Baptism *
  - Worship Center *
  - Bible Verse *
  - Baptised By *
  - Remark
- Toggle hint: "Communicant Member" / "Non-Communicant Member"

### Detail View (`PersonDetail.tsx`)
- Header: initials avatar, full name, age, gender, member badge
- Contact bar: email, phone, church (linked)
- Personal Information card: first, middle, last name, gender, DOB
- Contact card: email, phone, address
- Church Affiliation card: church name, address, position
- Baptism card: status badge, baptism record (serial number, date, worship center, bible verse, baptised by, remark) — **read-only**
- Edit modal with same fields as create form

---

## Baptism Fields

When `isBaptised = true`, the following fields are sent to the API:

| Field | Type | Source |
|-------|------|--------|
| `serialNumber` | number | `BaptismRecordDTO.serialNumber` |
| `dateOfBaptism` | string (ISO date) | `BaptismRecordDTO.dateOfBaptism` |
| `worshipCenter` | string | `BaptismRecordDTO.worshipCenter` |
| `bibleVerse` | string | `BaptismRecordDTO.bibleVerse` |
| `baptisedBy` | string | `BaptismRecordDTO.baptizedBy` |
| `remark` | string | `BaptismRecordDTO.remark` |

These are sent as flat fields in the Person JSON payload (not nested under `baptismRecord`).
The backend `BaptismRecordDTO` is used for read-only display on the detail page.

---

## Church Features

- CRUD churches with name, address, parent church
- Church detail page lists members grouped by baptism (communicant / non-communicant)
- Auto-save on create/update

---

## Pastors / Elders / Deacons

- Separate management pages with list + detail views
- Detail views re-use `PersonDetail.tsx` (shared component)
- Pastors have dedicated `PastorDetail.tsx`

---

## Notifications

### How members are notified
- Announcements are manually acknowledged by members
- Events can be created and viewed
- Notification templates are managed in the Notifications page

---

## Changelog

| Date | Change | Reason |
|------|--------|--------|
| 2026-07-03 | Added back Baptism Details section (conditional on `isBaptised=true`) in create/edit forms | Restoration of previously removed feature |
| 2026-06-27 | Removed Baptism Details conditional section, middleName, churchId from member form | Simplification/bugfix pass (commit `44f77ff`) |
| 2026-06-24 | Added Baptism Details section with 7 fields + church selector | Feature expansion (commit `474ea28`) |

---

## Rules

1. **Before removing or significantly changing any feature, ask the team.**
2. Update this file with the date, change description, and reason.
3. Keep the Changelog at the bottom — most recent changes first.
