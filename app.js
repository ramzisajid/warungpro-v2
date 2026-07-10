// --- 1. KONFIGURASI FIREBASE ---
const firebaseConfig = {
  apiKey: "AIzaSyAT4HWtVgGhF1hknvC2aBLxed9hCPfWFr4",
  authDomain: "warungpro-68272.firebaseapp.com",
  databaseURL: "https://warungpro-68272-default-rtdb.firebaseio.com",
  projectId: "warungpro-68272",
  storageBucket: "warungpro-68272.firebasestorage.app",
  messagingSenderId: "702953522084",
  appId: "1:702953522084:web:31b2ba16f273aa356a3731",
  measurementId: "G-CQPW4MYTLM"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let products = [];
let transactionHistory = [];
let debtList = [];

// DOM Elemen Kasir
const productForm = document.getElementById('productForm');
const productIdInput = document.getElementById('productId');
const productNameInput = document.getElementById('productName');
const productBuyPriceInput = document.getElementById('productBuyPrice');
const productPriceInput = document.getElementById('productPrice');
const productStockInput = document.getElementById('productStock');
const submitBtn = document.getElementById('submitBtn');
const cancelBtn = document.getElementById('cancelBtn');
const productTableBody = document.getElementById('productTableBody');
const emptyState = document.getElementById('emptyState');
const totalItems = document.getElementById('totalItems');
const totalAsset = document.getElementById('totalAsset');
const totalEstimatedProfit = document.getElementById('totalEstimatedProfit');
const searchBar = document.getElementById('searchBar');

const transactionForm = document.getElementById('transactionForm');
const selectProduct = document.getElementById('selectProduct');
const saleQuantity = document.getElementById('saleQuantity');
const historyTableBody = document.getElementById('historyTableBody');
const emptyHistoryState = document.getElementById('emptyHistoryState');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const debtForm = document.getElementById('debtForm');
const debtorName = document.getElementById('debtorName');
const debtProduct = document.getElementById('debtProduct');
const debtQuantity = document.getElementById('debtQuantity');
const debtTableBody = document.getElementById('debtTableBody');
const emptyDebtState = document.getElementById('emptyDebtState');
const totalDebt = document.getElementById('totalDebt');

// DOM Elemen Grosir Tambahan
const toggleGrosirBtn = document.getElementById('toggleGrosirBtn');
const grosirPanel = document.getElementById('grosirPanel');
const grosirBox = document.getElementById('grosirBox');
const grosirIsi = document.getElementById('grosirIsi');
const grosirTotalModal = document.getElementById('grosirTotalModal');

// --- EVENT TOGGLE PANEL GROSIR ---
toggleGrosirBtn.addEventListener('click', () => {
    grosirPanel.classList.toggle('hidden');
    if(!grosirPanel.classList.contains('hidden')) {
        // Jika mode grosir aktif, kunci input modal per pcs & stok biar diisi otomatis oleh rumus
        productBuyPriceInput.readOnly = true;
        productStockInput.readOnly = true;
        productBuyPriceInput.style.backgroundColor = "#e2e8f0";
        productStockInput.style.backgroundColor = "#e2e8f0";
        hitungOtomatisGrosir();
    } else {
        // Jika dinonaktifkan, kembalikan ke input manual biasa
        productBuyPriceInput.readOnly = false;
        productStockInput.readOnly = false;
        productBuyPriceInput.style.backgroundColor = "";
        productStockInput.style.backgroundColor = "";
    }
});

// --- ENGINE HITUNG KELUARAN GROSIR KE PCS ---
function hitungOtomatisGrosir() {
    if(grosirPanel.classList.contains('hidden')) return;

    const box = parseFloat(grosirBox.value) || 0;
    const isi = parseFloat(grosirIsi.value) || 0;
    const totalBayarGrosir = parseFloat(grosirTotalModal.value) || 0;

    const totalPcs = box * isi;
    const hargaModalPerPcs = totalPcs > 0 ? Math.round(totalBayarGrosir / totalPcs) : 0;

    // Masukkan hasil hitungan ke kolom input stok & harga beli kasir utama secara realtime!
    productStockInput.value = totalPcs;
    productBuyPriceInput.value = hargaModalPerPcs;
}

// Pasang event listener di input grosir agar terus menghitung saat diketik
[grosirBox, grosirIsi, grosirTotalModal].forEach(inputElement => {
    inputElement.addEventListener('input', hitungOtomatisGrosir);
});

// --- FIREBASE REALTIME SYNC ---
function initApplication() {
    db.ref('products').on('value', (snapshot) => {
        products = [];
        snapshot.forEach((childSnapshot) => {
            products.push({ id: childSnapshot.key, ...childSnapshot.val() });
        });
        renderTable(products);
        calculateFinancials();
        populateDropdowns();
    });

    db.ref('history').on('value', (snapshot) => {
        transactionHistory = [];
        snapshot.forEach((childSnapshot) => {
            transactionHistory.push({ id: childSnapshot.key, ...childSnapshot.val() });
        });
        renderHistory();
    });

    db.ref('debts').on('value', (snapshot) => {
        debtList = [];
        snapshot.forEach((childSnapshot) => {
            debtList.push({ id: childSnapshot.key, ...childSnapshot.val() });
        });
        renderDebts();
        calculateFinancials();
    });
}

function calculateFinancials() {
    const totalAssetValue = products.reduce((sum, item) => sum + ((item.buyPrice || 0) * item.stock), 0);
    totalAsset.innerText = `Rp ${totalAssetValue.toLocaleString('id-ID')}`;

    const activeDebt = debtList.reduce((sum, item) => sum + item.total, 0);
    totalDebt.innerText = `Rp ${activeDebt.toLocaleString('id-ID')}`;

    const totalProfitValue = products.reduce((sum, item) => {
        const profitPerPcs = item.price - (item.buyPrice || 0);
        return sum + (profitPerPcs * item.stock);
    }, 0);
    totalEstimatedProfit.innerText = `Rp ${totalProfitValue.toLocaleString('id-ID')}`;
}

// --- AKSI FORM INPUT KE FIREBASE ---
productForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // TAMBAHKAN BARIS INI UNTUK TES:
    alert("Tombol Simpan Berhasil Diklik! Sedang mencoba mengirim ke Firebase...");

    const id = productIdInput.value;
    const name = productNameInput.value.trim();
    // ... sisa kode di bawahnya biarkan tetap sama ...
    const buyPrice = parseFloat(productBuyPriceInput.value);
    const price = parseFloat(productPriceInput.value);
    const stock = parseInt(productStockInput.value);
    const now = new Date().toLocaleString('id-ID');

    if (id) {
        const oldProduct = products.find(p => p.id === id);
        if (oldProduct && stock > oldProduct.stock) {
            const addedQty = stock - oldProduct.stock;
            db.ref('history').push({ time: now, name, type: 'BELI (RESTOCK)', qty: addedQty, total: buyPrice * addedQty });
        }
        db.ref('products/' + id).set({ name, buyPrice, price, stock });
    } else {
        const newProductRef = db.ref('products').push();
        newProductRef.set({ name, buyPrice, price, stock });
        db.ref('history').push({ time: now, name, type: 'BELI (BARU)', qty: stock, total: buyPrice * stock });
    }
    resetFormState();
});

transactionForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const selectedId = selectProduct.value;
    const qtyToBuy = parseInt(saleQuantity.value);
    const targetProduct = products.find(p => p.id === selectedId);
    
    if (targetProduct) {
        if (targetProduct.stock >= qtyToBuy) {
            const newStock = targetProduct.stock - qtyToBuy;
            const totalBayar = targetProduct.price * qtyToBuy;
            const now = new Date().toLocaleString('id-ID');
            
            db.ref('products/' + selectedId + '/stock').set(newStock);
            db.ref('history').push({ time: now, name: targetProduct.name, type: 'JUAL', qty: qtyToBuy, total: totalBayar });
            
            transactionForm.reset();
            alert(`🎉 Transaksi Tunai Sukses! Total: Rp ${totalBayar.toLocaleString('id-ID')}`);
        } else {
            alert(`❌ Gagal! Stok tidak cukup.`);
        }
    }
});

debtForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const customer = debtorName.value.trim();
    const selectedId = debtProduct.value;
    const qty = parseInt(debtQuantity.value);
    const prod = products.find(p => p.id === selectedId);

    if (prod) {
        if (prod.stock >= qty) {
            const newStock = prod.stock - qty;
            const total = prod.price * qty;
            const now = new Date().toLocaleString('id-ID');

            db.ref('products/' + selectedId + '/stock').set(newStock);
            db.ref('debts').push({ customer, productName: prod.name, qty, total, status: 'Belum Lunas' });
            db.ref('history').push({ time: now, name: `${prod.name} (Diutang ${customer})`, type: 'HUTANG', qty, total });

            debtForm.reset();
            alert(`Catatan hutang atas nama ${customer} berhasil disimpan.`);
        } else {
            alert(`Stok ${prod.name} tidak cukup.`);
        }
    }
});

window.payDebt = function(debtId) {
    const debt = debtList.find(d => d.id === debtId);
    if (debt) {
        if(confirm(`Konfirmasi pelunasan hutang dari ${debt.customer}?`)) {
            const now = new Date().toLocaleString('id-ID');
            db.ref('history').push({ time: now, name: `Pelunasan Hutang - ${debt.customer}`, type: 'JUAL', qty: debt.qty, total: debt.total });
            db.ref('debts/' + debtId).remove();
        }
    }
}

window.deleteProduct = function(id) {
    if (confirm('Hapus produk ini dari database?')) {
        db.ref('products/' + id).remove();
        resetFormState();
    }
}

clearHistoryBtn.addEventListener('click', () => {
    if(confirm('Hapus semua catatan riwayat transaksi?')) {
        db.ref('history').remove();
    }
});

// --- VIEW GRAPHIC RENDERING ---
function populateDropdowns() {
    const currentSelect = selectProduct.value;
    const currentDebtSelect = debtProduct.value;
    const defaultOption = '<option value="">-- Pilih Produk --</option>';
    selectProduct.innerHTML = defaultOption;
    debtProduct.innerHTML = defaultOption;

    products.forEach(product => {
        const labelStok = product.stock === 0 ? '(HABIS)' : `(Sisa: ${product.stock})`;
        const disabledAttr = product.stock === 0 ? 'disabled' : '';
        const optionHTML = `<option value="${product.id}" ${disabledAttr}>${product.name} - Rp ${Number(product.price).toLocaleString('id-ID')} ${labelStok}</option>`;
        selectProduct.insertAdjacentHTML('beforeend', optionHTML);
        debtProduct.insertAdjacentHTML('beforeend', optionHTML);
    });
    selectProduct.value = currentSelect;
    debtProduct.value = currentDebtSelect;
}

function renderTable(dataToRender) {
    productTableBody.innerHTML = '';
    
    // PERBAIKAN 1: Cek apakah data benar-benar ada atau kosong
    if (!dataToRender || dataToRender.length === 0) {
        emptyState.classList.remove('hidden');
        totalItems.innerText = `0 Produk`;
        return;
    }
    emptyState.classList.add('hidden');

    dataToRender.forEach((product) => {
        // PERBAIKAN 2: Antisipasi jika ada data yang undefined/null di Firebase
        const name = product.name || 'Tanpa Nama';
        const buyPrice = parseFloat(product.buyPrice) || 0;
        const price = parseFloat(product.price) || 0;
        const stock = parseInt(product.stock) || 0;
        
        // Hitung untung bersih per pcs
        const profitPerPcs = price - buyPrice;

        const tr = document.createElement('tr');
        
        // Tentukan status stok
        let statusText = 'Aman', statusClass = 'status-safe';
        if (stock === 0) { 
            statusText = 'Habis'; 
            statusClass = 'status-empty'; 
        } else if (stock <= 5) { 
            statusText = 'Limit'; 
            statusClass = 'status-warning'; 
        }

        tr.innerHTML = `
            <td style="font-weight: 600; color: #0f172a;">${name}</td>
            <td class="text-right" style="color: #64748b;">Rp ${buyPrice.toLocaleString('id-ID')}</td>
            <td class="text-right" style="font-weight: 600;">Rp ${price.toLocaleString('id-ID')}</td>
            <td class="text-right" style="color: var(--success); font-weight: 700;">+Rp ${profitPerPcs.toLocaleString('id-ID')}</td>
            <td class="text-center">${stock} pcs</td>
            <td class="text-center"><span class="status-pill ${statusClass}">${statusText}</span></td>
            <td class="text-center">
                <button onclick="triggerEditMode('${product.id}')" class="action-link action-edit">Ubah</button>
                <button onclick="deleteProduct('${product.id}')" class="action-link action-delete">Hapus</button>
            </td>
        `;
        productTableBody.appendChild(tr);
    });
    totalItems.innerText = `${dataToRender.length} Produk`;
}
function renderDebts() {
    debtTableBody.innerHTML = '';
    if (debtList.length === 0) {
        emptyDebtState.classList.remove('hidden');
        return;
    }
    emptyDebtState.classList.add('hidden');

    debtList.forEach((debt) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-weight: 700; color: #c2410c;">👤 ${debt.customer}</td>
            <td>${debt.productName} (${debt.qty} pcs)</td>
            <td class="text-right" style="font-weight: 700; color: #dc2626;">Rp ${debt.total.toLocaleString('id-ID')}</td>
            <td class="text-center"><span class="status-pill status-empty">Belum Lunas</span></td>
            <td class="text-center">
                <button onclick="payDebt('${debt.id}')" class="btn" style="background: #16a34a; color:white; padding: 0.2rem 0.6rem; font-size:0.75rem;">Setor / Lunas</button>
            </td>
        `;
        debtTableBody.appendChild(tr);
    });
}

function renderHistory() {
    historyTableBody.innerHTML = '';
    if (transactionHistory.length === 0) {
        emptyHistoryState.classList.remove('hidden');
        return;
    }
    emptyHistoryState.classList.add('hidden');

    [...transactionHistory].reverse().forEach((log) => {
        const tr = document.createElement('tr');
        let typeStyle = 'color: var(--success); font-weight: bold;';
        if(log.type.includes('BELI')) typeStyle = 'color: var(--accent); font-weight: bold;';
        if(log.type === 'HUTANG') typeStyle = 'color: #ea580c; font-weight: bold;';

        tr.innerHTML = `
            <td style="color: var(--text-muted); font-size: 0.8rem;">${log.time}</td>
            <td style="font-weight: 500;">${log.name}</td>
            <td class="text-center"><span style="${typeStyle}">${log.type}</span></td>
            <td class="text-center">${log.qty} pcs</td>
            <td class="text-right" style="font-weight: 600;">Rp ${log.total.toLocaleString('id-ID')}</td>
        `;
        historyTableBody.appendChild(tr);
    });
}

window.triggerEditMode = function(id) {
    const target = products.find(p => p.id === id);
    if (target) {
        productIdInput.value = target.id;
        productNameInput.value = target.name;
        productBuyPriceInput.value = target.buyPrice || 0;
        productPriceInput.value = target.price;
        productStockInput.value = target.stock;
        submitBtn.innerText = 'Perbarui / Restock';
        cancelBtn.classList.remove('hidden');
        productNameInput.focus();
    }
}

searchBar.addEventListener('input', (e) => {
    const keyword = e.target.value.toLowerCase();
    const filtered = products.filter(p => p.name.toLowerCase().includes(keyword));
    renderTable(filtered);
});

cancelBtn.addEventListener('click', resetFormState);
function resetFormState() {
    productIdInput.value = '';
    productForm.reset();
    grosirFormReset();
    submitBtn.innerText = 'Simpan Ke Database';
    cancelBtn.classList.add('hidden');
}

function grosirFormReset() {
    grosirBox.value = "10";
    grosirIsi.value = "12";
    grosirTotalModal.value = "350000";
    if(!grosirPanel.classList.contains('hidden')) {
        hitungOtomatisGrosir();
    }
}

initApplication();