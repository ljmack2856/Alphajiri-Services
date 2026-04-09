

document.addEventListener("DOMContentLoaded", () => {

  // --------------------------------------------------------------
  // MOBILE MENU
  // --------------------------------------------------------------
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks   = document.querySelector(".nav-links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("active");
      menuToggle.setAttribute("aria-expanded", isOpen);
    });

    navLinks.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", false);
      });
    });
  }

  // --------------------------------------------------------------
  // THEME TOGGLE (light / dark)
  // --------------------------------------------------------------
  const themeToggle = document.querySelector(".theme-toggle");
  const root        = document.documentElement;

  if (themeToggle) {
    const savedTheme      = localStorage.getItem("theme");
    const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    if (savedTheme)           root.setAttribute("data-theme", savedTheme);
    else if (systemPrefersDark) root.setAttribute("data-theme", "dark");

    const isDarkOnLoad = root.getAttribute("data-theme") === "dark";
   themeToggle.querySelector('.toggle-icon').textContent  = isDarkOnLoad ? "☀️" : "🌙";
   themeToggle.querySelector('.toggle-label').textContent = isDarkOnLoad ? "light mode" : "dark mode";
    themeToggle.addEventListener("click", () => {
      const isDark = root.getAttribute("data-theme") === "dark";
      root.setAttribute("data-theme", isDark ? "light" : "dark");
      localStorage.setItem("theme", isDark ? "light" : "dark");
      themeToggle.querySelector('.toggle-icon').textContent  = isDark ? "🌙" : "☀️";
      themeToggle.querySelector('.toggle-label').textContent = isDark ? "dark mode" : "light mode";
    });
  }

  // --------------------------------------------------------------
  // HERO SLIDER (index.html only)
  // --------------------------------------------------------------
  const slides = document.querySelectorAll(".slide");
  if (slides.length) {
    let currentSlide = 0;
    setInterval(() => {
      slides[currentSlide].classList.remove("active");
      currentSlide = (currentSlide + 1) % slides.length;
      slides[currentSlide].classList.add("active");
    }, 5000);
  }
// CTA Image Slider (right-to-left)
const ctaSlides = document.querySelectorAll('.cta-slide');
if (ctaSlides.length) {
  let ctaCurrent = 0;
  setInterval(() => {
    ctaSlides[ctaCurrent].classList.add('exit');
    ctaSlides[ctaCurrent].classList.remove('active');
    setTimeout(() => ctaSlides[ctaCurrent].classList.remove('exit'), 800);
    ctaCurrent = (ctaCurrent + 1) % ctaSlides.length;
    ctaSlides[ctaCurrent].classList.add('active');
  }, 4000);
}
  // --------------------------------------------------------------
  // STATS COUNTER ANIMATION (index.html only)
  // --------------------------------------------------------------
  const stats = document.querySelectorAll(".stat-number");
  stats.forEach(stat => {
    const target = +stat.dataset.target;
    let count = 0;
    const animate = () => {
      count += Math.ceil(target / 60);
      if (count >= target) {
        stat.textContent = target + "+";
      } else {
        stat.textContent = count;
        requestAnimationFrame(animate);
      }
    };
    animate();
  });

  // --------------------------------------------------------------
  // LOCATION FORM + GEOLOCATION (results.html)
  // --------------------------------------------------------------
  const locationForm  = document.getElementById("locationForm");
  const detectBtn     = document.getElementById("detectLocation");
  const locationInput = document.getElementById("locationInput");
  const params        = new URLSearchParams(window.location.search);
  const category      = params.get("category");

  if (locationForm) {
    locationForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const location = locationInput.value;
      window.location.href = `results.html?category=${category}&location=${location}`;
    });
  }

  if (detectBtn) {
    detectBtn.addEventListener("click", () => {
      if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
      }
      detectBtn.textContent = "Detecting...";
      navigator.geolocation.getCurrentPosition(
        (position) => {
          locationInput.value = `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`;
          detectBtn.textContent = "📍 Use My Location";
        },
        () => {
          alert("Unable to retrieve your location.");
          detectBtn.textContent = "📍 Use My Location";
        }
      );
    });
  }

  // --------------------------------------------------------------
  // CATEGORY TITLE (results.html)
  // --------------------------------------------------------------
  const categoryTitle = document.getElementById("categoryTitle");
  if (category && categoryTitle) {
    categoryTitle.textContent = category.replace("-", " ").toUpperCase();
  }

  // --------------------------------------------------------------
  // PROVIDER SEARCH & FILTER (results.html / browse page)
  // --------------------------------------------------------------
  const searchInput    = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const locationFilter = document.getElementById("locationFilter");
  const cards          = document.querySelectorAll(".pro-card");

  if (searchInput && categoryFilter && locationFilter) {
    function filterProviders() {
      const searchValue   = searchInput.value.toLowerCase();
      const categoryValue = categoryFilter.value;
      const locationValue = locationFilter.value;

      cards.forEach(card => {
        const name         = (card.dataset.name     || "").toLowerCase();
        const cardCategory = (card.dataset.category || "");
        const cardLocation = (card.dataset.location || "");

        const matchesSearch   = name.includes(searchValue);
        const matchesCategory = categoryValue === "" || cardCategory === categoryValue;
        const matchesLocation = locationValue === "" || cardLocation === locationValue;

        card.style.display = (matchesSearch && matchesCategory && matchesLocation)
          ? "block" : "none";
      });
    }

    searchInput.addEventListener("input",    filterProviders);
    categoryFilter.addEventListener("change", filterProviders);
    locationFilter.addEventListener("change", filterProviders);
  }
// Star picker
const stars = document.querySelectorAll('.pick-star');
const feedback = document.getElementById('ratingFeedback');
const submitBtn = document.getElementById('submitRating');
const messages = ['', 'Poor 😞', 'Fair 😐', 'Good 🙂', 'Great 😊', 'Excellent! 🌟'];
let selectedRating = 0;

stars.forEach(star => {
  star.addEventListener('mouseover', () => {
    stars.forEach(s => s.classList.toggle('active', s.dataset.val <= star.dataset.val));
  });
  star.addEventListener('click', () => {
    selectedRating = star.dataset.val;
    feedback.textContent = messages[selectedRating];
  });
});

document.querySelector('.star-picker')?.addEventListener('mouseleave', () => {
  stars.forEach(s => s.classList.toggle('active', s.dataset.val <= selectedRating));
});

submitBtn?.addEventListener('click', () => {
  if (!selectedRating) { feedback.textContent = 'Please select a star rating first.'; return; }
  submitBtn.textContent = 'Thank you! ✓';
  submitBtn.disabled = true;
  feedback.textContent = `You rated us ${selectedRating}/5 — we appreciate your feedback!`;
});
}); // end DOMContentLoaded