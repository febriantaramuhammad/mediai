/**
 * Telemedicine & Pharmacy Module
 */

const TelemedicineModule = {
    currentCart: [],
    currentOrder: null,
    categories: [
        { id: 'all', name: 'Semua Produk', icon: 'fas fa-boxes' },
        { id: 'obat_bebas', name: 'Obat Bebas', icon: 'fas fa-pills' },
        { id: 'obat_resep', name: 'Obat Resep', icon: 'fas fa-prescription' },
        { id: 'alat_kesehatan', name: 'Alat Kesehatan', icon: 'fas fa-stethoscope' },
        { id: 'vitamin', name: 'Vitamin & Suplemen', icon: 'fas fa-capsules' },
        { id: 'ibu_anak', name: 'Ibu & Anak', icon: 'fas fa-baby' },
        { id: 'kecantikan', name: 'Perawatan Diri', icon: 'fas fa-spa' }
    ],

    /**
     * Initialize telemedicine module
     */
    init: () => {
        // Load initial data
        TelemedicineModule.loadCategories();
        TelemedicineModule.loadFeaturedProducts();
        TelemedicineModule.loadCartFromStorage();
        
        // Set up event listeners
        TelemedicineModule.setupEventListeners();
        
        console.log('TelemedicineModule initialized');
    },

    /**
     * Setup event listeners
     */
    setupEventListeners: () => {
        // Search functionality
        const searchInput = document.getElementById('productSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce(() => {
                TelemedicineModule.searchProducts(searchInput.value);
            }, 300));
        }
        
        // Prescription upload
        const prescriptionUpload = document.getElementById('prescriptionUpload');
        if (prescriptionUpload) {
            prescriptionUpload.addEventListener('change', (e) => {
                TelemedicineModule.handlePrescriptionUpload(e.target.files[0]);
            });
        }
    },

    /**
     * Load product categories
     */
    loadCategories: () => {
        const container = document.getElementById('categoriesContainer');
        if (!container) return;
        
        container.innerHTML = this.categories.map(category => `
            <div class="category-card" onclick="TelemedicineModule.filterByCategory('${category.id}')">
                <div class="category-icon">
                    <i class="${category.icon}"></i>
                </div>
                <div class="category-name">${category.name}</div>
            </div>
        `).join('');
        
        // Add category styles
        if (!document.getElementById('category-styles')) {
            const style = document.createElement('style');
            style.id = 'category-styles';
            style.textContent = `
                .categories-container {
                    display: flex;
                    gap: 1rem;
                    overflow-x: auto;
                    padding: 1rem 0;
                    margin-bottom: 2rem;
                }
                
                .category-card {
                    flex: 0 0 auto;
                    width: 120px;
                    background: white;
                    border-radius: var(--border-radius);
                    padding: 1rem;
                    text-align: center;
                    cursor: pointer;
                    transition: var(--transition);
                    border: 1px solid var(--gray-light);
                }
                
                .category-card:hover {
                    transform: translateY(-5px);
                    box-shadow: var(--box-shadow);
                    border-color: var(--primary);
                }
                
                .category-card.active {
                    background-color: var(--primary);
                    color: white;
                    border-color: var(--primary);
                }
                
                .category-card.active .category-icon {
                    color: white;
                }
                
                .category-icon {
                    font-size: 2rem;
                    color: var(--primary);
                    margin-bottom: 0.5rem;
                }
                
                .category-name {
                    font-size: 0.875rem;
                    font-weight: 600;
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Load featured products
     */
    loadFeaturedProducts: () => {
        const container = document.getElementById('featuredProducts');
        if (!container) return;
        
        const products = StorageEngine.getShopItems().slice(0, 6);
        
        if (products.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-pills"></i>
                    <p>Belum ada produk tersedia</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = products.map(product => TelemedicineModule.createProductCard(product)).join('');
    },

    /**
     * Create product card HTML
     */
    createProductCard: (product) => {
        return `
            <div class="product-card" data-category="${product.category.toLowerCase().replace(/ /g, '_')}">
                <div class="product-image">
                    ${product.image ? 
                        `<img src="assets/images/products/${product.image}" alt="${product.name}">` :
                        `<i class="fas fa-pills"></i>`
                    }
                    ${product.prescriptionRequired ? 
                        '<div class="prescription-badge"><i class="fas fa-prescription"></i> Resep</div>' : ''}
                    ${product.stock < 10 ? 
                        `<div class="stock-badge">Hampir Habis</div>` : ''}
                </div>
                <div class="product-info">
                    <h4 class="product-title">${product.name}</h4>
                    <div class="product-category">${product.category}</div>
                    <div class="product-description">${product.description}</div>
                    
                    <div class="product-footer">
                        <div class="product-price">
                            <div class="current-price">${Utils.formatCurrency(product.price)}</div>
                            ${product.originalPrice ? 
                                `<div class="original-price">${Utils.formatCurrency(product.originalPrice)}</div>` : ''}
                        </div>
                        
                        <div class="product-actions">
                            ${product.stock > 0 ? `
                                <button class="btn-primary btn-sm" onclick="TelemedicineModule.addToCart('${product.id}')">
                                    <i class="fas fa-cart-plus"></i> Tambah
                                </button>
                            ` : `
                                <button class="btn-secondary btn-sm" disabled>
                                    <i class="fas fa-times"></i> Habis
                                </button>
                            `}
                        </div>
                    </div>
                    
                    <div class="product-meta">
                        <span class="stock-info">
                            <i class="fas fa-box"></i> Stok: ${product.stock}
                        </span>
                        <span class="rating">
                            <i class="fas fa-star"></i> ${(Math.random() * 2 + 3).toFixed(1)}
                        </span>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Filter products by category
     */
    filterByCategory: (categoryId) => {
        // Update active category
        document.querySelectorAll('.category-card').forEach(card => {
            card.classList.remove('active');
        });
        
        event?.currentTarget?.classList.add('active');
        
        // Filter products
        const products = StorageEngine.getShopItems();
        let filteredProducts = products;
        
        if (categoryId !== 'all') {
            const categoryName = TelemedicineModule.categories.find(c => c.id === categoryId)?.name;
            filteredProducts = products.filter(product => 
                product.category.toLowerCase().replace(/ /g, '_') === categoryId
            );
        }
        
        // Display filtered products
        const container = document.getElementById('productsGrid');
        if (container) {
            if (filteredProducts.length === 0) {
                container.innerHTML = `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        <i class="fas fa-search"></i>
                        <p>Tidak ada produk ditemukan</p>
                    </div>
                `;
            } else {
                container.innerHTML = filteredProducts.map(product => 
                    TelemedicineModule.createProductCard(product)
                ).join('');
            }
        }
    },

    /**
     * Search products
     */
    searchProducts: (query) => {
        const products = StorageEngine.getShopItems();
        
        if (!query.trim()) {
            TelemedicineModule.loadFeaturedProducts();
            return;
        }
        
        const filteredProducts = products.filter(product => 
            product.name.toLowerCase().includes(query.toLowerCase()) ||
            product.description.toLowerCase().includes(query.toLowerCase()) ||
            product.category.toLowerCase().includes(query.toLowerCase())
        );
        
        const container = document.getElementById('productsGrid') || document.getElementById('featuredProducts');
        if (container) {
            if (filteredProducts.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-search"></i>
                        <p>Tidak ada produk ditemukan untuk "${query}"</p>
                    </div>
                `;
            } else {
                container.innerHTML = filteredProducts.map(product => 
                    TelemedicineModule.createProductCard(product)
                ).join('');
            }
        }
    },

    /**
     * Load cart from localStorage
     */
    loadCartFromStorage: () => {
        const cartData = localStorage.getItem('telemedicine_cart');
        TelemedicineModule.currentCart = cartData ? JSON.parse(cartData) : [];
        TelemedicineModule.updateCartUI();
    },

    /**
     * Save cart to localStorage
     */
    saveCartToStorage: () => {
        localStorage.setItem('telemedicine_cart', JSON.stringify(TelemedicineModule.currentCart));
    },

    /**
     * Add product to cart
     */
    addToCart: (productId) => {
        const product = StorageEngine.findById('shop', productId);
        if (!product) {
            Utils.showNotification('Produk tidak ditemukan', 'error');
            return;
        }
        
        // Check if prescription is required
        if (product.prescriptionRequired && !TelemedicineModule.hasValidPrescription()) {
            TelemedicineModule.showPrescriptionRequiredModal(product);
            return;
        }
        
        // Check stock
        if (product.stock <= 0) {
            Utils.showNotification('Stok produk habis', 'error');
            return;
        }
        
        // Find existing item in cart
        const existingItem = TelemedicineModule.currentCart.find(item => item.productId === productId);
        
        if (existingItem) {
            // Check if adding more exceeds stock
            if (existingItem.quantity >= product.stock) {
                Utils.showNotification('Stok tidak mencukupi', 'error');
                return;
            }
            existingItem.quantity += 1;
        } else {
            TelemedicineModule.currentCart.push({
                productId: productId,
                quantity: 1,
                addedAt: new Date().toISOString()
            });
        }
        
        // Update UI and storage
        TelemedicineModule.updateCartUI();
        TelemedicineModule.saveCartToStorage();
        
        // Show success message
        Utils.showNotification(`${product.name} ditambahkan ke keranjang`, 'success');
        
        // Show cart sidebar if not already visible
        TelemedicineModule.showCartSidebar();
    },

    /**
     * Check if user has valid prescription
     */
    hasValidPrescription: () => {
        const prescriptions = JSON.parse(localStorage.getItem('user_prescriptions') || '[]');
        return prescriptions.length > 0;
    },

    /**
     * Show prescription required modal
     */
    showPrescriptionRequiredModal: (product) => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div style="max-width: 500px; text-align: center;">
                <div style="font-size: 4rem; color: var(--warning); margin-bottom: 1rem;">
                    <i class="fas fa-prescription"></i>
                </div>
                
                <h3 style="margin-bottom: 1rem;">Butuh Resep Dokter</h3>
                <p style="margin-bottom: 1.5rem; color: var(--gray);">
                    Produk <strong>${product.name}</strong> memerlukan resep dokter untuk pembelian.
                </p>
                
                <div style="background: #fff8e1; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem; text-align: left;">
                    <h4 style="color: var(--warning); margin-bottom: 0.5rem;">Cara Mendapatkan Resep:</h4>
                    <ol style="margin: 0; padding-left: 1.5rem;">
                        <li>Konsultasi dengan dokter melalui Telehealth</li>
                        <li>Dapatkan resep digital dari dokter</li>
                        <li>Upload resep di menu "Resep Saya"</li>
                        <li>Beli produk dengan resep yang valid</li>
                    </ol>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button class="btn-secondary modal-close">Nanti</button>
                    <button class="btn-primary" onclick="TelemedicineModule.goToTelehealth()">
                        <i class="fas fa-video"></i> Konsultasi Dokter
                    </button>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Go to telehealth for consultation
     */
    goToTelehealth: () => {
        document.getElementById('modalOverlay').classList.add('hidden');
        
        if (window.location.pathname.includes('admin.html')) {
            AdminDashboard.showModule('telehealth');
        } else {
            ClientDashboard.showModule('telehealth');
        }
    },

    /**
     * Update cart UI
     */
    updateCartUI: () => {
        // Update cart count
        const cartCount = document.getElementById('cartCount');
        if (cartCount) {
            const totalItems = TelemedicineModule.currentCart.reduce((sum, item) => sum + item.quantity, 0);
            cartCount.textContent = totalItems;
            cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
        }
        
        // Update cart sidebar if open
        const cartSidebar = document.getElementById('cartSidebar');
        if (cartSidebar && !cartSidebar.classList.contains('hidden')) {
            TelemedicineModule.renderCartSidebar();
        }
    },

    /**
     * Show cart sidebar
     */
    showCartSidebar: () => {
        const sidebar = document.getElementById('cartSidebar');
        if (!sidebar) {
            TelemedicineModule.createCartSidebar();
        } else {
            sidebar.classList.remove('hidden');
            TelemedicineModule.renderCartSidebar();
        }
    },

    /**
     * Create cart sidebar
     */
    createCartSidebar: () => {
        const sidebar = document.createElement('div');
        sidebar.id = 'cartSidebar';
        sidebar.className = 'cart-sidebar';
        
        document.body.appendChild(sidebar);
        TelemedicineModule.renderCartSidebar();
        
        // Add sidebar styles
        if (!document.getElementById('cart-sidebar-styles')) {
            const style = document.createElement('style');
            style.id = 'cart-sidebar-styles';
            style.textContent = `
                .cart-sidebar {
                    position: fixed;
                    top: 0;
                    right: 0;
                    width: 400px;
                    height: 100vh;
                    background: white;
                    box-shadow: -5px 0 15px rgba(0, 0, 0, 0.1);
                    z-index: 1000;
                    transform: translateX(100%);
                    transition: transform 0.3s ease;
                }
                
                .cart-sidebar.active {
                    transform: translateX(0);
                }
                
                .cart-sidebar.hidden {
                    display: none;
                }
                
                .cart-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.5);
                    z-index: 999;
                    display: none;
                }
                
                .cart-overlay.active {
                    display: block;
                }
                
                .cart-header {
                    padding: 1.5rem;
                    border-bottom: 1px solid var(--gray-light);
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .cart-body {
                    padding: 1.5rem;
                    height: calc(100vh - 200px);
                    overflow-y: auto;
                }
                
                .cart-footer {
                    padding: 1.5rem;
                    border-top: 1px solid var(--gray-light);
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    background: white;
                }
                
                .cart-item {
                    display: flex;
                    gap: 1rem;
                    padding: 1rem 0;
                    border-bottom: 1px solid var(--gray-light);
                }
                
                .cart-item:last-child {
                    border-bottom: none;
                }
                
                .cart-item-image {
                    width: 80px;
                    height: 80px;
                    background: #f8fafc;
                    border-radius: var(--border-radius);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .cart-item-image i {
                    font-size: 2rem;
                    color: var(--primary);
                }
                
                .cart-item-info {
                    flex: 1;
                }
                
                .cart-item-actions {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }
                
                .quantity-control {
                    display: flex;
                    align-items: center;
                    gap: 0.5rem;
                }
                
                .quantity-btn {
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    border: 1px solid var(--gray-light);
                    background: white;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                }
                
                .quantity-input {
                    width: 40px;
                    text-align: center;
                    border: 1px solid var(--gray-light);
                    border-radius: 4px;
                    padding: 4px;
                }
            `;
            document.head.appendChild(style);
        }
    },

    /**
     * Render cart sidebar content
     */
    renderCartSidebar: () => {
        const sidebar = document.getElementById('cartSidebar');
        if (!sidebar) return;
        
        const totalItems = TelemedicineModule.currentCart.reduce((sum, item) => sum + item.quantity, 0);
        const subtotal = TelemedicineModule.calculateSubtotal();
        const shipping = 15000; // Fixed shipping cost
        const total = subtotal + shipping;
        
        sidebar.innerHTML = `
            <div class="cart-header">
                <h3>Keranjang Belanja (${totalItems} item)</h3>
                <button class="btn-icon" onclick="TelemedicineModule.hideCartSidebar()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="cart-body">
                ${TelemedicineModule.currentCart.length === 0 ? `
                    <div class="empty-state" style="height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                        <i class="fas fa-shopping-cart" style="font-size: 3rem; color: var(--gray-light); margin-bottom: 1rem;"></i>
                        <p>Keranjang belanja kosong</p>
                        <button class="btn-primary mt-1" onclick="TelemedicineModule.hideCartSidebar()">
                            Lanjut Belanja
                        </button>
                    </div>
                ` : `
                    ${TelemedicineModule.currentCart.map(item => {
                        const product = StorageEngine.findById('shop', item.productId);
                        if (!product) return '';
                        
                        return `
                            <div class="cart-item">
                                <div class="cart-item-image">
                                    <i class="fas fa-pills"></i>
                                </div>
                                <div class="cart-item-info">
                                    <div style="display: flex; justify-content: space-between;">
                                        <strong>${product.name}</strong>
                                        <span>${Utils.formatCurrency(product.price * item.quantity)}</span>
                                    </div>
                                    <div style="color: var(--gray); font-size: 0.875rem; margin: 0.25rem 0;">
                                        ${Utils.formatCurrency(product.price)} x ${item.quantity}
                                    </div>
                                    ${product.prescriptionRequired ? 
                                        '<span class="prescription-badge"><i class="fas fa-prescription"></i> Butuh Resep</span>' : ''}
                                </div>
                                <div class="cart-item-actions">
                                    <div class="quantity-control">
                                        <button class="quantity-btn" onclick="TelemedicineModule.updateQuantity('${product.id}', ${item.quantity - 1})">
                                            <i class="fas fa-minus"></i>
                                        </button>
                                        <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="${product.stock}" 
                                               onchange="TelemedicineModule.updateQuantity('${product.id}', parseInt(this.value))">
                                        <button class="quantity-btn" onclick="TelemedicineModule.updateQuantity('${product.id}', ${item.quantity + 1})">
                                            <i class="fas fa-plus"></i>
                                        </button>
                                    </div>
                                    <button class="btn-icon btn-delete" onclick="TelemedicineModule.removeFromCart('${product.id}')">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                `}
            </div>
            
            ${TelemedicineModule.currentCart.length > 0 ? `
                <div class="cart-footer">
                    <div style="margin-bottom: 1rem;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span>Subtotal:</span>
                            <span>${Utils.formatCurrency(subtotal)}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                            <span>Ongkos Kirim:</span>
                            <span>${Utils.formatCurrency(shipping)}</span>
                        </div>
                        <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 1.1rem; border-top: 1px solid var(--gray-light); padding-top: 0.5rem;">
                            <span>Total:</span>
                            <span>${Utils.formatCurrency(total)}</span>
                        </div>
                    </div>
                    
                    <button class="btn-primary" style="width: 100%;" onclick="TelemedicineModule.checkout()">
                        <i class="fas fa-shopping-cart"></i> Checkout
                    </button>
                    
                    <button class="btn-outline mt-1" style="width: 100%;" onclick="TelemedicineModule.hideCartSidebar()">
                        Lanjut Belanja
                    </button>
                </div>
            ` : ''}
        `;
        
        // Show overlay
        let overlay = document.getElementById('cartOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'cartOverlay';
            overlay.className = 'cart-overlay';
            overlay.onclick = TelemedicineModule.hideCartSidebar;
            document.body.appendChild(overlay);
        }
        overlay.classList.add('active');
        
        // Show sidebar
        sidebar.classList.add('active');
    },

    /**
     * Hide cart sidebar
     */
    hideCartSidebar: () => {
        const sidebar = document.getElementById('cartSidebar');
        const overlay = document.getElementById('cartOverlay');
        
        if (sidebar) sidebar.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
        
        // Remove sidebar after animation
        setTimeout(() => {
            if (sidebar) sidebar.classList.add('hidden');
            if (overlay) overlay.classList.remove('active');
        }, 300);
    },

    /**
     * Update item quantity in cart
     */
    updateQuantity: (productId, newQuantity) => {
        const product = StorageEngine.findById('shop', productId);
        if (!product) return;
        
        newQuantity = parseInt(newQuantity);
        
        // Validate quantity
        if (newQuantity < 1) {
            TelemedicineModule.removeFromCart(productId);
            return;
        }
        
        if (newQuantity > product.stock) {
            Utils.showNotification(`Stok tidak mencukupi. Stok tersedia: ${product.stock}`, 'error');
            return;
        }
        
        // Update quantity
        const item = TelemedicineModule.currentCart.find(item => item.productId === productId);
        if (item) {
            item.quantity = newQuantity;
            TelemedicineModule.updateCartUI();
            TelemedicineModule.saveCartToStorage();
        }
    },

    /**
     * Remove item from cart
     */
    removeFromCart: (productId) => {
        const product = StorageEngine.findById('shop', productId);
        if (!product) return;
        
        TelemedicineModule.currentCart = TelemedicineModule.currentCart.filter(item => item.productId !== productId);
        TelemedicineModule.updateCartUI();
        TelemedicineModule.saveCartToStorage();
        
        Utils.showNotification(`${product.name} dihapus dari keranjang`, 'success');
    },

    /**
     * Calculate cart subtotal
     */
    calculateSubtotal: () => {
        return TelemedicineModule.currentCart.reduce((sum, item) => {
            const product = StorageEngine.findById('shop', item.productId);
            return sum + (product?.price || 0) * item.quantity;
        }, 0);
    },

    /**
     * Checkout process
     */
    checkout: () => {
        if (TelemedicineModule.currentCart.length === 0) {
            Utils.showNotification('Keranjang belanja kosong', 'error');
            return;
        }
        
        // Check for prescription-required items
        const hasPrescriptionItems = TelemedicineModule.currentCart.some(item => {
            const product = StorageEngine.findById('shop', item.productId);
            return product?.prescriptionRequired;
        });
        
        if (hasPrescriptionItems && !TelemedicineModule.hasValidPrescription()) {
            TelemedicineModule.showPrescriptionCheckoutModal();
            return;
        }
        
        // Proceed to checkout
        TelemedicineModule.showCheckoutModal();
    },

    /**
     * Show prescription warning for checkout
     */
    showPrescriptionCheckoutModal: () => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div style="max-width: 500px; text-align: center;">
                <div style="font-size: 4rem; color: var(--danger); margin-bottom: 1rem;">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                
                <h3 style="margin-bottom: 1rem;">Resep Dokter Diperlukan</h3>
                <p style="margin-bottom: 1.5rem; color: var(--gray);">
                    Beberapa produk di keranjang Anda memerlukan resep dokter.
                </p>
                
                <div style="background: #ffebee; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem; text-align: left;">
                    <h4 style="color: var(--danger); margin-bottom: 0.5rem;">Produk yang butuh resep:</h4>
                    <ul style="margin: 0; padding-left: 1.5rem;">
                        ${TelemedicineModule.currentCart.map(item => {
                            const product = StorageEngine.findById('shop', item.productId);
                            return product?.prescriptionRequired ? `<li>${product.name}</li>` : '';
                        }).join('')}
                    </ul>
                </div>
                
                <div style="display: flex; gap: 1rem; justify-content: center;">
                    <button class="btn-secondary" onclick="TelemedicineModule.removePrescriptionItems()">
                        Hapus Produk Resep
                    </button>
                    <button class="btn-primary" onclick="TelemedicineModule.uploadPrescription()">
                        <i class="fas fa-upload"></i> Upload Resep
                    </button>
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Remove prescription-required items from cart
     */
    removePrescriptionItems: () => {
        TelemedicineModule.currentCart = TelemedicineModule.currentCart.filter(item => {
            const product = StorageEngine.findById('shop', item.productId);
            return !product?.prescriptionRequired;
        });
        
        TelemedicineModule.updateCartUI();
        TelemedicineModule.saveCartToStorage();
        
        document.getElementById('modalOverlay').classList.add('hidden');
        TelemedicineModule.showCheckoutModal();
    },

    /**
     * Upload prescription
     */
    uploadPrescription: () => {
        document.getElementById('modalOverlay').classList.add('hidden');
        
        // Show prescription upload modal
        const prescriptionUpload = document.getElementById('prescriptionUpload');
        if (prescriptionUpload) {
            prescriptionUpload.click();
        } else {
            // Create file input if not exists
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*,.pdf';
            input.style.display = 'none';
            input.onchange = (e) => TelemedicineModule.handlePrescriptionUpload(e.target.files[0]);
            document.body.appendChild(input);
            input.click();
        }
    },

    /**
     * Handle prescription upload
     */
    handlePrescriptionUpload: (file) => {
        if (!file) return;
        
        // Validate file
        const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        const maxSize = 5 * 1024 * 1024; // 5MB
        
        if (!validTypes.includes(file.type)) {
            Utils.showNotification('Format file tidak didukung. Gunakan JPG, PNG, atau PDF.', 'error');
            return;
        }
        
        if (file.size > maxSize) {
            Utils.showNotification('Ukuran file terlalu besar. Maksimal 5MB.', 'error');
            return;
        }
        
        // Simulate upload
        Utils.showNotification('Mengupload resep...', 'info');
        
        setTimeout(() => {
            // Save prescription record
            const prescriptions = JSON.parse(localStorage.getItem('user_prescriptions') || '[]');
            prescriptions.push({
                id: Utils.generateId('rx_'),
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                uploadedAt: new Date().toISOString(),
                status: 'pending', // pending, approved, rejected
                approvedAt: null,
                approvedBy: null
            });
            
            localStorage.setItem('user_prescriptions', JSON.stringify(prescriptions));
            
            Utils.showNotification('Resep berhasil diupload. Menunggu verifikasi.', 'success');
            
            // Show verification message
            setTimeout(() => {
                alert('Resep Anda sedang diverifikasi oleh tim medis. Anda akan mendapatkan notifikasi setelah proses verifikasi selesai. Proses biasanya memakan waktu 1-2 jam pada jam kerja.');
            }, 500);
            
        }, 2000);
    },

    /**
     * Show checkout modal
     */
    showCheckoutModal: () => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        const subtotal = TelemedicineModule.calculateSubtotal();
        const shipping = 15000;
        const total = subtotal + shipping;
        
        modalBody.innerHTML = `
            <div style="max-width: 500px;">
                <h3 style="margin-bottom: 1rem;">Checkout</h3>
                
                <form id="checkoutForm">
                    <div class="form-group">
                        <label class="form-label">Alamat Pengiriman</label>
                        <textarea id="shippingAddress" class="form-control" rows="3" placeholder="Nama penerima, alamat lengkap, kecamatan, kota, kode pos" required></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Nomor Telepon</label>
                        <input type="tel" id="phoneNumber" class="form-control" placeholder="081234567890" required>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Metode Pembayaran</label>
                        <div class="payment-methods">
                            <label class="payment-method">
                                <input type="radio" name="paymentMethod" value="transfer" checked>
                                <div class="payment-content">
                                    <i class="fas fa-university"></i>
                                    <span>Transfer Bank</span>
                                </div>
                            </label>
                            <label class="payment-method">
                                <input type="radio" name="paymentMethod" value="credit_card">
                                <div class="payment-content">
                                    <i class="fas fa-credit-card"></i>
                                    <span>Kartu Kredit</span>
                                </div>
                            </label>
                            <label class="payment-method">
                                <input type="radio" name="paymentMethod" value="e_wallet">
                                <div class="payment-content">
                                    <i class="fas fa-wallet"></i>
                                    <span>E-Wallet</span>
                                </div>
                            </label>
                            <label class="payment-method">
                                <input type="radio" name="paymentMethod" value="cod">
                                <div class="payment-content">
                                    <i class="fas fa-money-bill-wave"></i>
                                    <span>COD (Bayar di Tempat)</span>
                                </div>
                            </label>
                        </div>
                    </div>
                    
                    <div style="background: #f8fafc; padding: 1.5rem; border-radius: var(--border-radius); margin: 1.5rem 0;">
                        <h4 style="margin-bottom: 1rem;">Ringkasan Pesanan</h4>
                        
                        <div style="max-height: 150px; overflow-y: auto; margin-bottom: 1rem;">
                            ${TelemedicineModule.currentCart.map(item => {
                                const product = StorageEngine.findById('shop', item.productId);
                                if (!product) return '';
                                
                                return `
                                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #eee;">
                                        <span>${product.name} x${item.quantity}</span>
                                        <span>${Utils.formatCurrency(product.price * item.quantity)}</span>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                        
                        <div style="border-top: 1px solid var(--gray-light); padding-top: 1rem;">
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                <span>Subtotal:</span>
                                <span>${Utils.formatCurrency(subtotal)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                                <span>Ongkos Kirim:</span>
                                <span>${Utils.formatCurrency(shipping)}</span>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 1.1rem;">
                                <span>Total:</span>
                                <span>${Utils.formatCurrency(total)}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label style="display: flex; align-items: flex-start; gap: 8px; cursor: pointer;">
                            <input type="checkbox" id="terms" required style="margin-top: 3px;">
                            <span>Saya setuju dengan <a href="#" style="color: var(--primary);">Syarat & Ketentuan</a> dan telah membaca <a href="#" style="color: var(--primary);">Kebijakan Privasi</a></span>
                        </label>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn-secondary modal-close">Batal</button>
                        <button type="submit" class="btn-primary">Buat Pesanan</button>
                    </div>
                </form>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Add payment method styles
        if (!document.getElementById('payment-methods-styles')) {
            const style = document.createElement('style');
            style.id = 'payment-methods-styles';
            style.textContent = `
                .payment-methods {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 0.5rem;
                }
                
                .payment-method {
                    cursor: pointer;
                }
                
                .payment-method input {
                    display: none;
                }
                
                .payment-content {
                    border: 2px solid var(--gray-light);
                    border-radius: var(--border-radius);
                    padding: 1rem;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.5rem;
                    transition: var(--transition);
                }
                
                .payment-method input:checked + .payment-content {
                    border-color: var(--primary);
                    background-color: rgba(37, 99, 235, 0.05);
                }
                
                .payment-content i {
                    font-size: 1.5rem;
                    color: var(--gray);
                }
                
                .payment-method input:checked + .payment-content i {
                    color: var(--primary);
                }
            `;
            document.head.appendChild(style);
        }
        
        // Form submission
        document.getElementById('checkoutForm').addEventListener('submit', (e) => {
            e.preventDefault();
            TelemedicineModule.processOrder();
        });
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Process order
     */
    processOrder: () => {
        const shippingAddress = document.getElementById('shippingAddress').value;
        const phoneNumber = document.getElementById('phoneNumber').value;
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
        
        // Create order
        const order = {
            id: Utils.generateId('order_'),
            userId: Utils.getCurrentUser().id,
            items: TelemedicineModule.currentCart.map(item => {
                const product = StorageEngine.findById('shop', item.productId);
                return {
                    productId: item.productId,
                    name: product?.name || 'Unknown',
                    price: product?.price || 0,
                    quantity: item.quantity,
                    requiresPrescription: product?.prescriptionRequired || false
                };
            }),
            subtotal: TelemedicineModule.calculateSubtotal(),
            shipping: 15000,
            total: TelemedicineModule.calculateSubtotal() + 15000,
            shippingAddress: shippingAddress,
            phoneNumber: phoneNumber,
            paymentMethod: paymentMethod,
            status: 'pending',
            createdAt: new Date().toISOString(),
            estimatedDelivery: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days from now
        };
        
        // Save order
        const orders = JSON.parse(localStorage.getItem('user_orders') || '[]');
        orders.push(order);
        localStorage.setItem('user_orders', JSON.stringify(orders));
        
        // Update product stock
        TelemedicineModule.currentCart.forEach(item => {
            const product = StorageEngine.findById('shop', item.productId);
            if (product) {
                product.stock -= item.quantity;
                StorageEngine.update('shop', product.id, { stock: product.stock });
            }
        });
        
        // Clear cart
        TelemedicineModule.currentCart = [];
        TelemedicineModule.updateCartUI();
        TelemedicineModule.saveCartToStorage();
        
        // Close modal
        document.getElementById('modalOverlay').classList.add('hidden');
        TelemedicineModule.hideCartSidebar();
        
        // Show success message
        Utils.showNotification(`Pesanan #${order.id} berhasil dibuat!`, 'success');
        
        // Show order details
        setTimeout(() => {
            TelemedicineModule.showOrderConfirmation(order);
        }, 500);
    },

    /**
     * Show order confirmation
     */
    showOrderConfirmation: (order) => {
        const modal = document.getElementById('modalOverlay');
        const modalBody = modal.querySelector('.modal-body');
        
        modalBody.innerHTML = `
            <div style="max-width: 500px; text-align: center;">
                <div style="font-size: 4rem; color: var(--success); margin-bottom: 1rem;">
                    <i class="fas fa-check-circle"></i>
                </div>
                
                <h3 style="margin-bottom: 1rem;">Pesanan Berhasil!</h3>
                <p style="margin-bottom: 1.5rem; color: var(--gray);">
                    Pesanan Anda telah berhasil dibuat dan sedang diproses.
                </p>
                
                <div style="background: #f0f9ff; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem; text-align: left;">
                    <h4 style="color: var(--primary); margin-bottom: 0.5rem;">Detail Pesanan</h4>
                    <p><strong>No. Pesanan:</strong> ${order.id}</p>
                    <p><strong>Total:</strong> ${Utils.formatCurrency(order.total)}</p>
                    <p><strong>Metode Pembayaran:</strong> ${TelemedicineModule.getPaymentMethodName(order.paymentMethod)}</p>
                    <p><strong>Estimasi Pengiriman:</strong> ${Utils.formatDate(order.estimatedDelivery)}</p>
                </div>
                
                ${order.paymentMethod === 'transfer' ? `
                    <div style="background: #fff8e1; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem; text-align: left;">
                        <h4 style="color: var(--warning); margin-bottom: 0.5rem;">Instruksi Pembayaran</h4>
                        <p>Silakan transfer ke:</p>
                        <p><strong>Bank:</strong> BCA</p>
                        <p><strong>No. Rekening:</strong> 1234567890</p>
                        <p><strong>Atas Nama:</strong> MediAI Telemedicine</p>
                        <p><strong>Jumlah:</strong> ${Utils.formatCurrency(order.total)}</p>
                        <p><small>Lakukan pembayaran dalam 24 jam untuk menghindari pembatalan otomatis.</small></p>
                    </div>
                ` : ''}
                
                ${order.paymentMethod === 'cod' ? `
                    <div style="background: #f0f9ff; padding: 1.5rem; border-radius: var(--border-radius); margin-bottom: 1.5rem; text-align: left;">
                        <h4 style="color: var(--primary); margin-bottom: 0.5rem;">Instruksi COD</h4>
                        <p>Pesanan Anda akan dikirim dengan metode COD (Cash on Delivery).</p>
                        <p>Siapkan uang tunai sejumlah <strong>${Utils.formatCurrency(order.total)}</strong> untuk pembayaran saat barang diterima.</p>
                    </div>
                ` : ''}
                
                <div class="form-actions">
                    <button type="button" class="btn-secondary modal-close">Tutup</button>
                    <button class="btn-primary" onclick="TelemedicineModule.viewOrder('${order.id}')">
                        <i class="fas fa-eye"></i> Lihat Detail
                    </button>
                    ${order.paymentMethod === 'transfer' ? `
                        <button class="btn-outline" onclick="TelemedicineModule.uploadPaymentProof('${order.id}')">
                            <i class="fas fa-upload"></i> Upload Bukti Bayar
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
        
        modal.classList.remove('hidden');
        
        // Close modal handlers
        modal.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        });
    },

    /**
     * Get payment method name
     */
    getPaymentMethodName: (method) => {
        const methods = {
            'transfer': 'Transfer Bank',
            'credit_card': 'Kartu Kredit',
            'e_wallet': 'E-Wallet',
            'cod': 'COD (Bayar di Tempat)'
        };
        return methods[method] || method;
    },

    /**
     * View order details
     */
    viewOrder: (orderId) => {
        document.getElementById('modalOverlay').classList.add('hidden');
        
        // In a real implementation, this would navigate to order details page
        // For now, show alert
        setTimeout(() => {
            alert(`Detail pesanan #${orderId} akan ditampilkan di halaman riwayat pesanan.`);
            
            // Navigate to orders page
            if (window.location.pathname.includes('admin.html')) {
                // Admin: Show orders module
                // This would be implemented in admin.js
            } else {
                // Client: Show orders in telemedicine module
                TelemedicineModule.showOrderHistory();
            }
        }, 300);
    },

    /**
     * Upload payment proof
     */
    uploadPaymentProof: (orderId) => {
        document.getElementById('modalOverlay').classList.add('hidden');
        
        // Create file input
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                TelemedicineModule.processPaymentProof(orderId, file);
            }
        };
        document.body.appendChild(input);
        input.click();
    },

    /**
     * Process payment proof upload
     */
    processPaymentProof: (orderId, file) => {
        // Simulate upload
        Utils.showNotification('Mengupload bukti pembayaran...', 'info');
        
        setTimeout(() => {
            // Update order status
            const orders = JSON.parse(localStorage.getItem('user_orders') || '[]');
            const orderIndex = orders.findIndex(o => o.id === orderId);
            
            if (orderIndex !== -1) {
                orders[orderIndex].paymentProof = {
                    fileName: file.name,
                    fileType: file.type