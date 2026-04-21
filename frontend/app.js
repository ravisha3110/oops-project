// Global variable to keep track of user state
var currentUser = null;
var currentRole = null;
var cachedCartTotal = 0; // useful for checkout later

// =======================
// LOGIN LOGIC
// =======================
function login() {
    var uName = document.getElementById("usernameInput").value.trim();
    var pWord = document.getElementById("passwordInput").value.trim();

    var data = { username: uName, password: pWord };

    fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(function(response) { return response.json(); })
    .then(function(result) {
        if (result.success === true) {
            currentUser = uName;
            currentRole = result.role;
            showMessage("Login Status: " + result.message, "green");
            
            document.getElementById("authStatusText").innerHTML = "Logged in as: " + uName + " (" + currentRole + ")";
            document.getElementById("loginSection").style.display = "none";
            document.getElementById("logoutBtn").style.display = "inline-block";

            if (currentRole === "admin") {
                showAdminPanel();
            } else {
                showCustomerPanel();
            }
        } else {
            showMessage("Login Status: " + result.message, "red");
        }
    })
    .catch(function(err) {
        showMessage("Error: Cannot connect to server. Is it running?", "red");
    });
}

function logout() {
    currentUser = null;
    currentRole = null;
    
    document.getElementById("authStatusText").innerHTML = "Not Logged In";
    document.getElementById("loginSection").style.display = "block";
    document.getElementById("adminSection").style.display = "none";
    document.getElementById("customerSection").style.display = "none";
    document.getElementById("billSection").style.display = "none";
    document.getElementById("logoutBtn").style.display = "none";
    
    document.getElementById("usernameInput").value = "";
    document.getElementById("passwordInput").value = "";
    
    showMessage("You have successfully logged out.", "blue");
}


// =======================
// SYSTEM LOGIC
// =======================
function showAdminPanel() {
    document.getElementById("adminSection").style.display = "block";
    document.getElementById("customerSection").style.display = "none";
    document.getElementById("billSection").style.display = "none";
    
    fetch('http://localhost:3000/api/products')
        .then(function(res) { return res.json(); })
        .then(function(productsArray) {
            var tableBody = document.getElementById("adminProductsTableBody");
            tableBody.innerHTML = "";
            for(var i = 0; i < productsArray.length; i++) {
                var p = productsArray[i];
                var row = "<tr><td>" + p.id + "</td><td>" + p.name + "</td><td>$" + p.price + "</td><td>" + p.stock + "</td></tr>";
                tableBody.innerHTML += row;
            }
        });
}

function showCustomerPanel() {
    document.getElementById("adminSection").style.display = "none";
    document.getElementById("customerSection").style.display = "block";
    document.getElementById("billSection").style.display = "none";
    document.getElementById("paymentSection").style.display = "none";
    document.getElementById("mainShopDisplay").style.display = "flex";
    
    loadCustomerProducts();
    loadCustomerCart();
}

function loadCustomerProducts() {
    fetch('http://localhost:3000/api/products')
        .then(function(res) { return res.json(); })
        .then(function(productsArray) {
            var tableBody = document.getElementById("customerProductsTableBody");
            tableBody.innerHTML = "";
            for(var i = 0; i < productsArray.length; i++) {
                var p = productsArray[i];
                var btnHtml = "<button disabled class='disabled-button'>Out of Stock</button>";
                if (p.stock > 0) {
                    btnHtml = "<button onclick='addToCart(" + p.id + ")'>Add to Cart</button>";
                }
                var row = "<tr><td>" + p.name + "</td><td>$" + p.price + "</td><td>" + btnHtml + "</td></tr>";
                tableBody.innerHTML += row;
            }
        });
}

function loadCustomerCart() {
    var data = { username: currentUser };
    
    fetch('http://localhost:3000/api/view-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(function(res) { return res.json(); })
    .then(function(result) {
        if (result.success === true) {
            var cartArray = result.cart;
            var tableBody = document.getElementById("cartTableBody");
            tableBody.innerHTML = "";
            
            cachedCartTotal = 0;
            for(var i = 0; i < cartArray.length; i++) {
                var c = cartArray[i];
                var row = "<tr><td>" + c.name + "</td><td>$" + c.price + "</td></tr>";
                tableBody.innerHTML += row;
                cachedCartTotal += c.price;
            }
            document.getElementById("cartTotal").innerHTML = cachedCartTotal;
            
            // Disable checkout if cart is empty
            if (cartArray.length === 0) {
                document.getElementById("checkoutBtn").disabled = true;
                document.getElementById("checkoutBtn").className = "disabled-button";
            } else {
                document.getElementById("checkoutBtn").disabled = false;
                document.getElementById("checkoutBtn").className = "";
            }
        }
    });
}

function addToCart(productId) {
    var data = { username: currentUser, productId: productId };
    fetch('http://localhost:3000/api/add-to-cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(function(res) { return res.json(); })
    .then(function(result) {
        if (result.success === true) {
            showMessage(result.message, "green");
            loadCustomerProducts();
            loadCustomerCart();
        } else {
            showMessage(result.message, "red");
        }
    });
}

// =======================
// CHECKOUT & PAYMENT
// =======================
function startCheckout() {
    document.getElementById("mainShopDisplay").style.display = "none";
    document.getElementById("paymentSection").style.display = "block";
}

function cancelCheckout() {
    document.getElementById("mainShopDisplay").style.display = "flex";
    document.getElementById("paymentSection").style.display = "none";
}

function processPayment() {
    // 1. Check which radio button is active
    var methodNodes = document.getElementsByName("paymethod");
    var activeMethod = "";
    for(var i=0; i<methodNodes.length; i++) {
        if(methodNodes[i].checked) { activeMethod = methodNodes[i].value; }
    }
    
    // 2. Reject Card or UPI
    if(activeMethod === "upi" || activeMethod === "card") {
        showMessage("Payment Error! Card and UPI are temporarily unavailable. Please choose COD.", "red");
        return;
    }
    
    // 3. Validation for COD Name and Address
    var deliveryName = document.getElementById("deliveryName").value.trim();
    var deliveryAddr = document.getElementById("deliveryAddress").value.trim();
    
    if (deliveryName === "" || deliveryAddr === "") {
        showMessage("Please fill out your Name and Address for Delivery!", "red");
        return;
    }

    // 4. Hit API Checkout
    var data = { username: currentUser };
    fetch('http://localhost:3000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(function(res) { return res.json(); })
    .then(function(result) {
        if(result.success === true) {
            buildAndShowBill(result.finalCart, result.orderId, deliveryName, deliveryAddr);
        } else {
            showMessage(result.message, "red");
        }
    });
}


// =======================
// BILL PRINTING
// =======================
function buildAndShowBill(finalCart, orderId, name, address) {
    document.getElementById("customerSection").style.display = "none";
    document.getElementById("billSection").style.display = "block";

    // Reconstruct bill info
    document.getElementById("billOrderId").innerHTML = "#ORD-" + orderId;
    document.getElementById("billName").innerHTML = name;
    document.getElementById("billAddress").innerHTML = address;
    
    // Reconstruct list of items bought
    var billBody = document.getElementById("billItemsBody");
    billBody.innerHTML = "";
    
    var finalAmount = 0;
    for(var i=0; i<finalCart.length; i++) {
        var c = finalCart[i];
        var row = "<tr><td>" + c.name + "</td><td>$" + c.price + "</td></tr>";
        billBody.innerHTML += row;
        finalAmount += c.price;
    }
    document.getElementById("billTotal").innerHTML = finalAmount;
}

function backToShop() {
    // Reset forms
    document.getElementById("deliveryName").value = "";
    document.getElementById("deliveryAddress").value = "";
    showCustomerPanel();
}


// =======================
// UI UTILITIES
// =======================
function showMessage(msg, color) {
    var msgBox = document.getElementById('messageBox');
    msgBox.innerHTML = msg;
    msgBox.style.backgroundColor = color;
    msgBox.style.display = "block";
    
    setTimeout(function() {
        msgBox.style.display = "none";
    }, 5000);
}
