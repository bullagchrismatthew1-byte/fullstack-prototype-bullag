// =====================================================
// PHASE 2: GLOBALS & ROUTING
// =====================================================
let currentUser = null;
const STORAGE_KEY = 'ipt_demo_v1';

function navigateTo(hash) {
  window.location.hash = hash;
}

const PROTECTED = ['#/profile', '#/requests'];
const ADMIN_ONLY = ['#/employees', '#/accounts', '#/departments'];

function handleRouting() {
  const hash = window.location.hash || '#/';
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Auth guards
  if (PROTECTED.includes(hash) && !currentUser) {
    showToast('Please log in first.', 'warning');
    navigateTo('#/login');
    return;
  }
  if (ADMIN_ONLY.includes(hash)) {
    if (!currentUser) { navigateTo('#/login'); return; }
    if (currentUser.role !== 'admin') { showToast('Admins only.', 'danger'); navigateTo('#/'); return; }
  }

  const map = {
    '#/': 'home-page',
    '#/register': 'register-page',
    '#/verify-email': 'verify-email-page',
    '#/login': 'login-page',
    '#/profile': 'profile-page',
    '#/employees': 'employees-page',
    '#/departments': 'departments-page',
    '#/accounts': 'accounts-page',
    '#/requests': 'requests-page',
  };

  const pageId = map[hash];
  if (pageId) {
    const el = document.getElementById(pageId);
    if (el) el.classList.add('active');
  } else {
    document.getElementById('home-page').classList.add('active');
  }

  // On-navigate render hooks
  if (hash === '#/profile') renderProfile();
  if (hash === '#/employees') renderEmployeesTable();
  if (hash === '#/departments') renderDepartmentsTable();
  if (hash === '#/accounts') renderAccountsList();
  if (hash === '#/requests') renderRequestsList();
  if (hash === '#/verify-email') {
    const em = localStorage.getItem('unverified_email') || '';
    document.getElementById('verify-email-display').textContent = em;
  }
  if (hash === '#/login') {
    document.getElementById('login-success-msg').classList.add('d-none');
  }
}

window.addEventListener('hashchange', handleRouting);
window.addEventListener('DOMContentLoaded', () => {
  if (!window.location.hash) window.location.hash = '#/';
  loadFromStorage();
  restoreSession();
  bindEvents();
  handleRouting();
});

// =====================================================
// PHASE 4: DATA PERSISTENCE
// =====================================================
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      window.db = JSON.parse(raw);
    } else {
      seedData();
    }
  } catch (e) {
    seedData();
  }
}

function seedData() {
  window.db = {
    accounts: [
      {
        id: 'acc_1',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@example.com',
        password: 'Password123!',
        role: 'admin',
        verified: true
      }
    ],
    departments: [
      { id: 'dept_1', name: 'Engineering', description: 'Software team' },
      { id: 'dept_2', name: 'HR', description: 'Human Resources' }
    ],
    employees: [],
    requests: []
  };
  saveToStorage();
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
}

// =====================================================
// PHASE 3: AUTH SYSTEM
// =====================================================
function restoreSession() {
  const token = localStorage.getItem('auth_token');
  if (token) {
    const user = window.db.accounts.find(a => a.email === token && a.verified);
    if (user) setAuthState(true, user);
  }
}

function setAuthState(isAuth, user) {
  currentUser = isAuth ? user : null;
  const body = document.body;
  if (isAuth) {
    body.classList.remove('not-authenticated');
    body.classList.add('authenticated');
    if (user.role === 'admin') body.classList.add('is-admin');
    else body.classList.remove('is-admin');
    document.getElementById('nav-username').textContent = `${user.firstName} ${user.lastName}`;
  } else {
    body.classList.remove('authenticated', 'is-admin');
    body.classList.add('not-authenticated');
    document.getElementById('nav-username').textContent = 'User';
  }
}

function bindEvents() {
  // --- REGISTER ---
  document.getElementById('reg-submit').addEventListener('click', () => {
    const first = document.getElementById('reg-first').value.trim();
    const last = document.getElementById('reg-last').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const pw = document.getElementById('reg-password').value;
    const errEl = document.getElementById('register-error');

    if (!first || !last || !email || !pw) { showFormError(errEl, 'All fields are required.'); return; }
    if (pw.length < 6) { showFormError(errEl, 'Password must be at least 6 characters.'); return; }
    if (window.db.accounts.find(a => a.email === email)) { showFormError(errEl, 'Email already registered.'); return; }

    const newAcc = {
      id: 'acc_' + Date.now(),
      firstName: first, lastName: last,
      email, password: pw, role: 'user', verified: false
    };
    window.db.accounts.push(newAcc);
    saveToStorage();
    localStorage.setItem('unverified_email', email);
    errEl.classList.add('d-none');
    navigateTo('#/verify-email');
  });

  // --- VERIFY EMAIL ---
  document.getElementById('simulate-verify-btn').addEventListener('click', () => {
    const email = localStorage.getItem('unverified_email');
    const acc = window.db.accounts.find(a => a.email === email);
    if (acc) { acc.verified = true; saveToStorage(); }
    localStorage.removeItem('unverified_email');
    showToast('Email verified! You may now log in.', 'success');
    const successMsg = document.getElementById('login-success-msg');
    successMsg.textContent = 'Email verified! You may now log in.';
    successMsg.classList.remove('d-none');
    navigateTo('#/login');
  });

  // --- LOGIN ---
  document.getElementById('login-submit').addEventListener('click', () => {
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const pw = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const user = window.db.accounts.find(a => a.email === email && a.password === pw && a.verified);
    if (!user) { showFormError(errEl, 'Invalid credentials or email not verified.'); return; }
    errEl.classList.add('d-none');
    localStorage.setItem('auth_token', email);
    setAuthState(true, user);
    showToast(`Welcome back, ${user.firstName}!`, 'success');
    navigateTo('#/profile');
  });

  // --- LOGOUT ---
  document.getElementById('logout-btn').addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('auth_token');
    setAuthState(false);
    showToast('Logged out.', 'info');
    navigateTo('#/');
  });

  // --- EMPLOYEES ---
  document.getElementById('show-emp-form-btn').addEventListener('click', () => {
    clearEmpForm();
    document.getElementById('emp-form-title').textContent = 'Add Employee';
    document.getElementById('emp-edit-index').value = '';
    showPanel('emp-form-container');
    populateDeptDropdown('emp-dept');
  });
  document.getElementById('emp-cancel-btn').addEventListener('click', () => hidePanel('emp-form-container'));
  document.getElementById('emp-save-btn').addEventListener('click', saveEmployee);

  // --- DEPARTMENTS ---
  document.getElementById('show-dept-form-btn').addEventListener('click', () => {
    clearDeptForm();
    document.getElementById('dept-form-title').textContent = 'Add Department';
    document.getElementById('dept-edit-index').value = '';
    showPanel('dept-form-container');
  });
  document.getElementById('dept-cancel-btn').addEventListener('click', () => hidePanel('dept-form-container'));
  document.getElementById('dept-save-btn').addEventListener('click', saveDepartment);

  // --- ACCOUNTS ---
  document.getElementById('show-acct-form-btn').addEventListener('click', () => {
    clearAcctForm();
    document.getElementById('acct-form-title').textContent = 'Add Account';
    document.getElementById('acct-edit-index').value = '';
    showPanel('acct-form-container');
  });
  document.getElementById('acct-cancel-btn').addEventListener('click', () => hidePanel('acct-form-container'));
  document.getElementById('acct-save-btn').addEventListener('click', saveAccount);

  // --- REQUESTS ---
  const reqModal = new bootstrap.Modal(document.getElementById('requestModal'));
  document.getElementById('new-request-btn').addEventListener('click', () => {
    initRequestModal();
    reqModal.show();
  });
  document.getElementById('create-one-btn').addEventListener('click', () => {
    initRequestModal();
    reqModal.show();
  });
  document.getElementById('add-item-btn').addEventListener('click', addItemRow);
  document.getElementById('submit-request-btn').addEventListener('click', () => {
    submitRequest(reqModal);
  });
}

// =====================================================
// PHASE 5: PROFILE
// =====================================================
function renderProfile() {
  if (!currentUser) return;
  document.getElementById('profile-name').textContent = `${currentUser.firstName} ${currentUser.lastName}`;
  document.getElementById('profile-email').textContent = currentUser.email;
  document.getElementById('profile-role').textContent =
    currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);
}

// =====================================================
// PHASE 6: ADMIN CRUD
// =====================================================

// --- ACCOUNTS ---
function renderAccountsList() {
  const tbody = document.getElementById('accounts-tbody');
  tbody.innerHTML = '';
  window.db.accounts.forEach((acc, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${acc.firstName} ${acc.lastName}</td>
      <td>${acc.email}</td>
      <td>${acc.role}</td>
      <td>${acc.verified
        ? '<span class="verified-icon">✅</span>'
        : '<span class="unverified-icon">✗</span>'}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editAccount(${i})">Edit</button>
        <button class="btn btn-sm btn-outline-warning me-1" onclick="resetPassword(${i})">Reset Password</button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteAccount(${i})">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function editAccount(i) {
  const acc = window.db.accounts[i];
  document.getElementById('acct-edit-index').value = i;
  document.getElementById('acct-first').value = acc.firstName;
  document.getElementById('acct-last').value = acc.lastName;
  document.getElementById('acct-email').value = acc.email;
  document.getElementById('acct-password').value = acc.password;
  document.getElementById('acct-role').value = acc.role;
  document.getElementById('acct-verified').checked = acc.verified;
  document.getElementById('acct-form-title').textContent = 'Edit Account';
  showPanel('acct-form-container');
}

function saveAccount() {
  const idx = document.getElementById('acct-edit-index').value;
  const first = document.getElementById('acct-first').value.trim();
  const last = document.getElementById('acct-last').value.trim();
  const email = document.getElementById('acct-email').value.trim().toLowerCase();
  const pw = document.getElementById('acct-password').value;
  const role = document.getElementById('acct-role').value;
  const verified = document.getElementById('acct-verified').checked;

  if (!first || !last || !email || !pw) { showToast('All fields required.', 'danger'); return; }
  if (pw.length < 6) { showToast('Password min 6 chars.', 'danger'); return; }

  if (idx === '') {
    if (window.db.accounts.find(a => a.email === email)) { showToast('Email already exists.', 'danger'); return; }
    window.db.accounts.push({ id: 'acc_' + Date.now(), firstName: first, lastName: last, email, password: pw, role, verified });
    showToast('Account created.', 'success');
  } else {
    const acc = window.db.accounts[idx];
    acc.firstName = first; acc.lastName = last; acc.email = email;
    acc.password = pw; acc.role = role; acc.verified = verified;
    showToast('Account updated.', 'success');
  }
  saveToStorage();
  hidePanel('acct-form-container');
  clearAcctForm();
  renderAccountsList();
}

function resetPassword(i) {
  const np = prompt('Enter new password (min 6 chars):');
  if (!np) return;
  if (np.length < 6) { showToast('Password too short.', 'danger'); return; }
  window.db.accounts[i].password = np;
  saveToStorage();
  showToast('Password reset.', 'success');
}

function deleteAccount(i) {
  const acc = window.db.accounts[i];
  if (currentUser && acc.email === currentUser.email) { showToast('Cannot delete your own account.', 'danger'); return; }
  if (!confirm(`Delete account ${acc.email}?`)) return;
  window.db.accounts.splice(i, 1);
  saveToStorage();
  renderAccountsList();
  showToast('Account deleted.', 'success');
}

function clearAcctForm() {
  ['acct-first', 'acct-last', 'acct-email', 'acct-password'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('acct-role').value = 'user';
  document.getElementById('acct-verified').checked = false;
}

// --- DEPARTMENTS ---
function renderDepartmentsTable() {
  const tbody = document.getElementById('departments-tbody');
  tbody.innerHTML = '';
  window.db.departments.forEach((dept, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${dept.name}</td>
      <td>${dept.description}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editDepartment(${i})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteDepartment(${i})">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function editDepartment(i) {
  const dept = window.db.departments[i];
  document.getElementById('dept-edit-index').value = i;
  document.getElementById('dept-name').value = dept.name;
  document.getElementById('dept-desc').value = dept.description;
  document.getElementById('dept-form-title').textContent = 'Edit Department';
  showPanel('dept-form-container');
}

function saveDepartment() {
  const idx = document.getElementById('dept-edit-index').value;
  const name = document.getElementById('dept-name').value.trim();
  const desc = document.getElementById('dept-desc').value.trim();
  if (!name) { showToast('Department name required.', 'danger'); return; }
  if (idx === '') {
    window.db.departments.push({ id: 'dept_' + Date.now(), name, description: desc });
    showToast('Department added.', 'success');
  } else {
    window.db.departments[idx].name = name;
    window.db.departments[idx].description = desc;
    showToast('Department updated.', 'success');
  }
  saveToStorage();
  hidePanel('dept-form-container');
  clearDeptForm();
  renderDepartmentsTable();
}

function deleteDepartment(i) {
  if (!confirm(`Delete department "${window.db.departments[i].name}"?`)) return;
  window.db.departments.splice(i, 1);
  saveToStorage();
  renderDepartmentsTable();
  showToast('Department deleted.', 'success');
}

function clearDeptForm() {
  document.getElementById('dept-name').value = '';
  document.getElementById('dept-desc').value = '';
}

// --- EMPLOYEES ---
function renderEmployeesTable() {
  const tbody = document.getElementById('employees-tbody');
  tbody.innerHTML = '';
  if (window.db.employees.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No employees.</td></tr>';
    return;
  }
  window.db.employees.forEach((emp, i) => {
    const dept = window.db.departments.find(d => d.id === emp.deptId);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${emp.empId}</td>
      <td>${emp.userEmail}</td>
      <td>${emp.position}</td>
      <td>${dept ? dept.name : emp.deptId}</td>
      <td>${emp.hireDate || ''}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary me-1" onclick="editEmployee(${i})">Edit</button>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteEmployee(${i})">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });
}

function editEmployee(i) {
  const emp = window.db.employees[i];
  populateDeptDropdown('emp-dept');
  document.getElementById('emp-edit-index').value = i;
  document.getElementById('emp-id').value = emp.empId;
  document.getElementById('emp-email').value = emp.userEmail;
  document.getElementById('emp-position').value = emp.position;
  document.getElementById('emp-dept').value = emp.deptId;
  document.getElementById('emp-hiredate').value = emp.hireDate || '';
  document.getElementById('emp-form-title').textContent = 'Edit Employee';
  showPanel('emp-form-container');
}

function saveEmployee() {
  const idx = document.getElementById('emp-edit-index').value;
  const empId = document.getElementById('emp-id').value.trim();
  const userEmail = document.getElementById('emp-email').value.trim().toLowerCase();
  const position = document.getElementById('emp-position').value.trim();
  const deptId = document.getElementById('emp-dept').value;
  const hireDate = document.getElementById('emp-hiredate').value;

  if (!empId || !userEmail || !position) { showToast('Employee ID, email, and position required.', 'danger'); return; }
  const userAcc = window.db.accounts.find(a => a.email === userEmail);
  if (!userAcc) { showToast('No account found with that email.', 'danger'); return; }

  if (idx === '') {
    window.db.employees.push({ empId, userEmail, userId: userAcc.id, position, deptId, hireDate });
    showToast('Employee added.', 'success');
  } else {
    Object.assign(window.db.employees[idx], { empId, userEmail, userId: userAcc.id, position, deptId, hireDate });
    showToast('Employee updated.', 'success');
  }
  saveToStorage();
  hidePanel('emp-form-container');
  clearEmpForm();
  renderEmployeesTable();
}

function deleteEmployee(i) {
  if (!confirm('Delete this employee record?')) return;
  window.db.employees.splice(i, 1);
  saveToStorage();
  renderEmployeesTable();
  showToast('Employee deleted.', 'success');
}

function clearEmpForm() {
  ['emp-id', 'emp-email', 'emp-position', 'emp-hiredate'].forEach(id => document.getElementById(id).value = '');
}

function populateDeptDropdown(selectId) {
  const sel = document.getElementById(selectId);
  sel.innerHTML = '';
  window.db.departments.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = d.name;
    sel.appendChild(opt);
  });
}

// =====================================================
// PHASE 7: REQUESTS
// =====================================================
function initRequestModal() {
  document.getElementById('req-type').value = 'Equipment';
  document.getElementById('req-items-container').innerHTML = '';
  addItemRow();
}

function addItemRow() {
  const container = document.getElementById('req-items-container');
  const row = document.createElement('div');
  row.className = 'd-flex gap-2 mb-2 align-items-center item-row';
  row.innerHTML = `
    <input type="text" class="form-control item-name" placeholder="Item name" />
    <input type="number" class="form-control item-qty" value="1" min="1" style="width:80px" />
    <button class="btn btn-sm btn-outline-danger remove-item-btn" onclick="removeItemRow(this)">×</button>`;
  container.appendChild(row);
  // First row shows "+" to add more; subsequent rows show "×" to remove
  if (container.children.length === 1) {
    row.querySelector('.remove-item-btn').textContent = '+';
    row.querySelector('.remove-item-btn').onclick = addItemRow;
  }
}

function removeItemRow(btn) {
  const container = document.getElementById('req-items-container');
  if (container.children.length <= 1) { showToast('At least one item required.', 'warning'); return; }
  btn.closest('.item-row').remove();
}

function submitRequest(modal) {
  const type = document.getElementById('req-type').value;
  const rows = document.querySelectorAll('#req-items-container .item-row');
  const items = [];
  rows.forEach(row => {
    const name = row.querySelector('.item-name').value.trim();
    const qty = parseInt(row.querySelector('.item-qty').value) || 1;
    if (name) items.push({ name, qty });
  });
  if (items.length === 0) { showToast('Add at least one item.', 'danger'); return; }
  window.db.requests.push({
    id: 'req_' + Date.now(),
    type,
    items,
    status: 'Pending',
    date: new Date().toLocaleDateString(),
    employeeEmail: currentUser.email
  });
  saveToStorage();
  modal.hide();
  renderRequestsList();
  showToast('Request submitted!', 'success');
}

function renderRequestsList() {
  if (!currentUser) return;
  const myReqs = window.db.requests.filter(r => r.employeeEmail === currentUser.email);
  const tbody = document.getElementById('requests-tbody');
  const emptyDiv = document.getElementById('requests-empty');
  const tableWrap = document.getElementById('requests-table-wrap');

  tbody.innerHTML = '';
  if (myReqs.length === 0) {
    emptyDiv.classList.remove('d-none');
    tableWrap.classList.add('d-none');
    return;
  }
  emptyDiv.classList.add('d-none');
  tableWrap.classList.remove('d-none');

  myReqs.forEach((req, i) => {
    const badgeClass = req.status === 'Pending' ? 'badge-pending'
      : req.status === 'Approved' ? 'badge-approved'
      : 'badge-rejected';
    const itemsSummary = req.items.map(it => `${it.name} (×${it.qty})`).join(', ');
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${i + 1}</td>
      <td>${req.type}</td>
      <td>${itemsSummary}</td>
      <td>${req.date}</td>
      <td><span class="badge ${badgeClass}">${req.status}</span></td>`;
    tbody.appendChild(tr);
  });
}

// =====================================================
// UTILITIES
// =====================================================
function showFormError(el, msg) {
  el.textContent = msg;
  el.classList.remove('d-none');
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const colorMap = { success: 'bg-success', danger: 'bg-danger', warning: 'bg-warning', info: 'bg-info' };
  toast.className = `toast align-items-center text-white ${colorMap[type] || 'bg-secondary'} border-0 show mb-2`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

function showPanel(id) {
  document.getElementById(id).style.setProperty('display', 'block', 'important');
}

function hidePanel(id) {
  document.getElementById(id).style.setProperty('display', 'none', 'important');
}
