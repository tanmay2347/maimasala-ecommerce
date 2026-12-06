// --- Hero Banner Auto Slider ---
document.addEventListener("DOMContentLoaded", function () {
    const slides = document.querySelectorAll(".slide");
    let currentSlide = 0;
    const slideInterval = 3000; // Har 3 seconds me image change hogi

    function nextSlide() {
        if (slides.length === 0) return;
        
        // Current slide se 'active' class remove karein
        slides[currentSlide].classList.remove("active");

        // Next slide index calculate karein
        currentSlide = (currentSlide + 1) % slides.length;

        // Next slide par 'active' class add karein
        slides[currentSlide].classList.add("active");
    }

    // Interval set karein auto sliding ke liye
    if (slides.length > 0) {
        setInterval(nextSlide, slideInterval);
    }
});

// --- Sidebar Drawer & Authentication Functionality ---
document.addEventListener("DOMContentLoaded", function () {
    const menuToggle = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");
    const closeBtn = document.getElementById("close-btn");
    const overlay = document.getElementById("sidebar-overlay");

    // Open Sidebar
    if (menuToggle) {
        menuToggle.addEventListener("click", function () {
            sidebar.classList.add("active");
            overlay.classList.add("active");
        });
    }

    // Close Sidebar via Close Button
    if (closeBtn) {
        closeBtn.addEventListener("click", function () {
            sidebar.classList.remove("active");
            overlay.classList.remove("active");
        });
    }

    // Close Sidebar via Overlay Click
    if (overlay) {
        overlay.addEventListener("click", function () {
            sidebar.classList.remove("active");
            overlay.classList.remove("active");
        });
    }

    // Mock Logout functionality check (Safe null check added to prevent errors)
    const logoutBtn = document.getElementById("logout-btn");
    const authLink = document.getElementById("auth-link");
    
    const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
    
    if (authLink && logoutBtn) {
        if (isLoggedIn) {
            authLink.style.display = "none";
            logoutBtn.style.display = "flex";
        } else {
            authLink.style.display = "flex";
            logoutBtn.style.display = "none";
        }

        logoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            localStorage.removeItem("isLoggedIn");
            alert("Successfully Logged Out!");
            window.location.href = "index.html";
        });
    }
});