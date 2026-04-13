document.addEventListener('DOMContentLoaded', () => {

    // --- MOBILE MENU TOGGLE ---
    const mobileToggle = document.querySelector('.mobile-toggle');
    const navLinks = document.querySelector('.nav-links');
    const navAuth = document.querySelector('.nav-auth');
    const body = document.body;

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            const isActive = navLinks.classList.toggle('active');
            navAuth.classList.toggle('active');
            
            // Toggle menu icon
            const icon = mobileToggle.querySelector('i');
            icon.setAttribute('data-lucide', isActive ? 'x' : 'menu');
            lucide.createIcons();

            // Prevent scroll when menu is open
            body.style.overflow = isActive ? 'hidden' : '';
        });

        // Close menu when clicking a link
        const links = document.querySelectorAll('.nav-links a');
        links.forEach(link => {
            link.addEventListener('click', () => {
                navLinks.classList.remove('active');
                navAuth.classList.remove('active');
                body.style.overflow = '';
                mobileToggle.querySelector('i').setAttribute('data-lucide', 'menu');
                lucide.createIcons();
            });
        });
    }
    
    // --- REVEAL ON SCROLL ---
    const revealElements = document.querySelectorAll('.reveal');
    
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, { threshold: 0.1 });

    revealElements.forEach(el => revealObserver.observe(el));


    // --- CAROUSEL NAVIGATION ---
    const carouselBtns = document.querySelectorAll('.carousel-btn');
    
    carouselBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const trackId = btn.getAttribute('data-carousel');
            const track = document.getElementById(trackId);
            const isNext = btn.classList.contains('next');
            const scrollAmount = track.clientWidth > 768 ? 350 : track.clientWidth;
            
            track.scrollBy({
                left: isNext ? scrollAmount : -scrollAmount,
                behavior: 'smooth'
            });
        });
    });


    // --- AI DEMO SIMULATION (DISABLED BY REQUEST) ---
    /* 
    const analyzeBtn = document.getElementById('analyze-btn');
    // Functionality removed for current version
    if (analyzeBtn) {
        analyzeBtn.addEventListener('click', () => {
            console.log('Módulo en desarrollo');
        });
    }
    */


    // --- NAVBAR SCROLL EFFECT ---
    window.addEventListener('scroll', () => {
        const navbar = document.querySelector('.navbar');
        if (window.scrollY > 50) {
            navbar.style.height = '70px';
            navbar.style.boxShadow = 'var(--shadow-md)';
        } else {
            navbar.style.height = 'var(--header-height)';
            navbar.style.boxShadow = 'none';
        }
    });

    // --- SESSION MANAGEMENT ---
    const checkSession = () => {
        const session = JSON.parse(sessionStorage.getItem('ecoruta_session'));
        const authContainer = document.getElementById('header-auth');
        const heroCta = document.getElementById('hero-cta');

        if (session && session.isLoggedIn) {
            // Update Navbar
            if (authContainer) {
                authContainer.innerHTML = `
                    <div class="user-profile">
                        <span class="user-name">Hola, <strong>${session.name.split(' ')[0]}</strong></span>
                        <button id="logout-btn" class="btn-text" style="color: #DC2626; cursor: pointer;">Cerrar sesión</button>
                    </div>
                `;
                
                document.getElementById('logout-btn').addEventListener('click', () => {
                    sessionStorage.removeItem('ecoruta_session');
                    window.location.reload();
                });
            }

            // Update Hero CTA
            if (heroCta) {
                heroCta.textContent = 'Ir a mi Dashboard';
                heroCta.href = '#'; // Or dashboard.html
            }
        }
    };

    checkSession();

});
