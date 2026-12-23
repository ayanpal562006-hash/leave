
const STORAGE_KEY = "officeLeaveData";

/* =====================================
   DATABASE / LOCAL STORAGE
===================================== */

function getData() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
        users: [],
        leaves: []
    };
}

function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* =====================================
   ADMIN INITIALIZATION
===================================== */

function initialize() {
    const data = getData();

    const adminEmail = "janakinfra1982@office.com";
    const adminPassword = "Janakinfra1982";

    const existingAdmin = data.users.find(
        u => u.role === "Admin"
    );

    if (existingAdmin) {
        existingAdmin.email = adminEmail;
        existingAdmin.password = adminPassword;
    } else {
        data.users.push({
            id: "ADM001",
            name: "Administrator",
            email: adminEmail,
            password: adminPassword,
            role: "Admin"
        });
    }

    saveData(data);
}

initialize();

let currentUser = null;

const $ = id => document.getElementById(id);

/* =====================================
   SECURITY / HTML ESCAPING
===================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* =====================================
   LOGIN AND REGISTER PAGE
===================================== */

function showLogin() {
    $("loginPage").classList.remove("hidden");
    $("registerPage").classList.add("hidden");
    $("app").classList.add("hidden");
}

$("showRegister").onclick = event => {
    event.preventDefault();

    $("loginPage").classList.add("hidden");
    $("registerPage").classList.remove("hidden");
};

$("showLogin").onclick = event => {
    event.preventDefault();
    showLogin();
};

/* =====================================
   EMPLOYEE REGISTRATION
===================================== */

$("registerForm").addEventListener("submit", event => {
    event.preventDefault();

    const data = getData();

    const id = $("regId").value.trim();
    const email = $("regEmail").value.trim().toLowerCase();

    if (data.users.some(u =>
        u.id.toLowerCase() === id.toLowerCase() ||
        u.email.toLowerCase() === email
    )) {
        alert("Employee ID or email already exists.");
        return;
    }

    data.users.push({
        id,
        name: $("regName").value.trim(),
        email,
        password: $("regPassword").value,
        role: "Employee"
    });

    saveData(data);

    alert("Registration successful. Please login.");

    $("registerForm").reset();
    showLogin();
});

/* =====================================
   LOGIN
===================================== */

$("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;

    const data = getData();

    const user = data.users.find(u =>
        u.email.toLowerCase() === email &&
        u.password === password
    );

    if (!user) {
        alert("Invalid email or password.");
        return;
    }

    currentUser = user;

    sessionStorage.setItem("currentUserId", user.id);

    openApplication();
});

/* =====================================
   OPEN APPLICATION
===================================== */

function openApplication() {
    $("loginPage").classList.add("hidden");
    $("registerPage").classList.add("hidden");
    $("app").classList.remove("hidden");

    $("userInfo").innerHTML = `
        <strong>${escapeHTML(currentUser.name)}</strong><br>
        ${escapeHTML(currentUser.role)}<br>
        ${escapeHTML(currentUser.id)}
    `;

    $("topUser").textContent = currentUser.name;
    $("welcomeName").textContent = currentUser.name;

    buildNavigation();
    showPage("dashboard");
}

/* =====================================
   ROLE-BASED NAVIGATION
===================================== */

function buildNavigation() {

    const menus = {

        Employee: [
            ["dashboard", "Dashboard"],
            ["apply", "Apply Leave"],
            ["history", "My Leave History"],
            ["profile", "My Profile"]
        ],

        Manager: [
            ["dashboard", "Dashboard"],
            ["apply", "Apply Leave"],
            ["history", "My Leave History"],
            ["team", "Team Requests"],
            ["profile", "My Profile"]
        ],

        Admin: [
            ["dashboard", "Dashboard"],
            ["team", "All Leave Requests"],
            ["employees", "Employees"],
            ["managers", "Managers"],
            ["createManager", "Create Manager"],
            ["reports", "Reports"],
            ["profile", "My Profile"]
        ]
    };

    $("navigation").innerHTML = menus[currentUser.role].map(
        ([id, label]) => `
            <button data-page="${id}">
                ${label}
            </button>
        `
    ).join("");

    $("navigation").querySelectorAll("button").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });
}

/* =====================================
   PAGE NAVIGATION
===================================== */

function showPage(pageId) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    $(pageId).classList.remove("hidden");

    document.querySelectorAll("#navigation button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageId
        );
    });

    const titles = {
        dashboard: "Dashboard",
        apply: "Apply for Leave",
        history: "My Leave History",
        team: "Leave Requests",
        employees: "Employee Management",
        managers: "Manager Management",
        createManager: "Create Manager",
        reports: "Reports",
        profile: "My Profile"
    };

    $("pageTitle").textContent = titles[pageId] || "Dashboard";

    renderAll();
}

/* =====================================
   LEAVE CALCULATIONS
===================================== */

function calculateDays(start, end) {

    const first = new Date(start + "T00:00:00");
    const last = new Date(end + "T00:00:00");

    return Math.floor(
        (last - first) / 86400000
    ) + 1;
}

function overlaps(aStart, aEnd, bStart, bEnd) {
    return aStart <= bEnd && bStart <= aEnd;
}

function statusHTML(status) {

    return `
        <span class="status ${escapeHTML(status)}">
            ${escapeHTML(status)}
        </span>
    `;
}

function getUserLeaves() {

    return getData().leaves.filter(
        leave => leave.userId === currentUser.id
    );
}

/* =====================================
   APPLY FOR LEAVE
===================================== */

$("leaveForm").addEventListener("submit", event => {

    event.preventDefault();

    const type = $("leaveType").value;
    const start = $("startDate").value;
    const end = $("endDate").value;
    const reason = $("leaveReason").value.trim();

    if (!start || !end || !type || !reason) {
        alert("Please fill in all leave details.");
        return;
    }

    if (end < start) {
        alert("End date cannot be before start date.");
        return;
    }

    const days = calculateDays(start, end);

    if (days < 1) {
        alert("Invalid leave dates.");
        return;
    }

    const data = getData();

    const conflict = data.leaves.some(leave =>
        leave.userId === currentUser.id &&
        ["Pending", "Approved"].includes(leave.status) &&
        overlaps(start, end, leave.start, leave.end)
    );

    if (conflict) {
        alert(
            "You already have a pending or approved leave during these dates."
        );
        return;
    }

    data.leaves.push({

        leaveId: "LV" + Date.now(),

        userId: currentUser.id,

        type,
        start,
        end,
        days,
        reason,

        status: "Pending",

        createdAt: new Date().toISOString()
    });

    saveData(data);

    alert("Leave request submitted successfully.");

    $("leaveForm").reset();

    showPage("history");
});

/* =====================================
   DASHBOARD
===================================== */

function renderDashboard() {

    const data = getData();

    let leaves = currentUser.role === "Employee"
        ? data.leaves.filter(l => l.userId === currentUser.id)
        : data.leaves;

    const pending = leaves.filter(
        l => l.status === "Pending"
    ).length;

    const approved = leaves.filter(
        l => l.status === "Approved"
    ).length;

    const rejected = leaves.filter(
        l => l.status === "Rejected"
    ).length;

    $("statsGrid").innerHTML = `

        <div class="stat-card">
            <h3>Total Requests</h3>
            <strong>${leaves.length}</strong>
        </div>

        <div class="stat-card">
            <h3>Pending</h3>
            <strong>${pending}</strong>
        </div>

        <div class="stat-card">
            <h3>Approved</h3>
            <strong>${approved}</strong>
        </div>

        <div class="stat-card">
            <h3>Rejected</h3>
            <strong>${rejected}</strong>
        </div>
    `;

    $("recentTable").innerHTML = leaves.length

        ? [...leaves].reverse().slice(0, 5).map(l => `

            <tr>
                <td>${escapeHTML(l.type)}</td>

                <td>
                    ${escapeHTML(l.start)}
                    to
                    ${escapeHTML(l.end)}
                </td>

                <td>${l.days}</td>

                <td>${statusHTML(l.status)}</td>
            </tr>

        `).join("")

        : `
            <tr>
                <td colspan="4">No leave requests found.</td>
            </tr>
        `;
}

/* =====================================
   EMPLOYEE LEAVE HISTORY
===================================== */

function renderHistory() {

    const leaves = getUserLeaves();

    $("historyTable").innerHTML = leaves.length

        ? [...leaves].reverse().map(l => `

            <tr>
                <td>${escapeHTML(l.type)}</td>
                <td>${escapeHTML(l.start)}</td>
                <td>${escapeHTML(l.end)}</td>
                <td>${l.days}</td>
                <td>${escapeHTML(l.reason)}</td>
                <td>${statusHTML(l.status)}</td>
            </tr>

        `).join("")

        : `
            <tr>
                <td colspan="6">No leave history available.</td>
            </tr>
        `;
}

/* =====================================
   MANAGER AND ADMIN REQUESTS
   Employee name removed from table
===================================== */

function renderRequests() {

    const data = getData();

    const leaves = data.leaves;

    $("requestsTable").innerHTML = leaves.length

        ? [...leaves].reverse().map(leave => `

            <tr>

                <td>${escapeHTML(leave.type)}</td>

                <td>
                    ${escapeHTML(leave.start)}
                    <br>
                    to ${escapeHTML(leave.end)}
                </td>

                <td>${leave.days}</td>

                <td>${escapeHTML(leave.reason)}</td>

                <td>${statusHTML(leave.status)}</td>

                <td>

                    ${leave.status === "Pending" ? `

                        <button
                            class="action-btn approve-btn"
                            data-action="approve"
                            data-id="${escapeHTML(leave.leaveId)}">

                            Approve

                        </button>

                        <button
                            class="action-btn reject-btn"
                            data-action="reject"
                            data-id="${escapeHTML(leave.leaveId)}">

                            Reject

                        </button>

                    ` : "Reviewed"}

                </td>

            </tr>

        `).join("")

        : `
            <tr>
                <td colspan="6">No leave requests available.</td>
            </tr>
        `;
}

/* =====================================
   APPROVE / REJECT LEAVE
===================================== */

$("requestsTable").addEventListener("click", event => {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    if (!["Admin", "Manager"].includes(currentUser.role)) {
        return;
    }

    const data = getData();

    const leave = data.leaves.find(
        l => l.leaveId === button.dataset.id
    );

    if (!leave || leave.status !== "Pending") return;

    leave.status = button.dataset.action === "approve"
        ? "Approved"
        : "Rejected";

    leave.reviewedBy = currentUser.id;

    leave.reviewedAt = new Date().toISOString();

    saveData(data);

    renderAll();
});

/* =====================================
   EMPLOYEE MANAGEMENT
===================================== */

function renderEmployees() {

    const employees = getData().users.filter(
        u => u.role === "Employee"
    );

    $("employeesTable").innerHTML = employees.length

        ? employees.map(u => `

            <tr>
                <td>${escapeHTML(u.id)}</td>
                <td>${escapeHTML(u.name)}</td>
                <td>${escapeHTML(u.email)}</td>
            </tr>

        `).join("")

        : `
            <tr>
                <td colspan="3">No employees found.</td>
            </tr>
        `;
}

/* =====================================
   MANAGER MANAGEMENT
===================================== */

function renderManagers() {

    const managers = getData().users.filter(
        u => u.role === "Manager"
    );

    $("managersTable").innerHTML = managers.length

        ? managers.map(u => `

            <tr>
                <td>${escapeHTML(u.id)}</td>
                <td>${escapeHTML(u.name)}</td>
                <td>${escapeHTML(u.email)}</td>
            </tr>

        `).join("")

        : `
            <tr>
                <td colspan="3">No managers found.</td>
            </tr>
        `;
}

/* =====================================
   CREATE MANAGER
===================================== */

$("managerForm").addEventListener("submit", event => {

    event.preventDefault();

    if (currentUser?.role !== "Admin") return;

    const data = getData();

    const id = $("managerId").value.trim();

    const email = $("managerEmail").value
        .trim()
        .toLowerCase();

    if (data.users.some(u =>
        u.id.toLowerCase() === id.toLowerCase() ||
        u.email.toLowerCase() === email
    )) {

        alert("Manager ID or email already exists.");

        return;
    }

    data.users.push({

        id,

        name: $("managerName").value.trim(),

        email,

        password: $("managerPassword").value,

        role: "Manager"
    });

    saveData(data);

    $("managerForm").reset();

    alert("Manager account created successfully.");

    renderManagers();
});

/* =====================================
   PROFILE
===================================== */

function renderProfile() {

    $("profileContent").innerHTML = `

        <p>
            <strong>Name:</strong>
            ${escapeHTML(currentUser.name)}
        </p>

        <p>
            <strong>ID:</strong>
            ${escapeHTML(currentUser.id)}
        </p>

        <p>
            <strong>Email:</strong>
            ${escapeHTML(currentUser.email)}
        </p>

        <p>
            <strong>Role:</strong>
            ${escapeHTML(currentUser.role)}
        </p>

    `;
}

/* =====================================
   REPORTS
===================================== */

function renderReports() {

    const leaves = getData().leaves;

    $("reportContent").innerHTML = `

        <p>
            Total Leave Requests:
            <strong>${leaves.length}</strong>
        </p>

        <p>
            Pending:
            <strong>
                ${leaves.filter(l => l.status === "Pending").length}
            </strong>
        </p>

        <p>
            Approved:
            <strong>
                ${leaves.filter(l => l.status === "Approved").length}
            </strong>
        </p>

        <p>
            Rejected:
            <strong>
                ${leaves.filter(l => l.status === "Rejected").length}
            </strong>
        </p>

    `;
}

/* =====================================
   DOWNLOAD CSV REPORT
===================================== */

$("downloadReport").addEventListener("click", () => {

    if (currentUser?.role !== "Admin") return;

    const data = getData();

    const rows = [

        [
            "Leave ID",
            "Employee ID",
            "Leave Type",
            "Start",
            "End",
            "Days",
            "Reason",
            "Status"
        ],

        ...data.leaves.map(l => [

            l.leaveId,
            l.userId,
            l.type,
            l.start,
            l.end,
            l.days,
            l.reason,
            l.status

        ])
    ];

    const csv = rows.map(row =>

        row.map(value =>

            '"' + String(value ?? "").replace(/"/g, '""') + '"'

        ).join(",")

    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "janakinfra-leave-report.csv";

    link.click();

    URL.revokeObjectURL(url);
});

/* =====================================
   RENDER ALL PAGES
===================================== */

function renderAll() {

    renderDashboard();

    renderHistory();

    renderRequests();

    renderEmployees();

    renderManagers();

    renderProfile();

    renderReports();
}

/* =====================================
   LOGOUT
===================================== */

$("logoutBtn").addEventListener("click", () => {

    currentUser = null;

    sessionStorage.removeItem("currentUserId");

    $("loginForm").reset();

    showLogin();
});

/* =====================================
   RESTORE LOGIN SESSION
===================================== */

const savedUserId = sessionStorage.getItem("currentUserId");

if (savedUserId) {

    const savedUser = getData().users.find(
        u => u.id === savedUserId
    );

    if (savedUser) {

        currentUser = savedUser;

        openApplication();

    } else {

        sessionStorage.removeItem("currentUserId");

        showLogin();
    }

} else {

    showLogin();
}
