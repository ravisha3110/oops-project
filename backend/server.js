const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// === OOP PRINCIPLES ===
class Product {
    constructor(id, name, price, stock) {
        this.id = id;
        this.name = name;
        this.price = price;
        this.stock = stock;
    }
    reduceStock(quantity) {
        if (this.stock >= quantity) {
            this.stock -= quantity;
            return true;
        }
        return false;
    }
}

class User {
    constructor(username, password) {
        this.username = username;
        this.password = password;
    }
}

class Admin extends User {
    constructor(username, password) {
        super(username, password);
        this.role = "admin";
    }
}

class Customer extends User {
    constructor(username, password) {
        super(username, password);
        this.role = "customer";
        this.cart = []; 
    }

    addToCart(product) {
        if (product.reduceStock(1)) {
            this.cart.push(product);
            return true;
        }
        return false;
    }
    
    // NEW OOP Method for Checkout
    emptyCart() {
        const storedCart = [...this.cart];
        this.cart = [];
        return storedCart;
    }
}

// Database arrays
let productsList = [
    new Product(1, "Laptop (Core i5)", 500, 10),
    new Product(2, "Wireless Mouse", 20, 50),
    new Product(3, "Mechanical Keyboard", 45, 5)
];

let usersList = [
    new Admin("admin", "admin123"),
    new Customer("user", "pass123")
];


// === ENDPOINTS ===

app.post('/api/login', function(req, res) {
    const username = req.body.username;
    const password = req.body.password;

    for (let i = 0; i < usersList.length; i++) {
        if (usersList[i].username === username && usersList[i].password === password) {
            return res.json({ success: true, role: usersList[i].role, message: "Login successful!" });
        }
    }
    res.json({ success: false, message: "Invalid username or password." });
});

app.get('/api/products', function(req, res) {
    res.json(productsList);
});

app.post('/api/add-to-cart', function(req, res) {
    const username = req.body.username;
    const productId = req.body.productId;

    let loggedInUser = null;
    for (let i = 0; i < usersList.length; i++) {
        if (usersList[i].username === username && usersList[i].role === "customer") {
            loggedInUser = usersList[i];
        }
    }
    if (!loggedInUser) return res.json({ success: false, message: "Customer not found." });

    let targetProduct = null;
    for (let i = 0; i < productsList.length; i++) {
        if (productsList[i].id === productId) targetProduct = productsList[i];
    }
    if (!targetProduct) return res.json({ success: false, message: "Product not found." });

    let addSuccess = loggedInUser.addToCart(targetProduct);
    if (addSuccess) {
        res.json({ success: true, message: "Product added to cart!" });
    } else {
        res.json({ success: false, message: "Sorry, this product is out of stock." });
    }
});

app.post('/api/view-cart', function(req, res) {
    const username = req.body.username;
    for (let i = 0; i < usersList.length; i++) {
        if (usersList[i].username === username && usersList[i].role === "customer") {
            return res.json({ success: true, cart: usersList[i].cart });
        }
    }
    res.json({ success: false, message: "Customer not found." });
});

// NEW Checkout API
app.post('/api/checkout', function(req, res) {
    const username = req.body.username;
    
    for (let i = 0; i < usersList.length; i++) {
        if (usersList[i].username === username && usersList[i].role === "customer") {
            let finalizedCart = usersList[i].emptyCart(); // Clear the object's active cart array securely!
            
            // Generate a fake order ID
            let orderId = Math.floor(Math.random() * 1000000);
            
            return res.json({ 
                success: true, 
                message: "Order placed successfully!", 
                orderId: orderId,
                finalCart: finalizedCart
            });
        }
    }
    res.json({ success: false, message: "Customer not found for checkout." });
});

app.listen(port, function() {
    console.log("Server is running on port " + port);
});
