// AquaGuard App - Complete JS with Auth & CRUD - Fixed
// Demo admin password: "1234" -> simpleHash('1234') === '1509442'
const ADMIN_PASSWORD = '1509442';

function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // 32bit int
  }
  return Math.abs(hash).toString();
}

// --- Users store (simple username/password) ---
function getUsers() {
  return JSON.parse(localStorage.getItem('users') || '[]');
}

function saveUsers(list) {
  localStorage.setItem('users', JSON.stringify(list));
}

function ensureDefaultAdmin() {
  const users = getUsers();
  if (!users || users.length === 0) {
    // seed a default admin user for demo: admin / 1234
    const u = { username: 'admin', passwordHash: simpleHash('1234'), createdAt: Date.now() };
    saveUsers([u]);
  }
}

// --- Authentication helpers ---
// Admin hash is fixed in code (demo). To customize, manually update ADMIN_PASSWORD in js/app.js.
// legacy: admin password constant remains for reference but users store is used for auth

// Stores an expiry timestamp in localStorage to mark admin session
function setAdminSession(durationMs = 30 * 60 * 1000) { // default 30 minutes
  const expiry = Date.now() + durationMs;
  localStorage.setItem('adminExpiry', String(expiry));
}

function isAdmin() {
  const expiry = localStorage.getItem('adminExpiry');
  return !!expiry && Date.now() < parseInt(expiry, 10);
}

function login() {
  const pwEl = document.getElementById('password');
  const userEl = document.getElementById('username');
  const statusEl = document.getElementById('loginStatus');
  const pw = pwEl ? pwEl.value : '';
  const user = userEl ? userEl.value.trim() : '';
  ensureDefaultAdmin();
  const users = getUsers();
  const found = users.find(u => u.username === user && u.passwordHash === simpleHash(pw));
  if (found) {
    setAdminSession();
    try { if (user) localStorage.setItem('adminUser', user); } catch(e) {}
    if (statusEl) {
      statusEl.textContent = 'Login successful. Redirecting...';
      statusEl.style.background = '#d4edda';
      statusEl.style.color = '#155724';
    }
    // short delay so user sees message
    setTimeout(() => window.location.href = 'complaint.html', 700);
    return true;
  }
  if (statusEl) {
    statusEl.textContent = 'Incorrect password';
    statusEl.style.background = '#f8d7da';
    statusEl.style.color = '#721c24';
  }
  return false;
}

// Signup removed: no owner functions available in client-side code.

function logout() {
  localStorage.removeItem('adminExpiry');
  localStorage.removeItem('adminUser');
  // Redirect to login page after clearing session
  window.location.href = 'login.html';
}

function renderHeaderAuth() {
  const nav = document.querySelector('nav.container');
  if (!nav) return;
  // do not show admin status on the public homepage
  const path = window.location.pathname || '';
  const isHome = path === '/' || path.endsWith('/index.html') || path.endsWith('index.html');
  if (isHome) return;
  // remove existing status if present
  const existing = nav.querySelector('.admin-status');
  if (existing) existing.remove();
  const isAdm = isAdmin();
  const wrapper = document.createElement('div');
  wrapper.className = 'admin-status';
  wrapper.style.marginLeft = 'auto';
  wrapper.style.display = 'flex';
  wrapper.style.alignItems = 'center';
  wrapper.style.gap = '0.6rem';
  if (isAdm) {
    const user = localStorage.getItem('adminUser') || 'admin';
    const lbl = document.createElement('span');
    lbl.textContent = user;
    lbl.style.fontWeight = '600';
    lbl.style.color = '#064e3b';
    wrapper.appendChild(lbl);
    const btn = document.createElement('button');
    btn.textContent = 'Logout';
    btn.style.background = '#dc3545';
    btn.style.color = '#fff';
    btn.style.border = 'none';
    btn.style.padding = '0.35rem 0.6rem';
    btn.style.borderRadius = '4px';
    btn.style.cursor = 'pointer';
    btn.addEventListener('click', logout);
    wrapper.appendChild(btn);
  } else {
    const link = document.createElement('a');
    link.href = 'login.html';
    link.textContent = 'Admin Login';
    link.style.color = '#007bff';
    wrapper.appendChild(link);
  }
  nav.appendChild(wrapper);
}

// Used by links that conditionally navigate to protected pages
function checkAuth() {
  if (isAdmin()) return true;
  alert('Admin login required');
  window.location.href = 'login.html';
  return false;
}

// --- Complaints: storage, rendering and admin notification badge ---
function getComplaints() {
  return JSON.parse(localStorage.getItem('complaints') || '[]');
}

function saveComplaints(list) {
  localStorage.setItem('complaints', JSON.stringify(list));
}

function addComplaint() {
  const nameEl = document.getElementById('name');
  const mobileEl = document.getElementById('mobile');
  const problemEl = document.getElementById('problem');
  const name = nameEl ? nameEl.value.trim() : '';
  const mobile = mobileEl ? mobileEl.value.trim() : '';
  const problem = problemEl ? problemEl.value.trim() : '';
  if (!name || !mobile || !problem) return alert('Please fill all fields');
  const complaints = getComplaints();
  const c = { id: Date.now(), name, mobile, problem, createdAt: Date.now(), status: 'new' };
  complaints.push(c);
  saveComplaints(complaints);
  updateComplaintNotification();
  loadComplaints();
  alert('Complaint registered. Our team will contact you shortly.');
}

function loadComplaints() {
  const listEl = document.getElementById('complaintList');
  if (!listEl) return;
  const complaints = getComplaints().slice().sort((a,b) => b.createdAt - a.createdAt);
  if (!complaints.length) {
    listEl.innerHTML = '<li>No complaints yet.</li>';
    return;
  }
  listEl.innerHTML = complaints.map(c => {
    const date = new Date(c.createdAt).toLocaleString();
    const statusBadge = c.status === 'new' ? '<span style="color:#fff;background:#dc3545;padding:0.15rem 0.4rem;border-radius:4px;margin-left:0.5rem;font-size:0.8rem">NEW</span>' : '<span style="color:#155724;background:#d4edda;padding:0.15rem 0.4rem;border-radius:4px;margin-left:0.5rem;font-size:0.8rem">RESOLVED</span>';
    return `
      <li style="border-bottom:1px solid #eee;padding:0.75rem 0;">\n        <div><strong>${escapeHtml(c.name)}</strong> (${escapeHtml(c.mobile)}) ${statusBadge}</div>\n        <div style="margin-top:0.4rem">${escapeHtml(c.problem)}</div>\n        <div style="margin-top:0.5rem;font-size:0.85rem;color:#666">${date}</div>\n        <div style="margin-top:0.5rem">\n          ${c.status === 'new' ? `<button onclick="markResolved(${c.id})" style="margin-right:0.5rem">Mark Resolved</button>` : ''}
          <button onclick="deleteComplaint(${c.id})" style="background:#dc3545;color:white;padding:0.25rem 0.5rem;border:none;border-radius:3px;cursor:pointer">Delete</button>\n        </div>\n      </li>`;
  }).join('');
}

function markResolved(id) {
  const complaints = getComplaints();
  const i = complaints.findIndex(c => c.id === id);
  if (i === -1) return;
  complaints[i].status = 'resolved';
  saveComplaints(complaints);
  updateComplaintNotification();
  loadComplaints();
}

function deleteComplaint(id) {
  let complaints = getComplaints();
  complaints = complaints.filter(c => c.id !== id);
  saveComplaints(complaints);
  updateComplaintNotification();
  loadComplaints();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
}

  function generatePlaceholderDataUrl(text) {
    const label = escapeHtml((text || '').slice(0, 20));
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400'><rect width='100%' height='100%' fill='%23f3f4f6'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23999' font-family='Arial, Helvetica, sans-serif' font-size='20'>${label}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

function updateComplaintNotification() {
  const complaints = getComplaints();
  const newCount = complaints.filter(c => c.status === 'new').length;
  // find all complaint links in nav and attach/update badge
  const anchors = document.querySelectorAll('a[href="complaint.html"]');
  // If not admin, remove any badges and don't create new ones
  if (!isAdmin()) {
    anchors.forEach(a => {
      const existing = a.querySelector('.complaint-badge');
      if (existing) existing.remove();
    });
    return;
  }
  // Only show badge on the admin panel page (complaint.html)
  const path = window.location.pathname || '';
  const onComplaintPage = path.endsWith('/complaint.html') || path.endsWith('complaint.html');
  if (!onComplaintPage) {
    // remove any existing badges if present on other pages
    anchors.forEach(a => {
      const existing = a.querySelector('.complaint-badge');
      if (existing) existing.remove();
    });
    return;
  }

  // Admin on complaint page: create or update badges
  anchors.forEach(a => {
    let badge = a.querySelector('.complaint-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'complaint-badge';
      badge.style.marginLeft = '6px';
      badge.style.background = '#dc3545';
      badge.style.color = '#fff';
      badge.style.padding = '0.12rem 0.45rem';
      badge.style.borderRadius = '999px';
      badge.style.fontSize = '0.75rem';
      badge.style.display = 'inline-block';
      a.appendChild(badge);
    }
    if (newCount > 0) {
      badge.textContent = newCount;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  });
}

// --- Admin dropdown preview and CSV export ---
function exportComplaints() {
  const complaints = getComplaints();
  if (!complaints.length) return alert('No complaints to export');
  const headers = ['id', 'name', 'mobile', 'problem', 'status', 'createdAt'];
  const rows = complaints.map(c => [c.id, c.name, c.mobile, c.problem.replace(/"/g, '""'), c.status, new Date(c.createdAt).toISOString()].map(v => `"${v}"`).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `complaints_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function renderComplaintDropdown() {
  // attach dropdown to the first complaint nav link
  const anchor = document.querySelector('a[href="complaint.html"]');
  if (!anchor) return;
  // avoid creating dropdown on main page (index) — keep main page clean
  const p = window.location.pathname || '';
  const isRoot = p === '/' || p.endsWith('/index.html') || p.endsWith('index.html');
  if (isRoot) return;

  // avoid duplicate
  if (document.getElementById('complaintDropdown')) return;

  const wrapper = document.createElement('div');
  wrapper.id = 'complaintDropdown';
  wrapper.style.position = 'absolute';
  wrapper.style.minWidth = '320px';
  wrapper.style.maxWidth = '420px';
  wrapper.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
  wrapper.style.background = '#fff';
  wrapper.style.border = '1px solid #eee';
  wrapper.style.borderRadius = '6px';
  wrapper.style.padding = '0.5rem';
  wrapper.style.zIndex = '9999';
  wrapper.style.display = 'none';

  // header with title and export button
  const hdr = document.createElement('div');
  hdr.style.display = 'flex';
  hdr.style.justifyContent = 'space-between';
  hdr.style.alignItems = 'center';
  hdr.style.marginBottom = '0.5rem';
  hdr.innerHTML = `<strong>New Complaints</strong>`;
  const exportBtn = document.createElement('button');
  exportBtn.textContent = 'Export CSV';
  exportBtn.style.background = '#28a745';
  exportBtn.style.color = 'white';
  exportBtn.style.border = 'none';
  exportBtn.style.padding = '0.25rem 0.5rem';
  exportBtn.style.borderRadius = '4px';
  exportBtn.style.cursor = 'pointer';
  exportBtn.addEventListener('click', (e) => { e.stopPropagation(); exportComplaints(); });
  hdr.appendChild(exportBtn);
  wrapper.appendChild(hdr);

  const list = document.createElement('div');
  list.id = 'complaintDropdownList';
  list.style.maxHeight = '220px';
  list.style.overflow = 'auto';
  wrapper.appendChild(list);

  document.body.appendChild(wrapper);

  // position wrapper under anchor
  function position() {
    const rect = anchor.getBoundingClientRect();
    wrapper.style.top = `${rect.bottom + window.scrollY + 6}px`;
    wrapper.style.left = `${rect.left + window.scrollX}px`;
  }

  function populate() {
    const complaints = getComplaints().filter(c => c.status === 'new').slice().sort((a,b) => b.createdAt - a.createdAt).slice(0,5);
    if (!complaints.length) {
      list.innerHTML = '<div style="padding:0.5rem;color:#666">No new complaints</div>';
      return;
    }
    list.innerHTML = complaints.map(c => {
      const short = c.problem.length > 80 ? c.problem.substring(0,80) + '...' : c.problem;
      return `<div style="padding:0.5rem;border-bottom:1px solid #f1f1f1">`+
             `<div style="font-weight:600">${escapeHtml(c.name)} <span style=\"color:#999;font-weight:400;margin-left:6px;font-size:0.85rem\">${new Date(c.createdAt).toLocaleString()}</span></div>`+
             `<div style="margin-top:0.25rem;color:#333">${escapeHtml(short)}</div>`+
             `</div>`;
    }).join('');
  }

  // toggle on click only for admins
  anchor.addEventListener('click', (e) => {
    if (!isAdmin()) return; // don't open for non-admins
    e.preventDefault();
    position();
    populate();
    wrapper.style.display = wrapper.style.display === 'none' ? 'block' : 'none';
  });

  // hide when clicking outside
  document.addEventListener('click', (ev) => {
    if (!wrapper.contains(ev.target) && ev.target !== anchor && !anchor.contains(ev.target)) {
      wrapper.style.display = 'none';
    }
  });

  // reposition on resize/scroll
  window.addEventListener('resize', position);
  window.addEventListener('scroll', position);
}


// ... all previous functions unchanged until renderProducts section ...

function renderProducts(products, query = '') {
  const list = document.getElementById('productList');
  if (!list) return;
  
  const filtered = query ? products.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) || 
    p.type.toLowerCase().includes(query.toLowerCase())
  ) : products;
  
  list.innerHTML = filtered.map(p => `
    <li style="border-bottom:1px solid #eee;padding:1rem 0;display:flex;justify-content:space-between;">
      <div>
        <strong>${p.name}</strong> (${p.type})<br>${p.desc.substring(0, 100)}${p.desc.length > 100 ? '...' : ''}
        ${p.image ? `<br><img src="${p.image}" style="max-width:100px;">` : ''}
        <br><strong>Stock:</strong> <span id="stock-${p.id}">${p.stockQty}</span>
      </div>
      <div class="stock-controls">
        <button onclick="updateStock(${p.id},1)" style="background:#28a745;color:white;padding:0.3rem 0.6rem;border:none;border-radius:3px;margin-right:0.3rem">+</button>
        <button onclick="updateStock(${p.id},-1)" style="background:#ffc107;color:black;padding:0.3rem 0.6rem;border:none;border-radius:3px;margin-right:0.3rem">-</button>
        <input type="number" class="stock-input" min="0" value="${p.stockQty}" onchange="bulkUpdateStock(${p.id}, this.value)" style="width:70px;padding:0.3rem;">
        <button onclick="bulkUpdateStock(${p.id}, this.previousElementSibling.value)" class="set-stock-btn" style="padding:0.3rem 0.6rem;">Set</button>
        <i class="fas fa-trash" onclick="deleteProduct(${p.id})" style="cursor:pointer;color:#dc3545;font-size:1.2rem;margin-left:0.5rem" title="Delete"></i>
      </div>
    </li>
  `).join('');
  
  const summaryEl = document.getElementById('stockSummary');
  if (summaryEl) {
    const total = filtered.length;
    const lowStock = filtered.filter(p => p.stockQty < 5).length;
    const totalQty = filtered.reduce((sum, p) => sum + p.stockQty, 0);
    summaryEl.innerHTML = `<h4>Stock Summary</h4><div>Total: ${total} | Low Stock: <span style="color:orange">${lowStock}</span> | Qty: ${totalQty}</div>`;
  }
}

// Read-only renderer for public pages (no admin controls)
function renderProductsPreview(products) {
  const list = document.getElementById('productListPreview') || document.getElementById('productList');
  if (!list) return;
  const items = products || JSON.parse(localStorage.getItem('products') || '[]');
  if (!items.length) {
    list.innerHTML = '<li style="padding:1rem;color:#666">No products available.</li>';
    const summaryEl = document.getElementById('stockSummary');
    if (summaryEl) summaryEl.innerHTML = '';
    return;
  }
  // render as responsive grid with image placeholders
  list.style.display = 'grid';
  list.style.gridTemplateColumns = 'repeat(auto-fill, minmax(260px, 1fr))';
  list.style.gap = '1rem';
  list.innerHTML = items.map(p => {
    const imgSrc = p.image && p.image.trim() ? p.image : generatePlaceholderDataUrl(p.name || 'Product');
    const desc = p.desc ? escapeHtml(p.desc.substring(0,200)) + (p.desc.length > 200 ? '...' : '') : '';
    return `
    <li style="list-style:none;border:1px solid #eee;padding:0.75rem;border-radius:8px;display:flex;flex-direction:column;gap:0.5rem;background:#fff">
      <div style="width:100%;height:160px;overflow:hidden;border-radius:6px;display:flex;align-items:center;justify-content:center;background:#fafafa">
        <img src="${imgSrc}" alt="${escapeHtml(p.name)}" style="width:100%;height:100%;object-fit:cover;display:block">
      </div>
      <div style="padding-top:0.25rem;">
        <div style="font-weight:700">${escapeHtml(p.name)}</div>
        <div style="color:#666;font-size:0.9rem">${escapeHtml(p.type || '')}</div>
        <div style="margin-top:0.5rem;color:#333;font-size:0.95rem">${desc}</div>
        <div style="margin-top:0.6rem;font-size:0.9rem;color:#333"><strong>Stock:</strong> ${p.stockQty || 0}</div>
      </div>
    </li>`;
  }).join('');

  const summaryEl = document.getElementById('stockSummary');
  if (summaryEl) {
    const total = items.length;
    const lowStock = items.filter(p => p.stockQty < 5).length;
    const totalQty = items.reduce((sum, p) => sum + (p.stockQty || 0), 0);
    summaryEl.innerHTML = `<div>Products: ${total} | Low stock: <span style="color:orange">${lowStock}</span> | Total qty: ${totalQty}</div>`;
  }
}

function loadProductsPreview() {
  renderProductsPreview(JSON.parse(localStorage.getItem('products') || '[]'));
}

// Seed demo products if none exist (safe: only runs when products list is empty)
function seedDemoProducts() {
  const existing = JSON.parse(localStorage.getItem('products') || '[]');
  if (existing && existing.length) return;
  const demo = [
    { id: 1, name: 'AquaGuard Classic', type: 'RO', desc: 'Reliable RO purifier for homes.', stockQty: 12, image: '' },
    { id: 2, name: 'AquaGuard Compact', type: 'UV', desc: 'Compact UV purifier for small kitchens.', stockQty: 5, image: '' },
    { id: 3, name: 'AquaGuard Pro 2000', type: 'RO+UV', desc: 'High capacity unit for large families.', stockQty: 3, image: '' },
    { id: 4, name: 'AquaGuard Filter Pack', type: 'Accessory', desc: 'Replacement filter pack (6 months).', stockQty: 50, image: '' }
  ];
  localStorage.setItem('products', JSON.stringify(demo));
}

function updateStock(id, delta) {
  let products = JSON.parse(localStorage.getItem('products') || '[]');
  const i = products.findIndex(p => p.id === id);
  if (i > -1) {
    products[i].stockQty = Math.max(0, (products[i].stockQty || 0) + delta);
    localStorage.setItem('products', JSON.stringify(products));
    loadProducts();
  }
}

function bulkUpdateStock(id, newQtyStr) {
  const newQty = parseInt(newQtyStr);
  if (isNaN(newQty) || newQty < 0) return alert('Valid qty ≥ 0');
  let products = JSON.parse(localStorage.getItem('products') || '[]');
  const i = products.findIndex(p => p.id === id);
  if (i > -1) {
    products[i].stockQty = newQty;
    localStorage.setItem('products', JSON.stringify(products));
    loadProducts();
    alert(`Stock set to ${newQty}`);
  }
}

function loadProducts(query = '') {
  renderProducts(JSON.parse(localStorage.getItem('products') || '[]'), query);
}

function exportProducts() {
  const products = JSON.parse(localStorage.getItem('products') || '[]');
  const headers = ['id', 'name', 'type', 'stockQty', 'desc'];
  const csv = [headers.join(','), ...products.map(p => [p.id, p.name, p.type, p.stockQty, `"${p.desc}"`].join(',')) ].join('\\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'stock.csv';
  link.click();
}
// --- Employees: storage, rendering, export, and location tracking ---
function getEmployees() {
  return JSON.parse(localStorage.getItem('employees') || '[]');
}

function saveEmployees(list) {
  localStorage.setItem('employees', JSON.stringify(list));
}

// --- Attendance storage ---
function getAttendance() {
  return JSON.parse(localStorage.getItem('attendance') || '{}');
}

function saveAttendance(obj) {
  localStorage.setItem('attendance', JSON.stringify(obj));
}

// Record attendance: status = 'present' | 'absent' | 'off'
function recordAttendance(empId, dateStr, status) {
  const att = getAttendance();
  if (!att[dateStr]) att[dateStr] = {};
  att[dateStr][empId] = status;
  saveAttendance(att);
}

function getAttendanceForEmployee(empId, days=30) {
  const att = getAttendance();
  const today = new Date();
  const res = [];
  for (let i=0;i<days;i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0,10);
    const status = (att[key] && att[key][empId]) || '';
    res.push({ date: key, status });
  }
  return res;
}

function exportEmployeesWithAttendance() {
  const employees = getEmployees();
  if (!employees.length) return alert('No employees to export');
  const att = getAttendance();
  // build a wide CSV with last 30 days
  const days = 30;
  const headers = ['id','name','role','status','salary','assignedLocation','email','phone'];
  const dayKeys = [];
  const today = new Date();
  for (let i=0;i<days;i++) {
    const d = new Date(); d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0,10);
    dayKeys.push(key);
    headers.push(key);
  }
  const rows = employees.map(e => {
    const base = [e.id, e.name, e.role, e.status, e.salary, e.assignedLocation, (e.email||''), (e.phone||'')];
    const attRow = dayKeys.map(k => ((att[k] && att[k][e.id]) || ''));
    const row = base.concat(attRow);
    return row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `employees_attendance_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function addEmployee() {
  const name = (document.getElementById('empname') || {}).value || '';
  const assignedLocation = (document.getElementById('emplocation') || {}).value || '';
  const email = (document.getElementById('empemail') || {}).value || '';
  const phone = (document.getElementById('empphone') || {}).value || '';
  const role = (document.getElementById('emprole') || {}).value || '';
  const status = (document.getElementById('empstatus') || {}).value || '';
  const salary = parseFloat((document.getElementById('empsalary') || {}).value || '0') || 0;
  if (!name || !assignedLocation || !role || !status) return alert('Please fill required fields');
  const employees = getEmployees();
  const emp = {
    id: Date.now(),
    name: name.trim(),
    assignedLocation: assignedLocation.trim(),
    email: email.trim(),
    phone: phone.trim(),
    role,
    status,
    salary,
    currentLocation: null, // {lat, lng, place, updatedAt}
    createdAt: Date.now()
  };
  employees.push(emp);
  saveEmployees(employees);
  loadEmployees();
  // reset form
  document.getElementById('employeeForm').reset();
  alert('Employee added');
}

function loadEmployees() {
  const listEl = document.getElementById('employeeList');
  if (!listEl) return;
  const employees = getEmployees().slice().sort((a,b) => b.createdAt - a.createdAt);
  if (!employees.length) {
    listEl.innerHTML = '<li style="padding:0.75rem;color:#666">No employees yet.</li>';
    return;
  }
  listEl.innerHTML = employees.map(emp => {
    const loc = emp.currentLocation;
    const locLine = loc ? `<div style="margin-top:0.5rem;color:#333">Current: ${escapeHtml(loc.place || '')} (${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}) <span style="color:#666;font-size:0.85rem;margin-left:6px">${new Date(loc.updatedAt).toLocaleString()}</span></div>` : '<div style="margin-top:0.5rem;color:#666">No current location</div>';
    const todayKey = new Date().toISOString().slice(0,10);
    const attendanceStore = getAttendance();
    const todayStatus = (attendanceStore[todayKey] && attendanceStore[todayKey][emp.id]) || '';
    const attDisplay = todayStatus ? `<div style="margin-top:0.5rem;color:#0b5ed7;font-weight:600">Today: ${escapeHtml(todayStatus)}</div>` : `<div style="margin-top:0.5rem;color:#6c757d">Today: not marked</div>`;
    const adminButtons = isAdmin() ? (`<button onclick="recordAttendance(${emp.id}, '${todayKey}', 'present'); loadEmployees();" style="padding:0.25rem 0.5rem;border-radius:4px;border:none;background:#198754;color:#fff;cursor:pointer">Mark Present</button><button onclick="recordAttendance(${emp.id}, '${todayKey}', 'absent'); loadEmployees();" style="padding:0.25rem 0.5rem;border-radius:4px;border:none;background:#dc3545;color:#fff;cursor:pointer">Mark Absent</button>`) : '';
    return `
      <li style="border-bottom:1px solid #eee;padding:0.75rem 0;display:flex;justify-content:space-between;align-items:flex-start">\n        <div style=\"max-width:72%\">\n          <div style=\"font-weight:700\">${escapeHtml(emp.name)} <span style=\"font-size:0.9rem;color:#666;font-weight:400;margin-left:8px\">${escapeHtml(emp.role)}</span></div>\n          <div style=\"margin-top:0.25rem;color:#444\">${escapeHtml(emp.assignedLocation)} | ${escapeHtml(emp.phone || '')} | ${escapeHtml(emp.email || '')}</div>\n          <div style=\"margin-top:0.5rem;color:#333;font-size:0.95rem\"><strong>Status:</strong> ${escapeHtml(emp.status)} | <strong>Salary:</strong> ₹${emp.salary}</div>\n          ${locLine}\n          ${attDisplay}\n        </div>\n        <div style=\"display:flex;flex-direction:column;gap:0.4rem;align-items:flex-end\">\n          <button onclick=\"setEmployeeLocationFromBrowser(${emp.id})\" style=\"padding:0.35rem 0.6rem;border-radius:4px;border:none;background:#007bff;color:#fff;cursor:pointer\">Update Location (GPS)</button>\n          <button onclick=\"promptSetLocation(${emp.id})\" style=\"padding:0.35rem 0.6rem;border-radius:4px;border:none;background:#6c757d;color:#fff;cursor:pointer\">Set Location (Manual)</button>\n          <button onclick=\"openEmployeeMap(${emp.id})\" style=\"padding:0.35rem 0.6rem;border-radius:4px;border:none;background:#28a745;color:#fff;cursor:pointer\">View on Map</button>\n          <div style=\"display:flex;flex-direction:column;gap:0.35rem;align-items:flex-end;width:100%\">\n            <div style=\"display:flex;gap:0.4rem;align-items:center\">\n              ${adminButtons}\n            </div>\n            <button onclick=\"deleteEmployee(${emp.id})\" style=\"padding:0.25rem 0.5rem;border-radius:4px;border:none;background:#dc3545;color:#fff;cursor:pointer\">Delete</button>\n          </div>\n        </div>\n      </li>`;
  }).join('');
}

function deleteEmployee(id) {
  if (!confirm('Delete this employee?')) return;
  let employees = getEmployees();
  employees = employees.filter(e => e.id !== id);
  saveEmployees(employees);
  loadEmployees();
}

function exportEmployees() {
  const employees = getEmployees();
  if (!employees.length) return alert('No employees to export');
  const headers = ['id','name','role','status','salary','assignedLocation','email','phone','currentLat','currentLng','currentPlace','currentUpdatedAt','createdAt'];
  const rows = employees.map(e => {
    const loc = e.currentLocation || {};
    const row = [e.id, e.name, e.role, e.status, e.salary, e.assignedLocation, (e.email||''), (e.phone||''), (loc.lat||''), (loc.lng||''), (loc.place||''), (loc.updatedAt? new Date(loc.updatedAt).toISOString():''), new Date(e.createdAt).toISOString()];
    return row.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `employees_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// --- Expenses: storage, rendering, import/export ---
function getExpenses() {
  return JSON.parse(localStorage.getItem('expenses') || '[]');
}

function saveExpenses(list) {
  localStorage.setItem('expenses', JSON.stringify(list));
}

function addExpense() {
  const desc = (document.getElementById('expDesc') || {}).value || '';
  const amountRaw = (document.getElementById('expAmount') || {}).value || '';
  const amount = parseFloat(amountRaw);
  if (!desc || isNaN(amount) || amount < 0) return alert('Provide a valid description and amount');
  const expenses = getExpenses();
  const e = { id: Date.now(), desc: desc.trim(), amount: amount, createdAt: Date.now() };
  expenses.push(e);
  saveExpenses(expenses);
  loadExpenses();
  document.getElementById('expenseForm')?.reset();
}

function deleteExpense(id) {
  if (!confirm('Delete this expense?')) return;
  let ex = getExpenses();
  ex = ex.filter(x => x.id !== id);
  saveExpenses(ex);
  loadExpenses();
}

function loadExpenses() {
  const listEl = document.getElementById('expenseList');
  if (!listEl) return;
  const ex = getExpenses().slice().sort((a,b) => b.createdAt - a.createdAt).slice(0,20);
  if (!ex.length) {
    listEl.innerHTML = '<li style="padding:0.5rem;color:#666">No expenses recorded.</li>';
    return;
  }
  const rows = ex.map(e => {
    const date = new Date(e.createdAt).toLocaleString();
    const delBtn = isAdmin() ? `<button onclick="deleteExpense(${e.id})" style="background:#dc3545;color:#fff;border:none;padding:0.25rem 0.5rem;border-radius:4px;cursor:pointer">Delete</button>` : '';
    return `<li style="padding:0.5rem;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:center"><div><strong>₹${e.amount.toFixed(2)}</strong> — ${escapeHtml(e.desc)}<div style="color:#666;font-size:0.85rem">${date}</div></div><div>${delBtn}</div></li>`;
  }).join('');
  listEl.innerHTML = rows;
}

function exportExpenses() {
  const ex = getExpenses();
  if (!ex.length) return alert('No expenses to export');
  const headers = ['id','description','amount','createdAt'];
  const rows = ex.map(e => [e.id, `"${String(e.desc).replace(/"/g,'""') }"`, e.amount, new Date(e.createdAt).toISOString()].join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `expenses_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function parseCSV(text) {
  const lines = text.replace(/\r/g,'').split('\n').filter(Boolean);
  const out = [];
  for (let i=0;i<lines.length;i++) {
    const line = lines[i];
    const row = [];
    let cur = '';
    let inQuotes = false;
    for (let j=0;j<line.length;j++) {
      const ch = line[j];
      if (ch === '"') {
        if (inQuotes && line[j+1] === '"') { cur += '"'; j++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        row.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    row.push(cur);
    out.push(row.map(s => s.trim()));
  }
  return out;
}

function importExpensesFromFileInput() {
  const fi = document.getElementById('expenseImportFile');
  if (!fi || !fi.files || !fi.files.length) return alert('Choose a CSV file to import');
  const file = fi.files[0];
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const text = e.target.result;
      const rows = parseCSV(text);
      if (!rows.length) return alert('No data found in CSV');
      // first row headers
      const headers = rows[0].map(h => h.toLowerCase());
      const descIdx = headers.findIndex(h => h.includes('desc') || h.includes('description'));
      const amountIdx = headers.findIndex(h => h.includes('amount'));
      const dateIdx = headers.findIndex(h => h.includes('date') || h.includes('created'));
      const toAdd = [];
      for (let i=1;i<rows.length;i++) {
        const r = rows[i];
        if (!r || r.length === 0) continue;
        const desc = descIdx >= 0 ? r[descIdx] : (r[0] || '');
        const amount = amountIdx >= 0 ? parseFloat(r[amountIdx]) : parseFloat(r[1] || 0);
        const createdAt = dateIdx >= 0 ? (Date.parse(r[dateIdx]) || Date.now()) : Date.now();
        if (!desc || isNaN(amount)) continue;
        toAdd.push({ id: Date.now() + i, desc: desc, amount: amount, createdAt });
      }
      if (!toAdd.length) return alert('No valid expense rows found');
      const existing = getExpenses();
      saveExpenses(existing.concat(toAdd));
      loadExpenses();
      alert(`Imported ${toAdd.length} expenses`);
      fi.value = '';
    } catch (err) {
      alert('Failed to import CSV: ' + err.message);
    }
  };
  reader.readAsText(file);
}

// Prompt-based manual set: ask for 'lat,lng' or place name
function promptSetLocation(id) {
  const inp = prompt('Enter location as "lat,lng" (e.g. 12.9716,77.5946) or a place name:');
  if (!inp) return;
  const parts = inp.split(',').map(s => s.trim());
  if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
    updateEmployeeLocation(id, parseFloat(parts[0]), parseFloat(parts[1]), 'Manual');
  } else {
    // store as place name only
    updateEmployeeLocation(id, null, null, inp);
  }
}

function updateEmployeeLocation(id, lat, lng, place) {
  const employees = getEmployees();
  const i = employees.findIndex(e => e.id === id);
  if (i === -1) return alert('Employee not found');
  employees[i].currentLocation = {
    lat: typeof lat === 'number' ? lat : (employees[i].currentLocation && employees[i].currentLocation.lat) || null,
    lng: typeof lng === 'number' ? lng : (employees[i].currentLocation && employees[i].currentLocation.lng) || null,
    place: place || (employees[i].currentLocation && employees[i].currentLocation.place) || '',
    updatedAt: Date.now()
  };
  saveEmployees(employees);
  loadEmployees();
}

function setEmployeeLocationFromBrowser(id) {
  if (!('geolocation' in navigator)) return alert('Geolocation not available in this browser');
  const btn = event && event.target;
  const originalText = btn && btn.textContent;
  if (btn) btn.textContent = 'Locating...';
  navigator.geolocation.getCurrentPosition(pos => {
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const place = `GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
    updateEmployeeLocation(id, lat, lng, place);
    if (btn) btn.textContent = originalText || 'Update Location (GPS)';
  }, err => {
    if (btn) btn.textContent = originalText || 'Update Location (GPS)';
    alert('Geolocation failed: ' + (err.message || err.code));
  }, { enableHighAccuracy: true, timeout: 15000 });
}

function openEmployeeMap(id) {
  const employees = getEmployees();
  const emp = employees.find(e => e.id === id);
  if (!emp) return alert('Employee not found');
  const loc = emp.currentLocation;
  if (!loc || (!loc.lat && !loc.lng)) return alert('No coordinates available for this employee');
  const url = `https://www.openstreetmap.org/?mlat=${loc.lat}&mlon=${loc.lng}#map=16/${loc.lat}/${loc.lng}`;
  // also update inline map placeholder if present
  const mapEl = document.getElementById('employeeMap');
  if (mapEl) {
    mapEl.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.openstreetmap.org/export/embed.html?bbox=${loc.lng-0.02}%2C${loc.lat-0.02}%2C${loc.lng+0.02}%2C${loc.lat+0.02}&layer=mapnik&marker=${loc.lat}%2C${loc.lng}`;
    iframe.style.width = '100%';
    iframe.style.height = '220px';
    iframe.style.border = 'none';
    mapEl.appendChild(iframe);
  }
  window.open(url, '_blank');
}

function updateFormMode() {
  // hide form for non-admin users (safety) but allow admins to manage
  const form = document.getElementById('employeeForm');
  if (!form) return;
  if (!isAdmin()) {
    // show read-only list and hide form
    form.style.display = 'none';
    const note = document.createElement('div');
    note.id = 'empAuthNote';
    note.style.padding = '0.75rem';
    note.style.background = '#fff3cd';
    note.style.border = '1px solid #ffeeba';
    note.style.borderRadius = '4px';
    note.style.marginTop = '0.5rem';
    note.textContent = 'Admin login required to add or modify employees.';
    form.parentNode.insertBefore(note, form.nextSibling);
  } else {
    form.style.display = '';
    const existing = document.getElementById('empAuthNote');
    if (existing) existing.remove();
  }
}

// All other functions (login, logout, employees, expenses, invoices, complaints) unchanged...
// INIT remains the same

// Basic initialization: update complaint badge on load and when auth changes
document.addEventListener('DOMContentLoaded', () => {
  ensureDefaultAdmin();
  updateComplaintNotification();
  renderHeaderAuth();
  // load products preview on homepage
  const path = window.location.pathname || '';
  const isHome = path === '/' || path.endsWith('/index.html') || path.endsWith('index.html');
  if (isHome) {
    seedDemoProducts();
    loadProductsPreview();
  }

  // mobile nav toggle
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
  }
  // also load complaints on complaint page
  if (document.getElementById('complaintList')) {
    loadComplaints();
  }
  // render admin dropdown if admin
  if (typeof isAdmin === 'function' && isAdmin()) {
    renderComplaintDropdown();
    // add export button on complaint page for admins
    const listEl = document.getElementById('complaintList');
    if (listEl) {
      const btn = document.createElement('button');
      btn.textContent = 'Export Complaints CSV';
      btn.style.background = '#28a745';
      btn.style.color = '#fff';
      btn.style.border = 'none';
      btn.style.padding = '0.5rem 0.75rem';
      btn.style.borderRadius = '4px';
      btn.style.cursor = 'pointer';
      btn.addEventListener('click', exportComplaints);
      listEl.parentNode.insertBefore(btn, listEl);
    }
  }
  // No nav interception: allow customers to reach complaint page to submit complaints
});

// Periodically refresh notification count (covers session expiry/login from other tabs)
setInterval(() => updateComplaintNotification(), 5 * 1000);
