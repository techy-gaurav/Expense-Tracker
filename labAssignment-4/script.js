
const products = [
    {
        id: 1,
        name: "Wireless Headphones",
        price: 2499,
        originalPrice: 3499,
        discount: 29,
        description: "Comfortable wireless headphones with clear sound and deep bass.",
        image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
        category: "Electronics",
        rating: 4.5,
        inStock: true
    },
    {
        id: 2,
        name: "Smart Watch",
        price: 1999,
        originalPrice: 2999,
        discount: 33,
        description: "A stylish smartwatch for fitness tracking and daily use.",
        image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
        category: "Accessories",
        rating: 4.2,
        inStock: true
    },
    {
        id: 3,
        name: "Running Shoes",
        price: 1799,
        originalPrice: 2499,
        discount: 28,
        description: "Lightweight running shoes for comfort and everyday workouts.",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
        category: "Footwear",
        rating: 4.4,
        inStock: true
    },
    {
        id: 4,
        name: "Travel Backpack",
        price: 1299,
        originalPrice: 1999,
        discount: 35,
        description: "A spacious backpack for college, office, and travel.",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
        category: "Bags",
        rating: 4.3,
        inStock: true
    },
    {
        id: 5,
        name: "Digital Camera",
        price: 15999,
        originalPrice: 18999,
        discount: 16,
        description: "Capture memorable moments with a compact digital camera.",
        image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500",
        category: "Electronics",
        rating: 4.6,
        inStock: true
    },
    {
        id: 6,
        name: "Sunglasses",
        price: 899,
        originalPrice: 1499,
        discount: 40,
        description: "Modern sunglasses with a stylish frame for everyday wear.",
        image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=500",
        category: "Fashion",
        rating: 4.1,
        inStock: true
    },
    {
        id: 7,
        name: "Coffee Maker",
        price: 3499,
        originalPrice: 4499,
        discount: 22,
        description: "Prepare fresh coffee at home with this easy-to-use coffee maker.",
        image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500",
        category: "Home Appliances",
        rating: 4.4,
        inStock: false
    }
];

let cart = [];

// Display products
function displayProducts() {
    const productList = document.getElementById("product-list");

    productList.innerHTML = products.map(product => `
        <div class="col-md-6 col-xl-4">
            <div class="card product-card">
                <img src="${product.image}" alt="${product.name}">

                <div class="card-body">
                    <h5>${product.name}</h5>
                    <p>${product.description}</p>

                    <p>
                        <strong>₹${product.price}</strong>
                        <span class="old-price">
                            ₹${product.originalPrice}
                        </span>
                    </p>

                    <p class="discount">
                        ${product.discount}% OFF
                    </p>

                    <p>⭐ ${product.rating}</p>

                    <button
                        class="btn ${product.inStock ? 'btn-primary' : 'btn-secondary'}"
                        onclick="addToCart(${product.id})"
                        ${product.inStock ? "" : "disabled"}>
                        ${product.inStock ? "Add to Cart" : "Out of Stock"}
                    </button>
                </div>
            </div>
        </div>
    `).join("");
}

// Add product to cart
function addToCart(id) {
    const product = products.find(p => p.id === id);

    if (!product.inStock) {
        alert("Product is out of stock!");
        return;
    }

    const item = cart.find(p => p.id === id);

    if (item) {
        item.quantity++;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }

    displayCart();
}

// Display cart and calculate total
function displayCart() {
    const cartItems = document.getElementById("cart-items");
    const grandTotal = document.getElementById("grand-total");

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is empty.</p>";
        grandTotal.textContent = 0;
        return;
    }

    let total = 0;

    cartItems.innerHTML = cart.map(item => {
        const subtotal = item.price * item.quantity;
        total += subtotal;

        return `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">

                <div class="cart-details">
                    <strong>${item.name}</strong>
                    <p class="mb-1">₹${item.price}</p>
                    <p class="mb-0">
                        Qty: ${item.quantity}
                    </p>
                    <small>Subtotal: ₹${subtotal}</small>
                </div>
            </div>
        `;
    }).join("");

    grandTotal.textContent = total.toLocaleString("en-IN");
}

// Run when page loads
displayProducts();
displayCart();
