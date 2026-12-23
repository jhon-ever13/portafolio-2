/* ==========================================================================
   JHON.DEV — INTERACTIVIDAD DEL PORTAFOLIO PROFESIONAL V2
   ========================================================================== */

(function () {
	'use strict';

	const THEME_COLORS = {
		dark: '#09090b',
		light: '#f8fafc'
	};

	const TOAST_DURATION_MS = 3200;
	const MAX_TOASTS = 3;
	const FOCUSABLE_SELECTOR =
		'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

	let closeMobileNavDrawer = null;

	function matchesMedia(query) {
		return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
	}

	function syncBodyScrollLock() {
		const hasActiveModal = Boolean(document.querySelector('.modal-overlay.active'));
		document.documentElement.style.overflow = hasActiveModal ? 'hidden' : '';
	}

	function isElementFocusable(el) {
		if (!el || !el.isConnected) return false;
		const style = window.getComputedStyle(el);
		return style.display !== 'none' && style.visibility !== 'hidden' && el.getClientRects().length > 0;
	}

	function restoreFocusSafely(primaryEl, fallbackEl) {
		if (isElementFocusable(primaryEl) && typeof primaryEl.focus === 'function') {
			primaryEl.focus();
		} else if (isElementFocusable(fallbackEl) && typeof fallbackEl.focus === 'function') {
			fallbackEl.focus();
		}
	}

	function trapFocusInModal(e, modalEl) {
		if (e.key !== 'Tab') return;
		const focusables = Array.from(modalEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter(isElementFocusable);
		if (!focusables.length) return;
		const first = focusables[0];
		const last = focusables[focusables.length - 1];
		if (e.shiftKey && (document.activeElement === first || !modalEl.contains(document.activeElement))) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && (document.activeElement === last || !modalEl.contains(document.activeElement))) {
			e.preventDefault();
			first.focus();
		}
	}

	/* ----------------------------------------------------------------------
	   Toast Notifications (XSS-Safe)
	   ---------------------------------------------------------------------- */
	function showToast(message, type = 'info') {
		const container = document.getElementById('toastContainer');
		if (!container || !message) return;

		const allowedTypes = ['success', 'info', 'error'];
		const safeType = allowedTypes.includes(type) ? type : 'info';

		while (container.children.length >= MAX_TOASTS) {
			container.firstElementChild.remove();
		}

		const toast = document.createElement('div');
		toast.className = `toast toast-${safeType}`;
		toast.setAttribute('role', safeType === 'error' ? 'alert' : 'status');

		const textEl = document.createElement('span');
		textEl.className = 'toast-message';
		textEl.textContent = String(message);
		toast.appendChild(textEl);
		container.appendChild(toast);

		window.requestAnimationFrame(() => {
			toast.classList.add('show');
		});

		let removed = false;
		const dismiss = () => {
			if (removed) return;
			removed = true;
			toast.classList.remove('show');
			window.setTimeout(() => {
				if (toast.parentNode) toast.remove();
			}, 260);
		};

		const timerId = window.setTimeout(dismiss, TOAST_DURATION_MS);
		toast.addEventListener('click', () => {
			window.clearTimeout(timerId);
			dismiss();
		});
	}

	window.showToast = showToast;

	document.addEventListener('DOMContentLoaded', () => {
		initTheme();
		initDynamicYear();
		initMobileMenu();
		initScrollEffects();
		initCursorSpotlight();
		initCardGlow();
		initSubtleParticles();
		initHeroTyping();
		initScrollReveal();
		initProjectFilters();
		initProjectModal();
		initCvModal();
		initGitHubActivity();
		initContactForm();
		initCopyActions();
	});

	/* ----------------------------------------------------------------------
	   1. Theme Persistence + Dynamic theme-color Meta
	   ---------------------------------------------------------------------- */
	function initTheme() {
		const themeToggle = document.getElementById('themeToggle');
		const themeColorMeta = document.getElementById('themeColorMeta');

		function applyTheme(isLight) {
			document.body.classList.toggle('light', isLight);
			if (themeColorMeta) {
				themeColorMeta.setAttribute('content', isLight ? THEME_COLORS.light : THEME_COLORS.dark);
			}
			if (themeToggle) {
				themeToggle.setAttribute('aria-pressed', String(isLight));
				themeToggle.setAttribute('aria-label', isLight ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
			}
		}

		let savedTheme = null;
		try {
			savedTheme = localStorage.getItem('theme');
		} catch {
			savedTheme = null;
		}
		applyTheme(savedTheme === 'light');

		if (!themeToggle) return;
		themeToggle.addEventListener('click', () => {
			const isLight = !document.body.classList.contains('light');
			applyTheme(isLight);
			try {
				localStorage.setItem('theme', isLight ? 'light' : 'dark');
			} catch {
				// ignore private mode storage restriction
			}
		});
	}

	/* ----------------------------------------------------------------------
	   2. Dynamic Copyright Year
	   ---------------------------------------------------------------------- */
	function initDynamicYear() {
		const yearEl = document.getElementById('year');
		if (yearEl) yearEl.textContent = String(new Date().getFullYear());
	}

	/* ----------------------------------------------------------------------
	   3. Mobile Navigation Drawer
	   ---------------------------------------------------------------------- */
	function initMobileMenu() {
		const btn = document.getElementById('mobileMenuBtn');
		const drawer = document.getElementById('mobileNav');
		const backdrop = document.getElementById('mobileNavBackdrop');
		const mobileCvBtn = document.getElementById('openCvBtnMobile');
		if (!btn || !drawer) return;

		function setDrawerState(isOpen) {
			drawer.classList.toggle('open', isOpen);
			if (backdrop) {
				backdrop.classList.toggle('open', isOpen);
				backdrop.setAttribute('aria-hidden', String(!isOpen));
			}
			document.documentElement.classList.toggle('nav-open', isOpen);
			document.body.classList.toggle('nav-open', isOpen);
			btn.setAttribute('aria-expanded', String(isOpen));
			btn.setAttribute('aria-label', isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
		}

		function closeDrawer() {
			if (drawer.classList.contains('open')) setDrawerState(false);
		}

		closeMobileNavDrawer = closeDrawer;

		btn.addEventListener('click', () => setDrawerState(!drawer.classList.contains('open')));
		drawer.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeDrawer));
		if (mobileCvBtn) mobileCvBtn.addEventListener('click', closeDrawer);
		if (backdrop) backdrop.addEventListener('click', closeDrawer);

		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape' && drawer.classList.contains('open')) {
				closeDrawer();
				btn.focus();
			}
		});

		window.addEventListener(
			'resize',
			() => {
				if (window.innerWidth > 768 && drawer.classList.contains('open')) closeDrawer();
			},
			{ passive: true }
		);
	}

	/* ----------------------------------------------------------------------
	   4. Scroll Progress Bar, Back-to-Top & Dual Scroll Spy
	   ---------------------------------------------------------------------- */
	function initScrollEffects() {
		const progressBar = document.getElementById('scrollProgress');
		const backToTop = document.getElementById('backToTop');
		const header = document.querySelector('.site-header');
		const navLinks = Array.from(document.querySelectorAll('.nav-desktop .nav-link, .mobile-nav .nav-link'));
		const sections = Array.from(document.querySelectorAll('main section[id]'));

		if (backToTop) {
			backToTop.addEventListener('click', () => {
				window.scrollTo({
					top: 0,
					behavior: matchesMedia('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth'
				});
			});
		}

		let ticking = false;

		function updateOnScroll() {
			const scrollTop = window.scrollY || window.pageYOffset || 0;
			const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
			const scrollHeight = document.documentElement.scrollHeight;
			const docHeight = scrollHeight - viewportHeight;
			const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

			if (progressBar) progressBar.style.width = `${progress}%`;
			if (backToTop) backToTop.classList.toggle('visible', scrollTop > 420);

			if (sections.length) {
				const headerHeight = header ? header.offsetHeight : 72;
				const triggerPoint = scrollTop + headerHeight + 80;
				const isNearBottom = docHeight > 0 && scrollTop + viewportHeight >= scrollHeight - 40;

				let activeId = sections[0].id || 'inicio';
				if (isNearBottom) {
					activeId = sections[sections.length - 1].id;
				} else if (scrollTop >= 24) {
					for (const section of sections) {
						const sectionTop = section.getBoundingClientRect().top + scrollTop;
						if (sectionTop <= triggerPoint) activeId = section.id;
					}
				}

				navLinks.forEach((link) => {
					const isMatch = link.getAttribute('href') === `#${activeId}`;
					link.classList.toggle('active', isMatch);
					if (isMatch) link.setAttribute('aria-current', 'page');
					else link.removeAttribute('aria-current');
				});
			}

			ticking = false;
		}

		const requestUpdate = () => {
			if (!ticking) {
				window.requestAnimationFrame(updateOnScroll);
				ticking = true;
			}
		};

		window.addEventListener('scroll', requestUpdate, { passive: true });
		window.addEventListener('resize', requestUpdate, { passive: true });
		updateOnScroll();
	}

	/* ----------------------------------------------------------------------
	   5. Cursor Spotlight & Subtle Card Illumination (.glow-card)
	   ---------------------------------------------------------------------- */
	function initCursorSpotlight() {
		const spotlight = document.getElementById('cursorSpotlight');
		if (!spotlight) return;
		if (matchesMedia('(prefers-reduced-motion: reduce)') || !matchesMedia('(hover: hover) and (pointer: fine)')) {
			return;
		}

		let frameId = null;
		let latestX = 0;
		let latestY = 0;

		document.addEventListener(
			'mousemove',
			(e) => {
				latestX = e.clientX;
				latestY = e.clientY;
				spotlight.style.opacity = '1';
				if (frameId === null) {
					frameId = window.requestAnimationFrame(() => {
						spotlight.style.setProperty('--mouse-x', `${latestX}px`);
						spotlight.style.setProperty('--mouse-y', `${latestY}px`);
						frameId = null;
					});
				}
			},
			{ passive: true }
		);

		document.documentElement.addEventListener('mouseleave', () => {
			spotlight.style.opacity = '0';
		});
	}

	function initCardGlow() {
		if (matchesMedia('(prefers-reduced-motion: reduce)') || !matchesMedia('(hover: hover) and (pointer: fine)')) {
			return;
		}

		document.querySelectorAll('.glow-card').forEach((card) => {
			card.addEventListener(
				'mousemove',
				(e) => {
					const rect = card.getBoundingClientRect();
					card.style.setProperty('--card-x', `${e.clientX - rect.left}px`);
					card.style.setProperty('--card-y', `${e.clientY - rect.top}px`);
				},
				{ passive: true }
			);
		});
	}

	/* ----------------------------------------------------------------------
	   6. Ultra-Subtle Ambient Background Particles
	   ---------------------------------------------------------------------- */
	function initSubtleParticles() {
		const canvas = document.getElementById('bgParticles');
		if (!canvas || matchesMedia('(prefers-reduced-motion: reduce)')) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		let width = 0;
		let height = 0;
		let particles = [];
		const count = window.innerWidth < 768 ? 16 : 28;

		function resize() {
			width = canvas.width = window.innerWidth;
			height = canvas.height = window.innerHeight;
		}

		function seed() {
			particles = Array.from({ length: count }, () => ({
				x: Math.random() * width,
				y: Math.random() * height,
				r: Math.random() * 1.4 + 0.6,
				vx: (Math.random() - 0.5) * 0.22,
				vy: (Math.random() - 0.5) * 0.22,
				alpha: Math.random() * 0.32 + 0.12
			}));
		}

		function frame() {
			ctx.clearRect(0, 0, width, height);
			const isLight = document.body.classList.contains('light');
			const rgb = isLight ? '79, 70, 229' : '167, 139, 250';

			for (const p of particles) {
				p.x += p.vx;
				p.y += p.vy;
				if (p.x < 0) p.x = width;
				if (p.x > width) p.x = 0;
				if (p.y < 0) p.y = height;
				if (p.y > height) p.y = 0;

				ctx.beginPath();
				ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
				ctx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
				ctx.fill();
			}

			window.requestAnimationFrame(frame);
		}

		resize();
		seed();
		window.addEventListener('resize', resize, { passive: true });
		window.requestAnimationFrame(frame);
	}

	/* ----------------------------------------------------------------------
	   7. Subtle Hero Code Typing Effect
	   ---------------------------------------------------------------------- */
	function initHeroTyping() {
		const target = document.getElementById('heroTypedText');
		if (!target || matchesMedia('(prefers-reduced-motion: reduce)')) return;

		const phrases = [
			'publigo.jhoncode.online',
			'Monolito Modular UNSCH',
			'Cremoso POS (.NET + MySQL)',
			'NLP Multilingüe con BERT'
		];

		let phraseIdx = 0;
		let charIdx = phrases[0].length;
		let deleting = false;

		function tick() {
			const current = phrases[phraseIdx];
			if (!deleting) {
				charIdx++;
				target.textContent = current.slice(0, charIdx);
				if (charIdx >= current.length) {
					deleting = true;
					window.setTimeout(tick, 2400);
					return;
				}
				window.setTimeout(tick, 58);
			} else {
				charIdx--;
				target.textContent = current.slice(0, charIdx);
				if (charIdx <= 0) {
					deleting = false;
					phraseIdx = (phraseIdx + 1) % phrases.length;
					window.setTimeout(tick, 320);
					return;
				}
				window.setTimeout(tick, 32);
			}
		}

		window.setTimeout(() => {
			deleting = true;
			tick();
		}, 2600);
	}

	/* ----------------------------------------------------------------------
	   8. Scroll Reveal via IntersectionObserver
	   ---------------------------------------------------------------------- */
	function initScrollReveal() {
		const targets = document.querySelectorAll('.reveal');
		if (!targets.length) return;

		if (matchesMedia('(prefers-reduced-motion: reduce)') || !('IntersectionObserver' in window)) {
			targets.forEach((el) => el.classList.add('is-visible'));
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				entries.forEach((entry) => {
					if (entry.isIntersecting) {
						entry.target.classList.add('is-visible');
						observer.unobserve(entry.target);
					}
				});
			},
			{ threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
		);

		targets.forEach((el) => observer.observe(el));
	}

	/* ----------------------------------------------------------------------
	   9. Project Category Filtering + Top-3 Preview Toggle
	   ---------------------------------------------------------------------- */
	function initProjectFilters() {
		const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
		const cards = Array.from(document.querySelectorAll('.project-card'));
		const projectsCount = document.getElementById('projectsCount');
		const moreWrap = document.getElementById('projectsMoreWrap');
		const moreBtn = document.getElementById('toggleMoreProjects');
		const moreBtnText = document.getElementById('toggleMoreProjectsText');

		if (!filterBtns.length || !cards.length) return;

		const INITIAL_LIMIT = 3;
		const totalCount = cards.length;
		let currentFilter = 'all';
		let isExpanded = false;

		function renderProjects(revealVisible) {
			const matchingCards = cards.filter((card) => {
				const category = card.dataset.category || '';
				return currentFilter === 'all' || category === currentFilter;
			});

			const shouldClamp = currentFilter === 'all' && !isExpanded && matchingCards.length > INITIAL_LIMIT;
			const visibleLimit = shouldClamp ? INITIAL_LIMIT : matchingCards.length;
			const visibleSet = new Set(matchingCards.slice(0, visibleLimit));

			cards.forEach((card) => {
				const isVisible = visibleSet.has(card);
				card.classList.toggle('is-hidden', !isVisible);
				card.setAttribute('aria-hidden', String(!isVisible));
				if (isVisible && revealVisible) card.classList.add('is-visible');
			});

			if (projectsCount) {
				projectsCount.textContent =
					currentFilter === 'all'
						? `Mostrando ${visibleSet.size} de ${totalCount} proyectos`
						: `Mostrando ${visibleSet.size} de ${matchingCards.length} en esta categoría`;
			}

			if (moreWrap && moreBtn && moreBtnText) {
				const showToggle = currentFilter === 'all' && matchingCards.length > INITIAL_LIMIT;
				moreWrap.classList.toggle('is-hidden', !showToggle);
				moreBtn.setAttribute('aria-expanded', String(isExpanded));
				const remaining = matchingCards.length - INITIAL_LIMIT;
				moreBtnText.textContent = isExpanded
					? 'Mostrar solo los 3 principales'
					: `Ver todos los proyectos (+${remaining})`;
			}
		}

		function selectFilter(activeBtn, revealVisible) {
			currentFilter = activeBtn.dataset.filter || 'all';
			if (currentFilter === 'all') isExpanded = false;

			filterBtns.forEach((b) => {
				const isActive = b === activeBtn;
				b.classList.toggle('active', isActive);
				b.setAttribute('aria-selected', String(isActive));
			});

			renderProjects(revealVisible);
		}

		if (moreBtn) {
			moreBtn.addEventListener('click', () => {
				const wasExpanded = isExpanded;
				isExpanded = !isExpanded;
				renderProjects(true);
				if (wasExpanded) {
					const section = document.getElementById('proyectos');
					if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}
			});
		}

		renderProjects(false);

		filterBtns.forEach((btn, index) => {
			btn.addEventListener('click', () => selectFilter(btn, true));
			btn.addEventListener('keydown', (e) => {
				let nextIndex = null;
				if (e.key === 'ArrowRight') nextIndex = (index + 1) % filterBtns.length;
				else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + filterBtns.length) % filterBtns.length;
				else if (e.key === 'Home') nextIndex = 0;
				else if (e.key === 'End') nextIndex = filterBtns.length - 1;

				if (nextIndex !== null) {
					e.preventDefault();
					filterBtns[nextIndex].focus();
					selectFilter(filterBtns[nextIndex], true);
				}
			});
		});
	}

	/* ----------------------------------------------------------------------
	   10. Project Case-Study Modal (With Gallery, Evidence Links & Private Inquiry)
	   ---------------------------------------------------------------------- */
	function initProjectModal() {
		const modal = document.getElementById('projectModal');
		const closeBtn = document.getElementById('modalCloseBtn');
		const closeAction = document.getElementById('modalCloseAction');
		const contactAction = document.getElementById('modalContactAction');

		const modalImg = document.getElementById('modalImg');
		const modalCaptionBadge = document.getElementById('modalCaptionBadge');
		const modalGallery = document.getElementById('modalGallery');
		const modalStatus = document.getElementById('modalStatus');
		const modalMeta = document.getElementById('modalMeta');
		const modalTags = document.getElementById('modalTags');
		const modalTitle = document.getElementById('modalTitle');
		const modalDesc = document.getElementById('modalDesc');
		const modalFeatures = document.getElementById('modalFeatures');
		const modalExternalLinks = document.getElementById('modalExternalLinks');

		if (!modal) return;

		const modalDialog = modal.querySelector('.modal-dialog');
		let lastTrigger = null;
		let activeProjectTitle = '';

		const projectCatalog = {
			publigoo: {
				title: 'PubliGoo — Plataforma Web en Producción',
				status: 'En producción · Cloudflare Edge',
				meta: '2026 · React + Hono + Cloudflare D1',
				caption: 'Desplegado en publigo.jhoncode.online',
				gallery: [
					{ src: 'img/proyecto_publigoo.jpg', label: 'Vista principal de PubliGoo (ilustrativa)' }
				],
				tags: ['React', 'TypeScript', 'Hono', 'Cloudflare Workers', 'Cloudflare D1', 'R2'],
				desc: 'Plataforma web funcional desplegada en producción sobre la red global de Cloudflare. Conecta un frontend interactivo en React con una API ligera y tipada en Hono respaldada por base de datos relacional Cloudflare D1.',
				features: [
					'Despliegue real y verificable en publigo.jhoncode.online sobre Cloudflare Workers.',
					'API REST construida con Hono y TypeScript con validación de datos y respuestas rápidas en el edge.',
					'Persistencia estructurada con Cloudflare D1 (SQLite serverless) para publicaciones y categorías.',
					'Interfaz responsive enfocada en exploración rápida, filtros claros y experiencia fluida en móvil.',
					'Flujo de despliegue continuo gestionado en Cloudflare con configuración limpia y mantenible.'
				],
				links: [
					{ label: 'Ver demo en vivo', url: 'https://publigo.jhoncode.online/', icon: 'fas fa-arrow-up-right-from-square', primary: true },
					{ label: 'GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			},
			'matricula-unsch': {
				title: 'Sistema de Matrícula UNSCH — Monolito Modular en Cloudflare',
				status: 'Arquitectura · Cloudflare Workers',
				meta: '2025–2026 · Monolito Modular + TypeScript + D1',
				caption: 'Diagrama conceptual de arquitectura',
				gallery: [
					{ src: 'img/proyecto_matricula_unsch.jpg', label: 'Diagrama conceptual · Monolito Modular en Cloudflare' },
					{ src: 'img/ep-sistemas.jpg', label: 'Contexto académico — E.P. Ingeniería de Sistemas UNSCH' }
				],
				tags: ['Monolito Modular', 'Cloudflare Workers', 'Hono', 'TypeScript', 'D1 / KV', 'Playwright', 'k6'],
				desc: 'Propuesta de modernización para el sistema de matrícula universitaria en la UNSCH diseñada como un monolito modular desplegable en Cloudflare. Prioriza simplicidad operativa, consistencia en el control de vacantes y validación automatizada frente a complejidad innecesaria.',
				features: [
					'Arquitectura de monolito modular en Cloudflare Workers con Hono y TypeScript separando dominios (autenticación, oferta académica, vacantes y matrícula).',
					'Persistencia transaccional en Cloudflare D1 (SQLite) combinada con KV para cachés de lectura de catálogos y horarios.',
					'Protección de borde y enrutamiento nativo con Cloudflare (CDN, WAF y control de tráfico).',
					'Validación de flujos críticos mediante pruebas end-to-end en Playwright y escenarios de estrés con k6.',
					'Diseño pensado para costos controlados, despliegue rápido y facilidad de mantenimiento por un equipo universitario.'
				],
				links: [
					{ label: 'Ver repositorios en GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			},
			cremoso: {
				title: 'Cremoso POS — Gestión y Punto de Venta para Cafetería',
				status: 'Aplicación Desktop · C# / .NET',
				meta: '2025 · .NET + MySQL',
				caption: 'Vista de interfaz del sistema POS',
				gallery: [
					{ src: 'img/proyecto_cremoso.jpg', label: 'Panel POS y ventas de Cremoso' }
				],
				tags: ['C#', '.NET', 'MySQL', 'POS', 'Inventario'],
				desc: 'Sistema integral de punto de venta (POS) y gestión administrativa desarrollado en C# / .NET con base de datos relacional MySQL para agilizar pedidos en mostrador, controlar insumos y consolidar reportes diarios.',
				features: [
					'Registro ágil de órdenes en mostrador con cálculo automático de subtotales, cobros y comprobantes.',
					'Base de datos relacional en MySQL estructurada para catálogo de bebidas, precios, clientes y ventas.',
					'Control de inventario de insumos clave con seguimiento de consumo y alertas de stock.',
					'Resumen operativo de ventas diarias, ticket promedio y productos con mayor rotación.',
					'Demostración en video disponible bajo consulta para revisar el flujo completo de escritorio.'
				],
				links: [
					{ label: 'Código en GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			},
			'bert-depresion': {
				title: 'Investigación Multilingüe en Detección de Síntomas Depresivos (BERT)',
				status: 'Investigación Aplicada · NLP',
				meta: '2025–2026 · Python + PyTorch + Transformers',
				caption: 'Diagrama ilustrativo del pipeline experimental',
				gallery: [
					{ src: 'img/proyecto_bert_depresion.jpg', label: 'Diagrama ilustrativo del marco experimental' }
				],
				tags: ['Python', 'PyTorch', 'Transformers', 'mBERT', 'XLM-RoBERTa', 'BETO', 'Scikit-learn'],
				desc: 'Estudio experimental enfocado en evaluar la capacidad predictiva multilingüe y cross-lingual de modelos Transformer (mBERT, XLM-RoBERTa y BETO) para identificar patrones lingüísticos vinculados a síntomas depresivos comparando desempeño por idioma.',
				features: [
					'Comparación metodológica controlada entre arquitecturas multilingües (mBERT, XLM-RoBERTa) y monolingüe en español (BETO).',
					'Evaluación separada por idioma y pruebas de transferencia cross-lingual usando métricas reproducibles con Scikit-learn (F1, precisión, recall y matriz de confusión).',
					'Pipeline de entrenamiento y validación en Python con PyTorch y Hugging Face Transformers.',
					'Análisis de interpretabilidad mediante pesos de atención por token y representación de embeddings semánticos.',
					'Nota de transparencia: el diagrama visual es ilustrativo del pipeline experimental; los resultados detallados por idioma y cuadernos pueden compartirse previa consulta.'
				],
				links: [
					{ label: 'Repositorios en GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			},
			'windows-net': {
				title: 'Personalización Avanzada de Windows con .NET',
				status: 'Desktop Engineering · C# / WPF',
				meta: '2025 · C# + WPF + Win32 / DWM',
				caption: 'Vista de interfaz de escritorio',
				gallery: [
					{ src: 'img/proyecto_windows_net.jpg', label: 'Estudio de personalización de Windows en .NET' }
				],
				tags: ['C#', '.NET', 'WPF', 'Win32 API', 'Fluent Design'],
				desc: 'Utilidad nativa de escritorio para Windows desarrollada con C#, WPF y llamadas a Win32/DWM para centralizar la personalización del entorno (temas, barra translúcida Acrylic/Mica, widgets ligeros y perfiles visuales).',
				features: [
					'Integración con APIs nativas de Windows (DWM / Win32) desde C# / .NET para efectos Acrylic y Mica.',
					'Gestión de perfiles visuales y paletas de acento con aplicación inmediata y restauración segura.',
					'Widgets ligeros de monitoreo de recursos del sistema diseñados con bajo consumo de memoria.',
					'Ajustes prácticos del shell y entorno de trabajo bajo lineamientos visuales Fluent Design.',
					'Demostración en video disponible bajo consulta para ver los efectos en tiempo real en Windows.'
				],
				links: [
					{ label: 'Código en GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			},
			jhonote: {
				title: 'JhoNote — Dashboard Interactivo de Notas',
				status: 'Aplicación Web · React',
				meta: '2026 · React + JavaScript',
				caption: 'Captura real de la interfaz',
				gallery: [
					{ src: 'img/proyecto2.png', label: 'Captura real del dashboard de JhoNote' }
				],
				tags: ['React', 'JavaScript', 'CSS3', 'Productividad'],
				desc: 'Aplicación web en React y JavaScript pensada para organización académica y seguimiento de entregas, con métricas de progreso, calendario mensual y sistema de notas fijadas.',
				features: [
					'Panel de estadísticas con resumen de notas totales, completadas, pendientes y próximas a vencer.',
					'Calendario mensual interactivo para visualizar entregas y exámenes de forma clara.',
					'Sección de notas fijadas y acciones rápidas para priorizar actividades académicas.',
					'Interfaz limpia orientada a lectura cómoda y persistencia ligera en navegador.'
				],
				links: [
					{ label: 'Código en GitHub', url: 'https://github.com/jhon-ever13', icon: 'fab fa-github', primary: false }
				]
			}
		};

		function setActiveGallerySlide(slide) {
			if (!slide || !modalImg) return;
			modalImg.src = slide.src;
			modalImg.alt = slide.label || activeProjectTitle;
			if (modalCaptionBadge) {
				modalCaptionBadge.textContent = slide.label || '';
			}
		}

		function openModal(projectId, triggerEl) {
			const data = projectCatalog[projectId];
			if (!data) return;

			if (typeof closeMobileNavDrawer === 'function') closeMobileNavDrawer();

			lastTrigger = triggerEl || null;
			activeProjectTitle = data.title;

			const gallery = Array.isArray(data.gallery) && data.gallery.length
				? data.gallery
				: [{ src: data.image || '', label: data.caption || '' }];

			setActiveGallerySlide(gallery[0]);

			if (modalGallery) {
				modalGallery.textContent = '';
				if (gallery.length > 1) {
					gallery.forEach((slide, idx) => {
						const thumbBtn = document.createElement('button');
						thumbBtn.type = 'button';
						thumbBtn.className = `modal-thumb-btn${idx === 0 ? ' active' : ''}`;
						thumbBtn.setAttribute('aria-label', `Ver imagen ${idx + 1}: ${slide.label}`);

						const img = document.createElement('img');
						img.src = slide.src;
						img.alt = '';
						thumbBtn.appendChild(img);

						thumbBtn.addEventListener('click', () => {
							setActiveGallerySlide(slide);
							modalGallery.querySelectorAll('.modal-thumb-btn').forEach((b) => b.classList.remove('active'));
							thumbBtn.classList.add('active');
						});

						modalGallery.appendChild(thumbBtn);
					});
				}
			}

			if (modalStatus) modalStatus.textContent = data.status;
			if (modalMeta) modalMeta.textContent = data.meta || '';
			if (modalTitle) modalTitle.textContent = data.title;
			if (modalDesc) modalDesc.textContent = data.desc;

			if (modalTags) {
				modalTags.textContent = '';
				data.tags.forEach((tagText) => {
					const tag = document.createElement('span');
					tag.className = 'tech-tag';
					tag.textContent = tagText;
					modalTags.appendChild(tag);
				});
			}

			if (modalFeatures) {
				modalFeatures.textContent = '';
				data.features.forEach((featureText) => {
					const li = document.createElement('li');
					const icon = document.createElement('i');
					icon.className = 'fas fa-check-circle';
					icon.setAttribute('aria-hidden', 'true');
					const span = document.createElement('span');
					span.textContent = featureText;
					li.appendChild(icon);
					li.appendChild(span);
					modalFeatures.appendChild(li);
				});
			}

			if (modalExternalLinks) {
				modalExternalLinks.textContent = '';
				(data.links || []).forEach((link) => {
					const a = document.createElement('a');
					a.href = link.url;
					a.target = '_blank';
					a.rel = 'noopener noreferrer';
					a.className = `btn btn-sm ${link.primary ? 'btn-primary' : 'btn-secondary'}`;
					const icon = document.createElement('i');
					icon.className = link.icon;
					icon.setAttribute('aria-hidden', 'true');
					const span = document.createElement('span');
					span.textContent = link.label;
					a.appendChild(icon);
					a.appendChild(span);
					modalExternalLinks.appendChild(a);
				});
			}

			modal.classList.add('active');
			modal.setAttribute('aria-hidden', 'false');
			if (modalDialog) modalDialog.scrollTop = 0;
			syncBodyScrollLock();

			if (closeBtn) closeBtn.focus();
		}

		function closeModal(options = {}) {
			const { restoreFocus = true } = options;
			if (!modal.classList.contains('active')) return;
			modal.classList.remove('active');
			modal.setAttribute('aria-hidden', 'true');
			syncBodyScrollLock();
			if (restoreFocus) restoreFocusSafely(lastTrigger, null);
		}

		document.querySelectorAll('.modal-trigger').forEach((trigger) => {
			trigger.addEventListener('click', (e) => {
				e.preventDefault();
				const projectId = trigger.dataset.project;
				if (projectId) openModal(projectId, trigger);
			});

			trigger.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					const projectId = trigger.dataset.project;
					if (projectId) openModal(projectId, trigger);
				}
			});
		});

		if (closeBtn) closeBtn.addEventListener('click', () => closeModal());
		if (closeAction) closeAction.addEventListener('click', () => closeModal());

		if (contactAction) {
			contactAction.addEventListener('click', () => {
				const titleCopy = activeProjectTitle;
				closeModal({ restoreFocus: false });

				const contactSection = document.getElementById('contacto');
				const nameInput = document.getElementById('contactName');
				const subjectInput = document.getElementById('contactSubject');
				const messageInput = document.getElementById('contactMessage');

				if (contactSection) {
					contactSection.scrollIntoView({
						behavior: matchesMedia('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth'
					});
				}

				if (subjectInput && titleCopy) {
					subjectInput.value = `Consulta sobre: ${titleCopy}`;
				}
				if (messageInput && titleCopy && !messageInput.value.trim()) {
					messageInput.value = `Hola Jhon, me gustaría consultar detalles técnicos o una demostración de "${titleCopy}".`;
				}

				window.setTimeout(() => {
					if (nameInput) nameInput.focus();
				}, 450);
			});
		}

		modal.addEventListener('click', (e) => {
			if (e.target === modal) closeModal();
		});

		document.addEventListener('keydown', (e) => {
			if (!modal.classList.contains('active')) return;
			if (e.key === 'Escape') closeModal();
			else trapFocusInModal(e, modal);
		});
	}

	/* ----------------------------------------------------------------------
	   11. Concise Printable CV Modal (#cvModal)
	   ---------------------------------------------------------------------- */
	function initCvModal() {
		const cvModal = document.getElementById('cvModal');
		if (!cvModal) return;

		const openTriggers = [
			document.getElementById('openCvBtn'),
			document.getElementById('openCvBtnMobile'),
			document.getElementById('heroCvBtn')
		].filter(Boolean);

		const closeBtn = document.getElementById('cvCloseBtn');
		const closeAction = document.getElementById('cvCloseAction');
		const printBtn = document.getElementById('printCvBtn');
		const mobileMenuBtn = document.getElementById('mobileMenuBtn');
		const cvDialog = cvModal.querySelector('.modal-dialog');

		let lastTrigger = null;

		function openCvModal(triggerEl) {
			if (typeof closeMobileNavDrawer === 'function') closeMobileNavDrawer();
			lastTrigger = triggerEl || null;
			cvModal.classList.add('active');
			cvModal.setAttribute('aria-hidden', 'false');
			if (cvDialog) cvDialog.scrollTop = 0;
			syncBodyScrollLock();
			if (closeBtn) closeBtn.focus();
		}

		function closeCvModal() {
			if (!cvModal.classList.contains('active')) return;
			cvModal.classList.remove('active');
			cvModal.setAttribute('aria-hidden', 'true');
			document.body.classList.remove('printing-cv');
			syncBodyScrollLock();
			restoreFocusSafely(lastTrigger, mobileMenuBtn);
		}

		openTriggers.forEach((trigger) => trigger.addEventListener('click', () => openCvModal(trigger)));
		if (closeBtn) closeBtn.addEventListener('click', closeCvModal);
		if (closeAction) closeAction.addEventListener('click', closeCvModal);

		if (printBtn) {
			printBtn.addEventListener('click', () => {
				let cleaned = false;
				let fallbackTimer = null;
				const printMql = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;

				const cleanupPrint = () => {
					if (cleaned) return;
					cleaned = true;
					document.body.classList.remove('printing-cv');
					window.removeEventListener('afterprint', cleanupPrint);
					if (printMql && typeof printMql.removeEventListener === 'function') {
						printMql.removeEventListener('change', onPrintMediaChange);
					}
					if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
				};

				const onPrintMediaChange = (ev) => {
					if (!ev.matches) cleanupPrint();
				};

				document.body.classList.add('printing-cv');
				window.addEventListener('afterprint', cleanupPrint, { once: true });
				if (printMql && typeof printMql.addEventListener === 'function') {
					printMql.addEventListener('change', onPrintMediaChange);
				}

				window.print();
				fallbackTimer = window.setTimeout(() => {
					if (!printMql || !printMql.matches) cleanupPrint();
				}, 2000);
			});
		}

		cvModal.addEventListener('click', (e) => {
			if (e.target === cvModal) closeCvModal();
		});

		document.addEventListener('keydown', (e) => {
			if (!cvModal.classList.contains('active')) return;
			if (e.key === 'Escape') closeCvModal();
			else trapFocusInModal(e, cvModal);
		});
	}

	/* ----------------------------------------------------------------------
	   12. Live GitHub Profile & Recent Repos (Graceful Offline Fallback)
	   ---------------------------------------------------------------------- */
	async function initGitHubActivity() {
		const reposCountEl = document.getElementById('ghRepos');
		const followersEl = document.getElementById('ghFollowers');
		const reposListEl = document.getElementById('githubReposList');
		if (!reposCountEl || !reposListEl) return;

		try {
			const [userRes, reposRes] = await Promise.all([
				fetch('https://api.github.com/users/jhon-ever13', { headers: { Accept: 'application/vnd.github+json' } }),
				fetch('https://api.github.com/users/jhon-ever13/repos?sort=updated&per_page=3', {
					headers: { Accept: 'application/vnd.github+json' }
				})
			]);

			if (userRes.ok) {
				const user = await userRes.json();
				if (typeof user.public_repos === 'number') reposCountEl.textContent = String(user.public_repos);
				if (typeof user.followers === 'number' && followersEl) followersEl.textContent = String(user.followers);
			}

			if (reposRes.ok) {
				const repos = await reposRes.json();
				if (Array.isArray(repos) && repos.length > 0) {
					reposListEl.textContent = '';
					repos.slice(0, 3).forEach((repo) => {
						const link = document.createElement('a');
						link.href = repo.html_url;
						link.target = '_blank';
						link.rel = 'noopener noreferrer';
						link.className = 'gh-repo-item';

						const info = document.createElement('div');
						const name = document.createElement('strong');
						name.textContent = repo.name;
						const desc = document.createElement('span');
						desc.textContent = repo.description || 'Repositorio público en GitHub';
						info.appendChild(name);
						info.appendChild(desc);

						const lang = document.createElement('span');
						lang.className = 'gh-repo-lang';
						lang.textContent = repo.language || 'Code';

						link.appendChild(info);
						link.appendChild(lang);
						reposListEl.appendChild(link);
					});
				}
			}
		} catch {
			// Keep static fallback silently when offline or rate-limited
		}
	}

	/* ----------------------------------------------------------------------
	   13. Private Professional Contact Form (Email Dispatch + Mailto Fallback)
	   ---------------------------------------------------------------------- */
	function initContactForm() {
		const form = document.getElementById('contactForm');
		const statusEl = document.getElementById('contactFormStatus');
		const submitBtn = document.getElementById('contactSubmitBtn');
		if (!form) return;

		form.addEventListener('submit', async (e) => {
			e.preventDefault();

			const name = document.getElementById('contactName')?.value.trim() || '';
			const email = document.getElementById('contactEmail')?.value.trim() || '';
			const subject = document.getElementById('contactSubject')?.value.trim() || '';
			const message = document.getElementById('contactMessage')?.value.trim() || '';
			if (!name || !email || !subject || !message) return;

			if (submitBtn) submitBtn.disabled = true;
			if (statusEl) {
				statusEl.className = 'form-status';
				statusEl.textContent = 'Enviando consulta privada...';
			}

			try {
				const res = await fetch('https://formsubmit.co/ajax/contacto@jhoncode.online', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						Accept: 'application/json'
					},
					body: JSON.stringify({
						name,
						email,
						_subject: `[Portafolio] ${subject}`,
						message
					})
				});

				if (!res.ok) throw new Error('HTTP ' + res.status);

				form.reset();
				if (statusEl) {
					statusEl.className = 'form-status success';
					statusEl.textContent = 'Consulta privada enviada correctamente a contacto@jhoncode.online.';
				}
				showToast('Consulta privada enviada con éxito', 'success');
			} catch {
				const body = encodeURIComponent(`Nombre: ${name}\nCorreo: ${email}\n\n${message}`);
				const mailtoUrl = `mailto:contacto@jhoncode.online?subject=${encodeURIComponent(subject)}&body=${body}`;
				if (statusEl) {
					statusEl.className = 'form-status';
					statusEl.textContent = 'Abriendo tu cliente de correo hacia contacto@jhoncode.online...';
				}
				showToast('Redirigiendo a tu cliente de correo privado', 'info');
				window.location.href = mailtoUrl;
			} finally {
				if (submitBtn) submitBtn.disabled = false;
			}
		});
	}

	/* ----------------------------------------------------------------------
	   14. Copy Professional Email & Portfolio URL Actions
	   ---------------------------------------------------------------------- */
	async function copyTextToClipboard(text) {
		if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
			try {
				await navigator.clipboard.writeText(text);
				return true;
			} catch {
				// fallback below
			}
		}

		try {
			const textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.setAttribute('readonly', '');
			textarea.style.position = 'fixed';
			textarea.style.top = '-9999px';
			document.body.appendChild(textarea);
			textarea.select();
			const ok = document.execCommand('copy');
			document.body.removeChild(textarea);
			return ok;
		} catch {
			return false;
		}
	}

	function initCopyActions() {
		const copyLinkBtn = document.getElementById('copyPortfolioLink');
		const copyEmailBtn = document.getElementById('copyEmailBtn');

		if (copyLinkBtn) {
			copyLinkBtn.addEventListener('click', async () => {
				const ok = await copyTextToClipboard(window.location.href);
				showToast(
					ok ? 'Enlace del portafolio copiado al portapapeles' : 'No se pudo copiar el enlace',
					ok ? 'success' : 'error'
				);
			});
		}

		if (copyEmailBtn) {
			copyEmailBtn.addEventListener('click', async () => {
				const ok = await copyTextToClipboard('contacto@jhoncode.online');
				showToast(
					ok ? 'Correo contacto@jhoncode.online copiado' : 'No se pudo copiar el correo',
					ok ? 'success' : 'error'
				);
			});
		}
	}
})();
