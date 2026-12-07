// --- Hero Banner Auto Slider ---
document.addEventListener("DOMContentLoaded", function () {
    const slides = document.querySelectorAll(".slide");
    let currentSlide = 0;
    const slideInterval = 3000;

    function nextSlide() {
        if (slides.length === 0) return;
        slides[currentSlide].classList.remove("active");
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add("active");
    }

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

    if (menuToggle && sidebar && overlay && menuToggle.getAttribute("data-mm-nav-bound") !== "true") {
        menuToggle.setAttribute("data-mm-nav-bound", "true");
        menuToggle.addEventListener("click", function () {
            sidebar.classList.add("active");
            overlay.classList.add("active");
        });
    }

    if (closeBtn && sidebar && overlay && closeBtn.getAttribute("data-mm-nav-bound") !== "true") {
        closeBtn.setAttribute("data-mm-nav-bound", "true");
        closeBtn.addEventListener("click", function () {
            sidebar.classList.remove("active");
            overlay.classList.remove("active");
        });
    }

    if (overlay && sidebar && overlay.getAttribute("data-mm-nav-bound") !== "true") {
        overlay.setAttribute("data-mm-nav-bound", "true");
        overlay.addEventListener("click", function () {
            sidebar.classList.remove("active");
            overlay.classList.remove("active");
        });
    }

    const logoutBtn = document.getElementById("logout-btn");
    const authLink = document.getElementById("auth-link");

    function syncSidebarAuthUI() {
        let currentUser = null;
        try {
            currentUser = JSON.parse(localStorage.getItem("currentUser"));
        } catch (e) {
            currentUser = null;
        }

        const isLoggedIn = localStorage.getItem("isUserLoggedIn") === "true" && Boolean(currentUser);

        if (authLink && logoutBtn) {
            if (isLoggedIn) {
                authLink.innerHTML = `<i class="fa-solid fa-user"></i> ${currentUser.name || "Account"}`;
                authLink.href = "orders.html";
                logoutBtn.style.display = "flex";
            } else {
                authLink.innerHTML = `<i class="fa-solid fa-right-to-bracket"></i> Login`;
                authLink.href = "login.html";
                logoutBtn.style.display = "none";
            }
        }
    }

    syncSidebarAuthUI();

    if (logoutBtn && logoutBtn.getAttribute("data-mm-logout-bound") !== "true") {
        logoutBtn.setAttribute("data-mm-logout-bound", "true");
        logoutBtn.addEventListener("click", function (e) {
            e.preventDefault();
            localStorage.removeItem("isUserLoggedIn");
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("isAdminLoggedIn");
            localStorage.removeItem("currentUser");
            syncSidebarAuthUI();
            window.location.replace("login.html");
        });
    }

    window.addEventListener("storage", function (e) {
        if (!e.key || e.key === "currentUser" || e.key === "isUserLoggedIn") {
            syncSidebarAuthUI();
        }
    });
});