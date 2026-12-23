import {
  AlertTriangle,
  Banknote,
  Bed,
  BookOpen,
  BrushCleaning,
  Calendars,
  ChartColumnBig,
  Coffee,
  FileChartColumn,
  Fingerprint,
  LayoutDashboard,
  LogIn,
  NotebookPen,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react"

export type NoteTone = "info" | "tip" | "warning" | "admin"

export type Block =
  | { type: "p"; text: string }
  | { type: "steps"; items: string[] }
  | { type: "bullets"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "note"; tone?: NoteTone; title?: string; text: string }
  | { type: "links"; items: { label: string; href: string }[] }

export type GuideSection = {
  id: string
  title: string
  summary: string
  group: string
  icon: LucideIcon
  roles?: string
  blocks: Block[]
}

export const GROUP_ORDER = [
  "Start here",
  "Daily work",
  "Administration",
  "Reference",
] as const

export const SECTIONS: GuideSection[] = [
  {
    id: "getting-started",
    title: "Sign in & set a password",
    summary:
      "Access your account, understand the operator step, and stay secure.",
    group: "Start here",
    icon: LogIn,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "White Castle Motel Admin is the staff workspace for rooms, bookings, guests, housekeeping, payments and reporting. Access is permission-based: the sidebar only shows the modules your role can open.",
      },
      {
        type: "steps",
        items: [
          "Open **https://admin.eldoretwhitecastle.com** and enter your **email address** and password.",
          "If your account is a shared role account with operators, the next step asks for your **operator username** and **PIN**.",
          "On your first sign-in, or after an administrator forces a reset, choose a new password at **Set a new password**.",
          "You land on the first module your role can access, usually **Dashboard**.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Forgot password:** use the link on the sign-in screen. Reset links are single-use and expire after one hour.",
          "**Lockout:** five failed sign-in attempts lock the account for 15 minutes. An administrator can unlock it from User Management.",
          "**Idle session:** after 30 minutes without activity a warning appears with a one-minute countdown. Sign-ins end after 12 hours.",
          "**Shared accounts:** each person should use their own operator username and PIN so the audit log names the person who acted.",
          "**Sign out:** open the avatar at the bottom of the sidebar and choose **Sign out**.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "The operator step",
        text: "An account with active operators does not sign in with its password alone. After the shared password, enter the operator username and PIN assigned to you. If you do not have one, ask an administrator.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Use the staff portal",
        text: "The only staff portal address is **admin.eldoretwhitecastle.com**. White Castle will never ask for your password or PIN by email or phone.",
      },
    ],
  },
  {
    id: "navigation",
    title: "Navigation & permissions",
    summary: "Where everything lives and why some menu items are hidden.",
    group: "Start here",
    icon: LayoutDashboard,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "The left sidebar is the main navigation. Items are hidden automatically when your role lacks the required permission, and the same check blocks the page URL.",
      },
      {
        type: "table",
        headers: ["Menu item", "What you do there", "Required permission"],
        rows: [
          [
            "Dashboard",
            "Today's arrivals, departures, pending requests and payments.",
            "`dashboard:view`",
          ],
          [
            "Requests",
            "Booking requests waiting for an approval decision.",
            "`bookings:view`",
          ],
          [
            "Bookings",
            "All stays, filters, check-in/out, extensions and cancellations.",
            "`bookings:view`",
          ],
          [
            "Guest Management",
            "Guest directory, profiles, booking history and blacklist.",
            "`guests:view`",
          ],
          [
            "Housekeeping",
            "Cleaning queue and room turnover.",
            "`housekeeping:view`",
          ],
          ["Units", "Rooms, rates, photos and statuses.", "`units:view`"],
          [
            "Payments",
            "Deposits, balances, verification and rejection.",
            "`payments:view`",
          ],
          [
            "Catering",
            "Breakfast, lunch and dinner lists for the chosen date.",
            "`catering:view`",
          ],
          [
            "Reports",
            "Bookings, revenue, payments, guests and cancellations reports.",
            "`reports:view`",
          ],
          [
            "User Management",
            "Staff accounts, roles and shared-account operators.",
            "`users:view`",
          ],
          [
            "Audit Log",
            "Authentication and cross-service activity.",
            "`audit:view` or `reports:audit`",
          ],
          [
            "Settings",
            "Motel-wide payment, cancellation, breakfast and contact rules.",
            "`settings:view`",
          ],
          ["Profile", "Your account details and password.", "Everyone"],
          ["User Guide", "This guide.", "Everyone"],
        ],
      },
      {
        type: "bullets",
        items: [
          "**Roles combine:** access is the union of every role on your account.",
          "**Wildcards:** a permission such as `bookings:*` covers every action in that module; `system:full` covers everything.",
          "**Stale menu:** refresh the page if an administrator has just changed your roles.",
          "**Access Denied:** your role lacks the page permission. Ask an administrator to review your roles.",
          "**User Guide is always visible**, even when you have no module access yet.",
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Super Admin",
        text: "The Super Admin role carries `system:full`. Only a Super Admin can grant Super Admin access or change role permissions in the default setup.",
      },
    ],
  },
  {
    id: "dashboard",
    title: "Dashboard",
    summary: "Today's arrivals, departures, requests and week-to-date figures.",
    group: "Start here",
    icon: ChartColumnBig,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Dashboard opens on today's date and gives front desk and management the day's operating picture in one screen.",
      },
      {
        type: "bullets",
        items: [
          "**Arrivals** — guests expected to check in today.",
          "**Departures** — guests expected to check out today.",
          "**Pending approvals** — booking requests still waiting for a decision.",
          "**Pending payments** — payments waiting for verification.",
          "**Overview** — bookings and revenue for the current week and month. Receptionists don't see this section.",
          "**Needs attention** — pending booking requests that need a decision.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Cards follow your permissions",
        text: "Some cards are hidden when your role does not include the matching finance or booking permission. A missing card is not an error.",
      },
      {
        type: "links",
        items: [
          { label: "Open Requests", href: "/requests" },
          { label: "Open Bookings", href: "/bookings" },
        ],
      },
    ],
  },
  {
    id: "requests",
    title: "Booking requests",
    summary: "Approve or reject the requests guests submit from the website.",
    group: "Daily work",
    icon: NotebookPen,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Requests page lists pending booking requests only. Use it as the front desk's decision queue before a booking is confirmed.",
      },
      {
        type: "steps",
        items: [
          "Open the row menu for a request and choose **Approve** or **Reject**.",
          "**Approve** moves the request to **approved** and emails the guest the deposit instructions. The room is held once the deposit is paid.",
          "**Reject** asks for a written reason so other staff and the guest know why the request was declined.",
        ],
      },
      {
        type: "bullets",
        items: [
          "The top cards summarise pending requests, their total value, arrivals due soon and the oldest wait.",
          "Approved requests leave this list and can be handled from **Bookings**.",
          "Rejected requests stay in the booking history with their reason.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Approval is not confirmation",
        text: "Approving sends the payment instructions and sets a payment deadline. The booking becomes **confirmed** only when the deposit or full payment is verified.",
      },
      {
        type: "links",
        items: [{ label: "Open Requests", href: "/requests" }],
      },
    ],
  },
  {
    id: "bookings",
    title: "Bookings & front desk",
    summary: "Create stays, check guests in and out, extend and cancel.",
    group: "Daily work",
    icon: Calendars,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Bookings page holds every stay. Filter by status and date, look up a reference, or create a new booking for a walk-in or phone enquiry.",
      },
      {
        type: "steps",
        items: [
          "Choose **Create booking**, select or add the guest, room, check-in and check-out dates, and party size.",
          "Choose the **meal plan** and **residency**: Resident (KES) or Non-resident (USD).",
          "Review the rate breakdown and save. New bookings start as **pending** until a request is approved or staff confirm the stay.",
          "At the front desk, use the row menu to **Check in** or **Check out** as the stay progresses.",
        ],
      },
      {
        type: "table",
        headers: ["Status", "What it means"],
        rows: [
          ["Pending", "New request waiting for staff approval."],
          [
            "Approved",
            "Request accepted; the guest has the payment instructions and a deadline.",
          ],
          ["Confirmed", "Deposit or full payment has been verified."],
          ["Checked in", "Guest is in the room."],
          [
            "Checked out",
            "Stay complete; the room is released for housekeeping.",
          ],
          [
            "Rejected / Cancelled",
            "The stay will not proceed; the reason is kept on the booking.",
          ],
        ],
      },
      {
        type: "bullets",
        items: [
          "**View booking** opens the full stay, guest, payment and history details.",
          "**Check in** is available for a confirmed booking. The guest record and a valid ID number plus uploaded ID image are required; if no payment is recorded, the desk can override unpaid check-in with an audited reason.",
          "**Check out** opens once any outstanding stay payment is verified.",
          "**Extend booking** and **Extra person** record their additional payment before the change is applied.",
          "**Cancel booking** asks for a reason and releases the room.",
          "**Delete booking** is a Super Admin action and is only offered when the guest is not in the room.",
          "**Export bookings** downloads the current list as an Excel workbook.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Outstanding payments",
        text: "If a guest owes a balance, the check-out and stay-change controls show a note explaining that payment must be verified first.",
      },
      {
        type: "links",
        items: [{ label: "Open Bookings", href: "/bookings" }],
      },
    ],
  },
  {
    id: "guests",
    title: "Guest management",
    summary: "Profiles, booking history, contact privacy and blacklisting.",
    group: "Daily work",
    icon: Users,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Guest Management is the directory of everyone who has stayed or enquired. Search by name, phone or email, or filter to guests with a pending blacklist recommendation.",
      },
      {
        type: "bullets",
        items: [
          "**Add Guest** creates a profile with contact details and identification.",
          "**View guest** opens the profile, contact details, booking history and lifetime spend.",
          "**Update** edits the guest's details where your role allows it.",
          "**Remove** next to an uploaded ID document deletes the scan while keeping the guest profile.",
          "**Reveal contact details** lets authorised staff unmask protected contact fields; the reveal is recorded in the audit log.",
          "**Recommend blacklist** asks a manager to review a guest. A manager can **Approve blacklist** or **Dismiss recommendation**.",
          "**Blacklist guest** blocks new bookings and records the reason.",
          "**Delete guest** removes the profile where your role and the guest's history allow it.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Guest privacy",
        text: "Contact details and ID documents can be masked. Only reveal them when needed for the booking or a legal request, and never share them in chat or email.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Blacklist recommendations",
        text: "Reception staff can recommend a blacklist; approving it needs the blacklist permission. The recommendation reason is shown in the confirmation dialog.",
      },
    ],
  },
  {
    id: "housekeeping",
    title: "Housekeeping",
    summary: "Work the cleaning queue and record the room turnover.",
    group: "Daily work",
    icon: BrushCleaning,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Housekeeping page shows cleaning tasks created when guests check out or a room needs attention. Tasks are ordered by priority and then by age.",
      },
      {
        type: "steps",
        items: [
          "Filter the queue by **Pending**, **In progress**, **Completed** or **All**.",
          "Choose **Start cleaning** on a pending task so other staff know the room is being serviced.",
          "Choose **Mark clean** when finished. The room returns to **available** unless another open issue keeps it out of service.",
          "Use **Add photo** to attach a cleaning or condition photo to the task.",
          "With delete permission, use the **×** on a photo to remove it, or **Delete** to remove the task and all its photos.",
        ],
      },
      {
        type: "bullets",
        items: [
          "Priority levels are **urgent**, **high**, **normal** and **low**.",
          "Photos open in a new tab. Deleting a task also deletes its photos.",
          "Completing a task refreshes the rooms and bookings views so availability stays current.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Room statuses",
        text: "A room can be **available**, **occupied**, **housekeeping** or **maintenance**. The occupied state follows check-in and check-out; housekeeping and maintenance can be set from Units.",
      },
    ],
  },
  {
    id: "units",
    title: "Rooms & rates",
    summary: "Manage room types, nightly rates, photos and availability.",
    group: "Daily work",
    icon: Bed,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Units is the room register. It shows each room's type, status, nightly rates and published state, with occupancy cards at the top for roles allowed to see them.",
      },
      {
        type: "steps",
        items: [
          "Choose **Add Unit** to create a room: number, room type, description, capacity, amenities and photos.",
          "Pick a room type first: the eight rates (KES and USD for Bed Only, Bed & Breakfast, Half Board and Full Board) fill from the room type defaults. Adjust them if you have permission.",
          "Set whether the room is **published** to the public website, then save.",
          "Use the row menu to **View**, **Update**, **Update status** or **Delete** a room.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Room types:** Standard Single, Standard Double, Deluxe Single, Deluxe Double and Executive.",
          "**Rates:** Bed Only, Bed & Breakfast, Half Board and Full Board in both KES and USD.",
          "**Update status:** available, housekeeping or maintenance. Occupied follows check-in and check-out and is not set by hand.",
          "**Photos:** upload room photos in the editor; the photo gallery also appears on the room detail page.",
          "**Published:** unpublished rooms stay bookable by staff but are hidden from the public website.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Do not delete a room with history",
        text: "Deleting a room can affect bookings and reports. If a room is out of service, set its status to maintenance or unpublish it instead.",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments & verification",
    summary:
      "Record deposits and balances, verify proof, and reject invalid payments.",
    group: "Daily work",
    icon: Banknote,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Payments shows every deposit and balance on bookings. Pending payments are listed first and the sidebar badge shows how many are waiting for a decision.",
      },
      {
        type: "steps",
        items: [
          "Choose **Record payment** and select the booking, amount, method (M-Pesa or Cash), payment type and reference.",
          "For a **deposit**, use **Complete payment** later to record the remaining balance.",
          "Open a pending payment's menu to **Verify payment** or **Reject payment**.",
          "Verification confirms the money was received and updates the booking; rejection asks for a reason.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Methods:** M-Pesa and Cash. Cash does not require a transaction reference.",
          "**Types:** Deposit and Full payment.",
          "**Evidence:** a payment can carry proof uploaded by staff; open the evidence dialog from the payment row.",
          "**Filters:** search by booking reference and filter by status, method or date.",
          "**Export payments** downloads the filtered list as an Excel workbook.",
          "Only users with `payments:verify` or `payments:reject` see the verify and reject actions.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Verify only what you have received",
        text: "Verification is what moves a booking to **confirmed**. Check the M-Pesa reference or cash receipt before approving a payment.",
      },
    ],
  },
  {
    id: "catering",
    title: "Catering & meal lists",
    summary:
      "See who is eating breakfast, lunch or dinner for any date and share it with the kitchen.",
    group: "Daily work",
    icon: Coffee,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Catering shows the guests on meal plans for one day: today by default, or another date chosen with **Choose date**. Use the meal filter to switch between all meals, breakfast, lunch and dinner.",
      },
      {
        type: "bullets",
        items: [
          "**Breakfast** includes **Bed & Breakfast**, **Half Board** and **Full Board** bookings.",
          "**Lunch** includes **Full Board** bookings only.",
          "**Dinner** includes **Half Board** and **Full Board** bookings.",
          "**Bed Only** bookings are excluded from every meal list.",
          "The **Meal plan** filter narrows the table to one plan within the chosen meal.",
          "Headline cards count guests to serve at each meal and the bookings on meal plans for the day.",
          "The table shows guest, booking reference, room, party size, stay dates, meal plan and special requests.",
          "Search by guest name, booking reference or room number.",
          "**Print list** opens the browser print dialog for a clean kitchen sheet with the current filters, all matching bookings and day totals; choose **Save as PDF** there to download it.",
          "The meal list cutoff time and catering email are configured under **Settings → Bed & breakfast**.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Share the day's list",
        text: "Pick the date, meal and meal plan first, then print or save the filtered sheet for the kitchen. The page reloads as you change the date or meal filter.",
      },
    ],
  },
  {
    id: "reports",
    title: "Reports & Excel exports",
    summary:
      "Generate operational and financial reports with your chosen filters.",
    group: "Daily work",
    icon: FileChartColumn,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "The Reports page has one card per report. **Generate report** opens the report with the filters you choose; **Download Excel** exports the same report as a workbook.",
      },
      {
        type: "table",
        headers: ["Report", "What it covers"],
        rows: [
          [
            "Bookings",
            "Bookings by date, status, room type and meal plan, with summary counts and totals.",
          ],
          [
            "Meal Plans",
            "Bookings and meal revenue per plan: Bed Only, Bed & Breakfast, Half Board and Full Board.",
          ],
          [
            "Cancellations",
            "Cancelled bookings, fees and refunds, split by auto vs staff cancellation and paid vs unpaid.",
          ],
          [
            "Guests",
            "Total and new guests, blacklisted guests and top returning guests.",
          ],
          [
            "Revenue",
            "Expected versus collected revenue, payment methods, cancellation fees, meal revenue and extra charges.",
          ],
          [
            "Payments",
            "Payments by date, status and method, split by M-Pesa and cash.",
          ],
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Exports keep the filters",
        text: "The export dialog uses the same date range and filters as the on-screen report, so the workbook matches what you reviewed.",
      },
    ],
  },
  {
    id: "users",
    title: "User management",
    summary: "Create staff accounts, assign roles, and manage account access.",
    group: "Administration",
    icon: UserCog,
    roles: "Admin only",
    blocks: [
      {
        type: "p",
        text: "User Management lists every staff account with its role, operator names and status. The role cards at the top show account and operator counts; a receptionist account shared by three people, for example, shows **1 account · 3 operators**.",
      },
      {
        type: "steps",
        items: [
          "Choose **Create New User** and enter the staff member's email address.",
          "Select one or more **roles**. Access is the union of every selected role.",
          "Use the generated **temporary password** or replace it before saving.",
          "Create the account. The staff member must change the password on first sign-in.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Role cards** count accounts and active operators per role.",
          "**Search** matches account names, usernames, emails and operator names.",
          "**Edit roles** adds or removes roles; the change takes effect on the next sign-in or refresh.",
          "**Operators** manages the named people attached to a shared account.",
          "**Disable user** blocks sign-in but keeps the account and history; **Enable user** restores access.",
          "**Unlock account** appears when too many failed sign-ins have locked the account.",
          "**Delete user** permanently removes the account and is restricted to Super Admin.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Protect the last administrator",
        text: "You cannot disable your own account, and the last active Super Admin cannot be disabled or deleted. Disable leavers instead of deleting them so their history stays intact.",
      },
      {
        type: "note",
        tone: "tip",
        title: "Staff sign-in emails",
        text: "New accounts receive a welcome email with the portal link and temporary password. If it does not arrive, confirm the address and ask the staff member to use Forgot password.",
      },
    ],
  },
  {
    id: "operators",
    title: "Shared accounts & operators",
    summary: "Give each person their own PIN on a shared role account.",
    group: "Administration",
    icon: Fingerprint,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "A shared role account such as reservations@ can be used by several people. Operators give each person their own username and PIN after the shared password, so the audit log records the individual.",
      },
      {
        type: "steps",
        items: [
          "Open **User Management**, find the shared account, and choose **Operators** from the row menu.",
          "Enter the operator's **full name** and **username**. Leave **PIN** blank to generate one, or set a 4–8 digit PIN.",
          "Create the operator and hand over the PIN in person. The operator must choose a new PIN at first sign-in.",
          "Use **Reset PIN** or **Disable** / **Enable** on an operator when needed.",
          "Choose the trash button to **Delete** an operator permanently; disable them instead if they may return.",
        ],
      },
      {
        type: "bullets",
        items: [
          "Operators appear under the account name in the accounts table and are counted on the role card.",
          "The operator signs in with the shared account email and password, then the operator username and PIN.",
          "Deleting an operator removes their sign-in only; the shared account and its history stay.",
          "Super Admin accounts cannot have operators.",
          "Only users with `users:update` can manage another account's operators.",
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Audit trail",
        text: "When an operator signs in, audit entries record both the shared account and the operator name, so actions can be traced to the right person.",
      },
    ],
  },
  {
    id: "roles",
    title: "Roles & permissions",
    summary: "Create custom roles and control what each role can do.",
    group: "Administration",
    icon: ShieldCheck,
    roles: "Admin only",
    blocks: [
      {
        type: "p",
        text: "Roles are reusable permission bundles. Open **User Management → Roles** to see every role, its description, permission count and when it was created.",
      },
      {
        type: "steps",
        items: [
          "Choose **Create role**, enter a display name and role key, and optionally a description.",
          "Tick permissions in the picker, or create the role empty and edit it later.",
          "To change an existing role, choose **Edit permissions**, search the permission list, tick or clear permissions and save.",
          "Assign the role to staff from **Users → row menu → Edit roles**.",
        ],
      },
      {
        type: "bullets",
        items: [
          "**Multiple roles combine:** effective permissions are the union of every role on the account.",
          "**Module wildcards** such as `bookings:*` cover every action in that module.",
          "**`system:full`** is the top-level permission held by Super Admin.",
          "**Built-in roles** are labelled; custom roles behave the same way to the API.",
          "**Delete role:** custom roles that are not assigned to anyone can be deleted with the trash button. Reassign any users first.",
          "Permission changes take effect when the user next signs in or refreshes their session.",
        ],
      },
      {
        type: "note",
        tone: "warning",
        title: "Least privilege",
        text: "Give each role only what that team needs. Use separate accounts or operators for senior approvals instead of sharing a Super Admin login.",
      },
    ],
  },
  {
    id: "audit",
    title: "Audit log",
    summary: "Review sign-ins, account changes and activity across services.",
    group: "Administration",
    icon: ScrollText,
    roles: "Admin only",
    blocks: [
      {
        type: "p",
        text: "Audit Log has two read-only logs: the **Authentication audit log** for sign-ins and user management, and the **Cross-service audit log** for bookings, payments, guests, rooms, housekeeping and settings.",
      },
      {
        type: "bullets",
        items: [
          "**Authentication log:** successful and failed sign-ins, lockouts, user created/updated/disabled/enabled/deleted, and password resets.",
          "**Cross-service log:** booking approvals and lifecycle changes, payments, guest changes, room updates, housekeeping completions, maintenance and settings.",
          "**Filters** narrow the log by user, action, service and date.",
          "**Export** downloads the filtered log for a period.",
          "Operator sign-ins record the operator's name alongside the shared account.",
        ],
      },
      {
        type: "note",
        tone: "tip",
        title: "Use it after an incident",
        text: "Check the authentication log for failed sign-ins and lockouts, then the cross-service log for what happened to the booking, payment or guest record.",
      },
    ],
  },
  {
    id: "settings",
    title: "Settings",
    summary: "Motel-wide payment, cancellation, breakfast and contact rules.",
    group: "Administration",
    icon: Settings,
    roles: "Permission-based",
    blocks: [
      {
        type: "p",
        text: "Settings holds the rules used by bookings, payments, guest emails and the meal lists. Values are grouped into Payments & rates, Cancellations, Bed & breakfast, Notifications, Contact details, Security and General.",
      },
      {
        type: "bullets",
        items: [
          "**Payments & rates:** deposit percentage, payment deadline, M-Pesa Buy Goods/Till number, extra-person and child-room rates.",
          "**Cancellations:** free cancellation window and cancellation fee percentage.",
          "**Bed & breakfast:** meal list cutoff time and the catering email.",
          "**Notifications:** where staff alerts are sent.",
          "**Contact details:** reservations phone, WhatsApp, email, address and website shown on guest emails.",
          "**Security:** maximum login attempts and lockout minutes.",
          "Choose **Edit** on a setting to change it. Changes apply to new bookings and actions from that point.",
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Who can edit",
        text: "Users with `settings:view` can read settings. Changing a value requires `settings:manage`, normally held by administrators.",
      },
    ],
  },
  {
    id: "account",
    title: "Profile & security",
    summary: "Manage your own password and sign out of a shared device.",
    group: "Administration",
    icon: UserCog,
    roles: "Everyone",
    blocks: [
      {
        type: "p",
        text: "Open your profile from the avatar at the bottom of the sidebar. The Profile page shows your account details and lets you change your password or sign out.",
      },
      {
        type: "steps",
        items: [
          "Choose **Change password**.",
          "Enter your current password, then choose and confirm a new password.",
          "Save the new password. Use it the next time you sign in.",
        ],
      },
      {
        type: "bullets",
        items: [
          "Passwords must be at least 8 characters and include uppercase, lowercase, a number and a symbol.",
          "If your account is using a temporary password, change it now.",
          "Always sign out on a shared reception or office computer.",
          "An administrator can force a password change if you lose access.",
        ],
      },
    ],
  },
  {
    id: "troubleshooting",
    title: "Troubleshooting & FAQ",
    summary: "Fix the most common blockers quickly.",
    group: "Reference",
    icon: AlertTriangle,
    roles: "Everyone",
    blocks: [
      {
        type: "table",
        headers: ["Problem", "Likely cause", "What to do"],
        rows: [
          [
            "Invalid credentials",
            "Wrong email or password, or the account is locked or disabled.",
            "Use the full email address. Wait 15 minutes if locked, or ask an administrator to unlock the account.",
          ],
          [
            "Operator PIN required",
            "The shared account has active operators.",
            "Enter your own operator username and PIN. Ask an administrator if you do not have one.",
          ],
          [
            "PIN rejected",
            "Wrong operator username or PIN.",
            "Check the operator username. After repeated failures an administrator may need to reset the PIN.",
          ],
          [
            "Page missing or Access Denied",
            "Your role lacks the page permission.",
            "Ask an administrator to review your roles. User Guide is always available.",
          ],
          [
            "Cannot check in",
            "The booking is not confirmed, or the guest record is not linked.",
            "Verify the payment first, then check in from the booking's row menu.",
          ],
          [
            "Cannot check out",
            "An outstanding stay payment has not been verified.",
            "Verify the balance payment, then check the guest out.",
          ],
          [
            "Verify payment is disabled",
            "The payment is already verified or rejected, or your role lacks permission.",
            "Check the payment status and ask an administrator if your role should have `payments:verify`.",
          ],
          [
            "Guest missing from meal list",
            "The booking is Bed Only, not for that date, not confirmed, or does not include the selected meal.",
            "Check the booking's meal plan and stay dates, then check the date, meal and meal-plan filters in Catering.",
          ],
          [
            "Room not in public website",
            "The room is unpublished or not available.",
            "Open Units, edit the room and turn **Published** on when it is ready to sell.",
          ],
          [
            "Report shows no data",
            "The date range or filters exclude the records.",
            "Adjust the report dates and filters, then generate it again.",
          ],
          [
            "Signed out unexpectedly",
            "The session reached its 12-hour limit, or you were idle.",
            "Sign in again. Save work before leaving a terminal unattended.",
          ],
        ],
      },
      {
        type: "note",
        tone: "admin",
        title: "Still blocked?",
        text: "Contact your White Castle administrator with the page, the action you attempted, and the exact error message. Include the booking reference for booking or payment issues.",
      },
    ],
  },
  {
    id: "glossary",
    title: "Glossary",
    summary: "The terms used across White Castle Motel Admin.",
    group: "Reference",
    icon: BookOpen,
    roles: "Everyone",
    blocks: [
      {
        type: "table",
        headers: ["Term", "Meaning"],
        rows: [
          [
            "Booking",
            "A stay registered for a guest, with a unique reference.",
          ],
          ["Reference", "The short code used to find and discuss a booking."],
          ["Unit / Room", "A sellable room in the property."],
          [
            "Room type",
            "Standard Single, Standard Double, Deluxe Single, Deluxe Double or Executive.",
          ],
          ["Meal plan", "Bed Only, Bed & Breakfast, Half Board or Full Board."],
          ["Residency", "Resident (KES) or Non-resident (USD) pricing."],
          ["Deposit", "The upfront payment that holds a room after approval."],
          ["Balance", "The amount still owed on a booking after a deposit."],
          [
            "Operator",
            "A named person with their own username and PIN on a shared role account.",
          ],
          [
            "Housekeeping task",
            "A cleaning task for a room, created on checkout or when a room needs service.",
          ],
          ["Verified payment", "A payment staff have confirmed was received."],
          [
            "Blacklist recommendation",
            "A staff request for a manager to block a guest from future bookings.",
          ],
          [
            "Permission",
            "A single capability such as `bookings:view` or `payments:verify`.",
          ],
          [
            "Audit log",
            "The read-only record of sign-ins, account changes and cross-service actions.",
          ],
          [
            "Rate",
            "The nightly price for a room type and meal plan, in KES or USD.",
          ],
        ],
      },
    ],
  },
]
