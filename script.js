document.addEventListener('DOMContentLoaded', () => {
    // --- ELEMENTOS DEL DOM ---
    const productsContainer = document.getElementById('productsContainer');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const searchInput = document.getElementById('searchInput');
    const cartCount = document.getElementById('cartCount');
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalSpan = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const processPaymentBtn = document.getElementById('processPaymentBtn');
    const quantityInput = document.getElementById('quantityInput');
    const addToCartModalBtn = document.getElementById('addToCartBtn');

    // --- VARIABLES GLOBALES ---
    let vehiclesData = [];
    let cart = [];
    let selectedVehicle = null;

    // --- INSTANCIAS DE MODALES DE BOOTSTRAP ---
    const quantityModal = new bootstrap.Modal(document.getElementById('quantityModal'));
    const cartModal = new bootstrap.Modal(document.getElementById('cartModal'));
    const paymentModal = new bootstrap.Modal(document.getElementById('paymentModal'));

    /**
     * Carga los datos de los vehículos desde el archivo JSON.
     * Muestra un spinner durante la carga y maneja posibles errores.
     */
    const loadVehicles = async () => {
        try {
            loadingSpinner.style.display = 'flex';
            const response = await fetch('https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json');
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            vehiclesData = await response.json();
            displayVehicles(vehiclesData);
        } catch (error) {
            console.error("Error al cargar los datos de los vehículos:", error);
            productsContainer.innerHTML = `<p class="text-center text-danger">No se pudieron cargar los vehículos. Inténtelo más tarde.</p>`;
        } finally {
            loadingSpinner.style.display = 'none';
        }
    };

    /**
     * Muestra los vehículos en el contenedor de productos.
     * @param {Array} vehicles - El array de vehículos a mostrar.
     */
    const displayVehicles = (vehicles) => {
        productsContainer.innerHTML = '';
        if (vehicles.length === 0) {
            productsContainer.innerHTML = `<p class="text-center">No se encontraron vehículos que coincidan con la búsqueda.</p>`;
            return;
        }
        vehicles.forEach(vehicle => {
            const card = document.createElement('div');
            card.className = 'col-md-4 col-sm-6 mb-4';
            card.innerHTML = `
                <div class="card h-100">
                    <img src="${vehicle.imagen}" class="card-img-top" alt="${vehicle.marca} ${vehicle.modelo}" loading="lazy">
                    <div class="card-body">
                        <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                        <p class="card-text text-body-secondary">${vehicle.categoria}</p>
                        <p class="card-text description">${vehicle.tipo.replace(/[\u{1F600}-\u{1F64F}]/gu, '').trim()}</p>
                        <p class="fs-5 fw-bold">$${vehicle.precio_venta.toLocaleString('es-CO')}</p>
                        <button class="btn btn-primary" data-codigo="${vehicle.codigo}">Añadir al Carrito</button>
                    </div>
                </div>`;
            productsContainer.appendChild(card);
        });
        addAddToCartListeners();
    };

    /**
     * Filtra los vehículos basados en el término de búsqueda y los muestra.
     */
    const filterVehicles = () => {
        const searchTerm = searchInput.value.toLowerCase().trim();
        const filtered = vehiclesData.filter(v =>
            v.marca.toLowerCase().includes(searchTerm) ||
            v.modelo.toLowerCase().includes(searchTerm) ||
            v.categoria.toLowerCase().includes(searchTerm)
        );
        displayVehicles(filtered);
    };

    /**
     * Añade listeners a todos los botones "Añadir al Carrito".
     */
    const addAddToCartListeners = () => {
        document.querySelectorAll('.btn-primary[data-codigo]').forEach(button => {
            button.addEventListener('click', (e) => {
                const codigo = parseInt(e.target.dataset.codigo);
                selectedVehicle = vehiclesData.find(v => v.codigo === codigo);
                showQuantityModal(selectedVehicle);
            });
        });
    };

    /**
     * Muestra el modal para seleccionar la cantidad.
     */
    const showQuantityModal = () => {
        quantityInput.value = 1;
        quantityModal.show();
    };

    /**
     * Maneja la lógica de añadir un ítem al carrito desde el modal de cantidad.
     */
    const handleAddToCart = () => {
        const quantity = parseInt(quantityInput.value);
        if (quantity > 0 && selectedVehicle) {
            addItemToCart(selectedVehicle, quantity);
            quantityModal.hide();
        } else {
            alert("Por favor, ingrese una cantidad válida.");
        }
    };

    /**
     * Añade un ítem al carrito o actualiza su cantidad si ya existe.
     * @param {Object} vehicle - El vehículo a añadir.
     * @param {number} quantity - La cantidad a añadir.
     */
    const addItemToCart = (vehicle, quantity) => {
        const existingItem = cart.find(item => item.codigo === vehicle.codigo);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ ...vehicle, quantity });
        }
        updateCartUI();
    };

    /**
     * Actualiza la interfaz de usuario del carrito (contador, modal, total).
     */
    const updateCartUI = () => {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let totalItems = 0;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p>El carrito está vacío.</p>';
        } else {
            cart.forEach(item => {
                const subtotal = item.precio_venta * item.quantity;
                total += subtotal;
                totalItems += item.quantity;
                cartItemsContainer.innerHTML += `
                    <div class="cart-item">
                        <img src="${item.logo}" alt="Logo ${item.marca}" class="cart-item-logo">
                        <img src="${item.imagen}" alt="${item.marca}" class="cart-item-img">
                        <div class="cart-item-details">
                            <strong>${item.marca} ${item.modelo}</strong>
                            <p class="mb-1">Cantidad: ${item.quantity}</p>
                            <p class="mb-0">Subtotal: $${subtotal.toLocaleString('es-CO')}</p>
                        </div>
                    </div>`;
            });
        }
        cartTotalSpan.textContent = `$${total.toLocaleString('es-CO')}`;
        cartCount.textContent = totalItems;
        if (totalItems > 0) {
            cartCount.classList.add('pulse');
            setTimeout(() => cartCount.classList.remove('pulse'), 500);
        }
    };

    /**
     * Muestra el modal de pago.
     */
    const handleCheckout = () => {
        if (cart.length === 0) {
            alert("El carrito está vacío.");
            return;
        }
        cartModal.hide();
        paymentModal.show();
    };

    /**
     * Procesa el pago, genera la factura y reinicia el carrito.
     */
    const processPayment = () => {
        const paymentForm = document.getElementById('paymentForm');
        if (!paymentForm.checkValidity()) {
            alert("Por favor, complete todos los campos del formulario de pago.");
            return;
        }
        alert("¡Pago procesado con éxito!");
        generateInvoice();
        cart = [];
        updateCartUI();
        paymentForm.reset();
        paymentModal.hide();
    };

    /**
     * Genera un PDF con los detalles de la compra.
     */
    const generateInvoice = () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const cardName = document.getElementById('cardName').value;
        let total = 0;

        doc.setFontSize(20);
        doc.text("Factura de Compra - GarageOnline", 20, 20);
        doc.setFontSize(12);
        doc.text(`Fecha: ${new Date().toLocaleDateString()}`, 20, 30);
        doc.text(`Cliente: ${cardName || 'N/A'}`, 20, 37);
        doc.line(20, 42, 190, 42);

        let y = 50;
        cart.forEach(item => {
            const subtotal = item.precio_venta * item.quantity;
            total += subtotal;
            doc.text(`${item.marca} ${item.modelo} (x${item.quantity})`, 20, y);
            doc.text(`$${subtotal.toLocaleString('es-CO')}`, 150, y, { align: 'right' });
            y += 10;
        });

        doc.line(20, y, 190, y);
        y += 10;
        doc.setFontSize(16);
        doc.text(`Total: $${total.toLocaleString('es-CO')}`, 150, y, { align: 'right' });

        doc.save(`factura-GarageOnline-${Date.now()}.pdf`);
    };

    // --- EVENT LISTENERS ---
    searchInput.addEventListener('input', filterVehicles);
    addToCartModalBtn.addEventListener('click', handleAddToCart);
    checkoutBtn.addEventListener('click', handleCheckout);
    processPaymentBtn.addEventListener('click', processPayment);

    // --- INICIALIZACIÓN ---
    loadVehicles();
    updateCartUI(); // Inicializa el contador en 0
});