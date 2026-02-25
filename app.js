// Initial State & Mock Data
const state = {
    view: 'dashboard',
    user: {
        name: 'Gowtham',
        role: 'Admin'
    },
    medicines: [
        { id: 1, name: 'Paracetamol', category: 'Analgesic', price: 15.00, stock: 120, expiry: '2025-12-01', rx: false },
        { id: 2, name: 'Amoxicillin', category: 'Antibiotic', price: 45.00, stock: 8, expiry: '2024-05-20', rx: true },
        { id: 3, name: 'Lisinopril', category: 'Blood Pressure', price: 65.00, stock: 45, expiry: '2025-08-15', rx: true },
        { id: 4, name: 'Cetirizine', category: 'Antihistamine', price: 10.00, stock: 2, expiry: '2024-03-10', rx: false },
        { id: 5, name: 'Metformin', category: 'Antidiabetic', price: 30.00, stock: 85, expiry: '2026-01-10', rx: true },
    ],
    customers: [],
    prescriptions: [],
    billing: {
        currentItems: [],
        subtotal: 0,
        tax: 0,
        total: 0,
        customerName: '',
        customerMobile: '',
        linkedRx: null
    },
    nextCustomerId: 1001,
    nextInvoiceId: 5001,
    nextRxId: 2001
};

// Selectors
const loginPage = document.getElementById('login-page');
const appLayout = document.getElementById('app-layout');
const loginForm = document.getElementById('login-form');
const viewContainer = document.getElementById('view-container');
const navItems = document.querySelectorAll('.nav-item');
const logoutBtn = document.getElementById('logout-btn');
const currentDateEl = document.getElementById('current-date');

// Initialize Date
currentDateEl.textContent = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
});

// App Logic
function init() {
    setupEventListeners();
}

function setupEventListeners() {
    // Login Submission
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const usernameInput = document.getElementById('username').value;
        const passwordInput = document.getElementById('password').value;

        if (usernameInput.trim() !== '' && passwordInput.trim() !== '') {
            // Update state with the entered name for personalization
            state.user.name = usernameInput;

            showView('dashboard');
            loginPage.classList.add('hidden');
            appLayout.classList.remove('hidden');

            // Sync the sidebar name immediately
            const sidebarName = document.querySelector('.user-name');
            if (sidebarName) sidebarName.textContent = usernameInput;
        } else {
            alert('Please enter both a username and password to login!');
        }
    });

    // Logout
    logoutBtn.addEventListener('click', () => {
        appLayout.classList.add('hidden');
        loginPage.classList.remove('hidden');
    });

    // Navigation
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const view = item.getAttribute('data-view');
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            showView(view);
        });
    });
}

function showView(viewName) {
    state.view = viewName;
    renderView();
}

function renderView() {
    viewContainer.innerHTML = '';

    switch (state.view) {
        case 'dashboard':
            renderDashboard();
            break;
        case 'medicines':
            renderMedicines();
            break;
        case 'inventory':
            renderInventory();
            break;
        case 'billing':
            renderBilling();
            break;
        case 'customers':
            renderCustomers();
            break;
        case 'reports':
            renderReports();
            break;
        case 'settings':
            renderSettings();
            break;
        default:
            viewContainer.innerHTML = `<h1>${state.view.charAt(0).toUpperCase() + state.view.slice(1)}</h1>`;
    }
}

// Interactivity Helpers
function handleSearch(query, type) {
    const q = query.toLowerCase();
    if (type === 'medicines') {
        const filtered = state.medicines.filter(m => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
        updateMedicineTable(filtered);
    } else if (type === 'billing') {
        const results = state.medicines.filter(m => m.name.toLowerCase().includes(q));
        showBillingSearchResults(results);
    }
}

window.handleGlobalSearch = (query) => {
    const q = query.toLowerCase();
    const resultsContainer = document.getElementById('global-search-results');
    if (!resultsContainer) return;

    if (q.length < 2) {
        resultsContainer.classList.add('hidden');
        return;
    }

    const medResults = state.medicines.filter(m => m.name.toLowerCase().includes(q)).slice(0, 3);
    const custResults = state.customers.filter(c => c.name.toLowerCase().includes(q) || c.mobile.includes(q)).slice(0, 3);

    let html = '';
    if (medResults.length > 0) {
        html += '<div style="padding: 10px; font-weight: bold; border-bottom: 1px solid #eee; background: #f8f9fa;">Medicines</div>';
        html += medResults.map(m => `
            <div class="search-item" onclick="showView('medicines')">
                <i class="fas fa-pills"></i> ${m.name} (${m.stock} in stock)
            </div>
        `).join('');
    }
    if (custResults.length > 0) {
        html += '<div style="padding: 10px; font-weight: bold; border-bottom: 1px solid #eee; background: #f8f9fa;">Customers</div>';
        html += custResults.map(c => `
            <div class="search-item" onclick="showView('customers')">
                <i class="fas fa-user"></i> ${c.name} (${c.mobile})
            </div>
        `).join('');
    }

    if (html === '') {
        resultsContainer.innerHTML = '<div class="search-item">No results found</div>';
    } else {
        resultsContainer.innerHTML = html;
    }
    resultsContainer.classList.remove('hidden');
};

// V2 Helpers
function generateID(prefix, counter) {
    return `${prefix}-${counter.toString().padStart(4, '0')}`;
}

function getOrCreateCustomer(name, mobile) {
    let customer = state.customers.find(c => c.mobile === mobile);
    if (!customer) {
        customer = {
            id: generateID('CUST', state.nextCustomerId++),
            name: name,
            mobile: mobile,
            purchaseHistory: []
        };
        state.customers.push(customer);
    }
    return customer;
}

function updateStock(items) {
    items.forEach(item => {
        const med = state.medicines.find(m => m.id === item.id);
        if (med) {
            med.stock -= item.qty;
        }
    });
}

function updateMedicineTable(data) {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;
    tbody.innerHTML = data.map(m => `
        <tr>
            <td><strong>${m.name}</strong></td>
            <td>${m.category}</td>
            <td>${m.price.toFixed(2)}</td>
            <td>${m.stock}</td>
            <td>${m.expiry}</td>
            <td>${m.rx ? '<span class="status-badge status-out">Required</span>' : '<span class="status-badge status-ok">No</span>'}</td>
            <td>
                <button class="btn-icon"><i class="fas fa-edit"></i></button>
                <button class="btn-icon text-danger"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function showBillingSearchResults(results) {
    let searchContainer = document.getElementById('search-results');
    if (!searchContainer) {
        searchContainer = document.createElement('div');
        searchContainer.id = 'search-results';
        searchContainer.className = 'search-results';
        document.getElementById('bill-search').parentNode.appendChild(searchContainer);
    }

    if (results.length === 0) {
        searchContainer.innerHTML = '<div class="search-item">No results</div>';
    } else {
        searchContainer.innerHTML = results.map(r => `
            <div class="search-item" onclick="addToBill(${r.id})">
                ${r.name} - ₹${r.price} (${r.stock} in stock)
            </div>
        `).join('');
    }
    searchContainer.classList.remove('hidden');
}

window.addToBill = (id) => {
    const medicine = state.medicines.find(m => m.id === id);
    const existing = state.billing.currentItems.find(i => i.id === id);

    if (existing) {
        existing.qty++;
    } else {
        state.billing.currentItems.push({ ...medicine, qty: 1 });
    }

    document.getElementById('search-results').classList.add('hidden');
    document.getElementById('bill-search').value = '';
    renderBillItems();
};

function renderBillItems() {
    const tbody = document.getElementById('bill-items');
    if (!tbody) return;

    if (state.billing.currentItems.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">Search and add medicines to start billing</td></tr>';
    } else {
        tbody.innerHTML = state.billing.currentItems.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>
                    <input type="number" value="${item.qty}" min="1" max="${item.stock}" 
                           onchange="updateQty(${item.id}, this.value)" style="width: 50px; padding: 5px;">
                </td>
                <td>₹${(item.price * item.qty).toFixed(2)}</td>
                <td><button onclick="removeFromBill(${item.id})" class="text-danger"><i class="fas fa-times"></i></button></td>
            </tr>
        `).join('');
    }
    calculateBillingTotals();
}

window.updateQty = (id, newQty) => {
    const item = state.billing.currentItems.find(i => i.id === id);
    if (item) {
        item.qty = parseInt(newQty);
        renderBillItems();
    }
};

window.removeFromBill = (id) => {
    state.billing.currentItems = state.billing.currentItems.filter(i => i.id !== id);
    renderBillItems();
};

function calculateBillingTotals() {
    state.billing.subtotal = state.billing.currentItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
    state.billing.tax = state.billing.subtotal * 0.12;
    state.billing.total = state.billing.subtotal + state.billing.tax;

    const totalSection = document.querySelector('.total-section');
    if (totalSection) {
        totalSection.innerHTML = `
            <div class="total-row">
                <span>Subtotal</span>
                <span>₹${state.billing.subtotal.toFixed(2)}</span>
            </div>
            <div class="total-row">
                <span>Tax (GST 12%)</span>
                <span>₹${state.billing.tax.toFixed(2)}</span>
            </div>
            <div class="total-row" style="margin-top: 10px;">
                <strong>Grand Total</strong>
                <strong class="total-amount">₹${state.billing.total.toFixed(2)}</strong>
            </div>
            <button class="btn btn-primary btn-block" style="margin-top: 20px;" onclick="processFinalInvoice()">
                <i class="fas fa-print"></i> Generate & Print Invoice
            </button>
        `;
    }
}


// Sub-render functions
function renderDashboard() {
    const lowStockCount = state.medicines.filter(m => m.stock < 10).length;

    viewContainer.innerHTML = `
        <div class="view-header">
            <div class="header-info">
                <h1>Health Overview</h1>
                <p>Welcome back, ${state.user.name}. You have ${lowStockCount} critical alerts today.</p>
            </div>
            
            <div class="dashboard-search">
                <div class="input-with-icon">
                    <i class="fas fa-search"></i>
                    <input type="text" placeholder="Search medicines, patients, or invoices..." onkeyup="handleGlobalSearch(this.value)">
                </div>
                <div id="global-search-results" class="search-results hidden"></div>
            </div>
        </div>
        
        <div class="dashboard-stats">
            <div class="stat-card blue">
                <div class="stat-icon">
                    <i class="fas fa-pills"></i>
                </div>
                <div class="stat-info">
                    <h3>Available Pills</h3>
                    <p>${state.medicines.length}</p>
                </div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">
                    <i class="fas fa-heart-pulse"></i>
                </div>
                <div class="stat-info">
                    <h3>Urgent Alerts</h3>
                    <p>${lowStockCount}</p>
                </div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon">
                    <i class="fas fa-user-check"></i>
                </div>
                <div class="stat-info">
                    <h3>Active Patients</h3>
                    <p>42</p>
                </div>
            </div>
            <div class="stat-card teal">
                <div class="stat-icon">
                    <i class="fas fa-wallet"></i>
                </div>
                <div class="stat-info">
                    <h3>Revenue Today</h3>
                    <p>₹12,450</p>
                </div>
            </div>
        </div>

        <div class="view-body">
            <div class="card-premium">
                <div class="card-header">
                    <h2>Inventory Watchlist</h2>
                    <button class="btn btn-icon"><i class="fas fa-ellipsis-h"></i></button>
                </div>
                <div class="table-container">
                    <table class="premium-table">
                        <thead>
                            <tr>
                                <th>Medicine Name</th>
                                <th>Classification</th>
                                <th>Availability</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${state.medicines.filter(m => m.stock < 15).map(m => `
                                <tr>
                                    <td><strong>${m.name}</strong></td>
                                    <td>${m.category}</td>
                                    <td>${m.stock} Units</td>
                                    <td><span class="status-badge ${m.stock < 10 ? 'status-out' : 'status-low'}">${m.stock < 10 ? 'Critical' : 'Attention Required'}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function renderMedicines() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <div class="header-info">
                <h1>Medications Catalog</h1>
                <p>Manage and track all pharmaceutical stock across the clinic.</p>
            </div>
            <button class="btn btn-primary" onclick="openAddMedicineModal()">
                <i class="fas fa-plus"></i> New Entry
            </button>
        </div>

        <div class="view-body">
            <div class="card-premium">
                <div class="card-header">
                    <div class="header-search">
                        <i class="fas fa-search"></i>
                        <input type="text" id="med-search" placeholder="Filter by name or classification..." onkeyup="handleSearch(this.value, 'medicines')">
                    </div>
                </div>
                <div class="table-container">
                    <table class="premium-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Unit Price</th>
                                <th>Available</th>
                                <th>Expiry</th>
                                <th>Protection</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${state.medicines.map(m => `
                                <tr>
                                    <td><strong>${m.name}</strong></td>
                                    <td>${m.category}</td>
                                    <td>₹${m.price.toFixed(2)}</td>
                                    <td>${m.stock} Units</td>
                                    <td>${m.expiry}</td>
                                    <td>${m.rx ? '<span class="status-badge status-out">RX Required</span>' : '<span class="status-badge status-valid">OTC</span>'}</td>
                                    <td>
                                        <button class="btn-icon"><i class="fas fa-pencil-alt"></i></button>
                                        <button class="btn-icon text-danger"><i class="fas fa-trash-alt"></i></button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}


function renderInventory() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <div class="header-info">
                <h1>Stock Intelligence</h1>
                <p>Monitor shelf positions and automated reorder alerts.</p>
            </div>
            <button class="btn btn-primary">
                <i class="fas fa-download"></i> Export Audit
            </button>
        </div>

        <div class="dashboard-stats">
            <div class="stat-card pink">
                <div class="stat-icon"><i class="fas fa-boxes-stacked"></i></div>
                <div class="stat-info">
                    <h3>Stockout Risk</h3>
                    <p>2 Items</p>
                </div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon"><i class="fas fa-clock-rotate-left"></i></div>
                <div class="stat-info">
                    <h3>Near Expiry</h3>
                    <p>8 Batches</p>
                </div>
            </div>
            <div class="stat-card teal">
                <div class="stat-icon"><i class="fas fa-vault"></i></div>
                <div class="stat-info">
                    <h3>Asset Value</h3>
                    <p>₹2.45L</p>
                </div>
            </div>
        </div>

        <div class="view-body">
            <div class="card-premium">
                <div class="card-header">
                    <div class="header-search">
                        <i class="fas fa-search"></i>
                        <input type="text" id="inventory-search" placeholder="Search by batch or product name..." onkeyup="handleInventorySearch(this.value)">
                    </div>
                </div>
                <div class="table-container">
                    <table class="premium-table">
                        <thead>
                            <tr>
                                <th>Batch / Serial</th>
                                <th>Medication</th>
                                <th>Zone / Rack</th>
                                <th>Qty</th>
                                <th>Exp. Date</th>
                                <th>Integrity</th>
                            </tr>
                        </thead>
                        <tbody id="inventory-table-body">
                            ${renderInventoryRows(state.medicines)}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function renderInventoryRows(data) {
    return data.map(m => `
        <tr>
            <td>#BT-${Math.floor(Math.random() * 9000) + 1000}</td>
            <td><strong>${m.name}</strong></td>
            <td>A-${Math.floor(Math.random() * 10) + 1}</td>
            <td>${m.stock}</td>
            <td>${m.expiry}</td>
            <td>
                <span class="status-badge ${m.stock < 10 ? 'status-out' : m.stock < 30 ? 'status-low' : 'status-ok'}">
                    ${m.stock < 10 ? 'Low Stock' : m.stock < 30 ? 'Moderate' : 'Healthy'}
                </span>
            </td>
        </tr>
    `).join('');
}

window.handleInventorySearch = (query) => {
    const q = query.toLowerCase();
    const filtered = state.medicines.filter(m => m.name.toLowerCase().includes(q));
    const tbody = document.getElementById('inventory-table-body');
    if (tbody) {
        tbody.innerHTML = renderInventoryRows(filtered);
    }
};

function renderBilling() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <div class="header-info">
                <h1>Smart Billing</h1>
                <p>Digital prescription analysis and patient invoicing.</p>
            </div>
        </div>

        <div class="view-body">
            <div class="billing-grid" style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 32px;">
                <div class="card-premium">
                    <div class="card-header">
                        <h2>Invoice Preparation</h2>
                        <div id="rx-status-tag"></div>
                    </div>

                    <div class="header-search" style="margin-bottom: 24px;">
                        <i class="fas fa-search"></i>
                        <input type="text" id="bill-search" placeholder="Quick find medication..." onkeyup="handleSearch(this.value, 'billing')">
                    </div>

                    <div class="table-container">
                        <table class="premium-table">
                            <thead>
                                <tr>
                                    <th>Service / Product</th>
                                    <th>Price</th>
                                    <th>Qty</th>
                                    <th>Subtotal</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody id="bill-items">
                                ${renderBillItemsHTML()}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="card-premium" style="background: var(--primary-color); color: white;">
                    <div class="card-header">
                        <h2 style="color: white;">Transaction View</h2>
                    </div>

                    <div class="form-group" style="margin-bottom: 24px;">
                        <label style="color: rgba(255,255,255,0.6); font-size: 13px;">Prescription Verification</label>
                        <div class="prescription-modes" style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px;">
                            <div class="mode-card" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); padding: 16px; border-radius: 12px; text-align: center; cursor: pointer;" onclick="selectPrescription('offline')">
                                <i class="fas fa-camera" style="margin-bottom: 8px;"></i>
                                <span style="display: block; font-size: 11px; font-weight: 600;">OFFLINE</span>
                            </div>
                            <div class="mode-card" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); padding: 16px; border-radius: 12px; text-align: center; cursor: pointer;" onclick="selectPrescription('digital')">
                                <i class="fas fa-qrcode" style="margin-bottom: 8px;"></i>
                                <span style="display: block; font-size: 11px; font-weight: 600;">DIGITAL</span>
                            </div>
                        </div>
                    </div>

                    <div class="form-group" style="margin-bottom: 24px;">
                        <label style="color: rgba(255,255,255,0.6); font-size: 13px;">Patient Identity</label>
                        <input type="text" placeholder="Mobile number..." class="form-input" style="width: 100%; margin-top: 10px; background: white; border: 1px solid rgba(0,0,0,0.1); color: black; padding: 14px; border-radius: 12px;" onkeyup="state.billing.customerMobile = this.value">
                        <input type="text" placeholder="Patient name..." class="form-input" style="width: 100%; margin-top: 12px; background: white; border: 1px solid rgba(0,0,0,0.1); color: black; padding: 14px; border-radius: 12px;" onkeyup="state.billing.customerName = this.value">
                    </div>

                    <div class="total-section" style="margin-top: 32px; padding-top: 32px; border-top: 1px solid rgba(255,255,255,0.1);">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 14px; color: rgba(255,255,255,0.6);">
                            <span>Total Due</span>
                            <span>₹${state.billing.total.toFixed(2)}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px;">
                            <span style="font-size: 14px; color: rgba(255,255,255,0.6);">Amount to Pay</span>
                            <span style="font-size: 32px; font-weight: 800;">₹${state.billing.total.toFixed(2)}</span>
                        </div>
                        <button class="btn btn-primary" style="width: 100%; background: white; color: var(--primary-color); justify-content: center; padding: 18px;" onclick="processFinalInvoice()">
                            <i class="fas fa-print"></i> COMPLETE & PRINT
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

window.selectPrescription = (mode) => {
    const uploadArea = document.getElementById('rx-upload-area');
    if (mode === 'offline') {
        uploadArea.innerHTML = `
            <div style="text-align: center;">
                <p style="font-size: 12px; margin-bottom: 5px;">Upload Offline RX</p>
                <button class="btn btn-secondary btn-sm" style="font-size: 11px;">Select Image</button>
            </div>
    `;
        state.billing.linkedRx = { type: 'Offline', status: 'Verified', id: generateID('RX', state.nextRxId++) };
        updateRxStatusTag('Verified');
    } else {
        uploadArea.innerHTML = `
            <div style="text-align: center; width: 100%;">
                <button class="btn btn-secondary btn-sm" style="font-size: 11px;" onclick="analyzeDigitalRX()">Analyze Digital RX</button>
                <div id="analysis-progress" class="hidden" style="margin-top: 10px;">
                    <div style="height: 4px; background: #e2e8f0; border-radius: 2px;">
                        <div style="width: 100%; height: 100%; background: var(--primary-color); border-radius: 2px; animation: progress 1.5s ease-in-out;"></div>
                    </div>
                    <p style="font-size: 10px; margin-top: 4px;">Detecting medicines...</p>
                </div>
            </div>
    `;
    }
};

function updateRxStatusTag(status) {
    const tag = document.getElementById('rx-status-tag');
    if (tag) {
        tag.innerHTML = `<span class="status-badge status-ok" style="font-size: 10px;">RX ${status}</span>`;
    }
}

window.analyzeDigitalRX = () => {
    const progress = document.getElementById('analysis-progress');
    progress.classList.remove('hidden');

    setTimeout(() => {
        const medsToDetect = [1, 2]; // Paracetamol and Amoxicillin
        medsToDetect.forEach(id => {
            const med = state.medicines.find(m => m.id === id);
            if (med) {
                const existing = state.billing.currentItems.find(i => i.id === id);
                if (!existing) {
                    state.billing.currentItems.push({ ...med, qty: 1 });
                }
            }
        });

        state.billing.linkedRx = { type: 'Digital', status: 'Verified', id: generateID('RX', state.nextRxId++) };
        updateRxStatusTag('Verified');
        renderBillItems();
        progress.innerHTML = '<p style="font-size: 10px; color: var(--secondary-color);"><i class="fas fa-check"></i> 2 Medicines Detected & Added</p>';
    }, 1500);
};

window.processFinalInvoice = () => {
    if (state.billing.currentItems.length === 0) {
        alert('Please add medicines to bill!');
        return;
    }
    if (!state.billing.customerMobile || !state.billing.customerName) {
        alert('Please enter customer details!');
        return;
    }

    // Check if RX is required but not linked
    const needsRx = state.billing.currentItems.some(item => item.rx);
    if (needsRx && !state.billing.linkedRx) {
        alert('Prescription Required! Please verify prescription before billing.');
        return;
    }

    // Logic for Invoice Generation
    const invoiceId = generateID('INV', state.nextInvoiceId++);
    const customer = getOrCreateCustomer(state.billing.customerName, state.billing.customerMobile);

    // Update Customer History
    customer.purchaseHistory.push({
        invoiceId: invoiceId,
        date: new Date().toISOString().split('T')[0],
        total: state.billing.total,
        rxId: state.billing.linkedRx ? state.billing.linkedRx.id : 'N/A',
        items: state.billing.currentItems.map(i => i.name).join(', ')
    });

    // Reduce Inventory
    updateStock(state.billing.currentItems);

    alert(`Invoice ${invoiceId} Generated Successfully!\nTotal Amount: ₹${state.billing.total.toFixed(2)} \nStock has been deducted.`);

    // Reset Billing
    state.billing.currentItems = [];
    state.billing.customerName = '';
    state.billing.customerMobile = '';
    state.billing.linkedRx = null;
    state.billing.subtotal = 0;
    state.billing.tax = 0;
    state.billing.total = 0;

    renderView(); // Full refresh to update dashboard stats/inventory if visible
};

function renderBillItemsHTML() {
    if (state.billing.currentItems.length === 0) {
        return '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">Search and add medicines to start billing</td></tr>';
    } else {
        return state.billing.currentItems.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>
                    <input type="number" value="${item.qty}" min="1" max="${item.stock}" 
                           onchange="updateQty(${item.id}, this.value)" style="width: 50px; padding: 5px;">
                </td>
                <td>₹${(item.price * item.qty).toFixed(2)}</td>
                <td><button onclick="removeFromBill(${item.id})" class="text-danger" style="background:none; border:none; cursor:pointer;"><i class="fas fa-times"></i></button></td>
            </tr>
        `).join('');
    }
}

function renderCustomers() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <div class="header-info">
                <h1>Patient Directory</h1>
                <p>Maintain accurate medical records and purchase histories.</p>
            </div>
            <button class="btn btn-primary">
                <i class="fas fa-user-plus"></i> Register Patient
            </button>
        </div>

        <div class="view-body">
            <div class="card-premium">
                <div class="card-header">
                    <div class="header-search">
                        <i class="fas fa-search"></i>
                        <input type="text" id="customer-search" placeholder="Search by name, ID, or mobile..." onkeyup="handleCustomerSearch(this.value)">
                    </div>
                </div>
                <div class="table-container">
                    <table class="premium-table">
                        <thead>
                            <tr>
                                <th>Identity ID</th>
                                <th>Name</th>
                                <th>Contact Mobile</th>
                                <th>Activity</th>
                                <th>Profile</th>
                            </tr>
                        </thead>
                        <tbody id="customer-table-body">
                            ${renderCustomerRows(state.customers)}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function renderCustomerRows(data) {
    if (data.length === 0) {
        return '<tr><td colspan="5" style="text-align: center; padding: 40px; color: var(--text-muted);">No customer records found.</td></tr>';
    }
    return data.map(c => `
        <tr>
            <td><strong>${c.id}</strong></td>
            <td>${c.name}</td>
            <td>${c.mobile}</td>
            <td>${c.purchaseHistory.length} orders</td>
            <td>
                <button class="btn-icon" onclick="viewCustomerDetails('${c.id}')"><i class="fas fa-eye"></i></button>
            </td>
        </tr>
    `).join('');
}

window.handleCustomerSearch = (query) => {
    const q = query.toLowerCase();
    const filtered = state.customers.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.id.toLowerCase().includes(q)
    );
    const tbody = document.getElementById('customer-table-body');
    if (tbody) {
        tbody.innerHTML = renderCustomerRows(filtered);
    }
};

window.viewCustomerDetails = (id) => {
    const customer = state.customers.find(c => c.id === id);
    if (!customer) return;

    const lastOrder = customer.purchaseHistory.length > 0 ? customer.purchaseHistory[customer.purchaseHistory.length - 1].items : 'None';
    alert(`Customer: ${customer.name} \nID: ${customer.id} \nMobile: ${customer.mobile} \nTotal Orders: ${customer.purchaseHistory.length} \nLast Items: ${lastOrder} `);
};

function renderReports() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <h1>Sales Reports & Analytics</h1>
        </div>

        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-info">
                    <h3>Weekly Sales</h3>
                    <p>₹84,200</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-info">
                    <h3>Monthly Sales</h3>
                    <p>₹3,12,500</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-info">
                    <h3>Average Order</h3>
                    <p>₹1,240</p>
                </div>
            </div>
        </div>

        <div class="billing-grid">
            <div class="billing-card" style="height: 300px; display: flex; align-items: center; justify-content: center; background: #fafafa;">
                <div style="text-align: center; color: var(--text-muted);">
                    <i class="fas fa-chart-line fa-3x" style="margin-bottom: 10px;"></i>
                    <p>Sales Velocity Chart Placeholder</p>
                </div>
            </div>
            <div class="billing-card">
                <h3>Top Selling Medicines</h3>
                <div style="margin-top: 15px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span>Paracetamol 650mg</span>
                        <strong>450 units</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span>Amoxicillin</span>
                        <strong>120 units</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <span>Cetirizine</span>
                        <strong>95 units</strong>
                    </div>
                </div>
            </div>
        </div>
`;
}

function renderSettings() {
    viewContainer.innerHTML = `
        <div class="view-header">
            <h1>Store Settings</h1>
        </div>

        <div class="billing-card" style="max-width: 600px;">
            <div class="form-group">
                <label>Pharmacy Name</label>
                <input type="text" class="form-input" style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border-color);" value="PharmaDash Medicals">
            </div>
            <div class="form-group">
                <label>Drug License Number</label>
                <input type="text" class="form-input" style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border-color);" value="DL-2023/100456">
            </div>
            <div class="form-group">
                <label>Store Address</label>
                <textarea class="form-input" style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border-color);">123 Healthcare Lane, Medical City, 560001</textarea>
            </div>
            <div class="form-group">
                <label>Admin Password</label>
                <input type="password" class="form-input" style="width: 100%; padding: 10px; border-radius: 10px; border: 1px solid var(--border-color);" value="password123">
            </div>
        <button class="btn btn-primary">Save Settings</button>
        </div>
    `;
}

// Initial Call
init();
// Load dashboard by default if layout is shown
if (!appLayout.classList.contains('hidden')) {
    renderView(); // Render initial dashboard or current view
}
