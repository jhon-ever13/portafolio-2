/* ==========================================================================
   SOYJHON — INTERACTIVIDAD DEL PORTAFOLIO PROFESIONAL
   ========================================================================== */

(function () {
	'use strict';

	const THEME_COLORS = {
		dark: '#09090b',
		light: '#f8fafc'
	};

	const MAX_TOASTS = 3;
	const TOAST_DURATION_MS = 3200;

	let closeMobileNavDrawer = null;

	/* ----------------------------------------------------------------------
	   Utility Helpers
	   ---------------------------------------------------------------------- */
	function readStorage(key) {
		try {
			return window.localStorage.getItem(key);
		} catch {
			return null;
		}
	}

	function writeStorage(key, value) {
		try {
			window.localStorage.setItem(key, value);
		} catch {
			// Ignore storage errors in restricted browsing contexts
		}
	}

	function matchesMedia(query) {
		return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
	}

	function isElementVisible(el) {
		if (!el || typeof el.getClientRects !== 'function') return false;
		const style = window.getComputedStyle(el);
		if (style.display === 'none' || style.visibility === 'hidden') return false;
		return el.getClientRects().length > 0;
	}

	function restoreFocusSafely(triggerEl, fallbackEl) {
		if (triggerEl && typeof triggerEl.focus === 'function' && isElementVisible(triggerEl)) {
			triggerEl.focus();
			return;
		}
		if (fallbackEl && typeof fallbackEl.focus === 'function' && isElementVisible(fallbackEl)) {
			fallbackEl.focus();
		}
	}

	function syncBodyScrollLock() {
		const hasActiveModal = Boolean(document.querySelector('.modal-overlay.active'));
		document.documentElement.style.overflow = hasActiveModal ? 'hidden' : '';
	}

	function trapFocusInModal(e, modalEl) {
		if (e.key !== 'Tab' || !modalEl.classList.contains('active')) return;

		const dialog = modalEl.querySelector('.modal-dialog') || modalEl;
		const focusable = Array.from(
			dialog.querySelectorAll(
				'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
			)
		).filter(isElementVisible);

		if (!focusable.length) return;

		const first = focusable[0];
		const last = focusable[focusable.length - 1];

		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}

	/* ----------------------------------------------------------------------
	   Toast Notifications (Exposed Globally as window.showToast)
	   ---------------------------------------------------------------------- */
	function showToast(message, type = 'info') {
		const container = document.getElementById('toastContainer');
		if (!container || !message) return;

		const safeType = type === 'success' || type === 'error' || type === 'info' ? type : 'info';

		while (container.children.length >= MAX_TOASTS) {
			container.firstElementChild.remove();
		}

		const toast = document.createElement('div');
		toast.className = `toast toast-${safeType}`;
		toast.setAttribute('role', safeType === 'error' ? 'alert' : 'status');

		const icon = document.createElement('i');
		icon.className =
			safeType === 'success'
				? 'fas fa-circle-check'
				: safeType === 'error'
					? 'fas fa-circle-exclamation'
					: 'fas fa-circle-info';
		icon.setAttribute('aria-hidden', 'true');

		const textNode = document.createElement('span');
		textNode.textContent = String(message);

		toast.appendChild(icon);
		toast.appendChild(textNode);
		container.appendChild(toast);

		let dismissed = false;
		const dismiss = () => {
			if (dismissed) return;
			dismissed = true;
			toast.classList.remove('show');
			window.setTimeout(() => {
				if (toast.parentNode) {
					toast.remove();
				}
			}, 260);
		};

		toast.addEventListener('click', dismiss);

		window.requestAnimationFrame(() => {
			toast.classList.add('show');
		});

		window.setTimeout(dismiss, TOAST_DURATION_MS);
	}

	window.showToast = showToast;

	/* ----------------------------------------------------------------------
	   Bootstrap
	   ---------------------------------------------------------------------- */
	function initPortfolio() {
		initTheme();
		initDynamicYear();
		initMobileMenu();
		initScrollEffects();
		initCursorSpotlight();
		initScrollReveal();
		initProjectFilters();
		initProjectModal();
		initCvModal();
		initCopyPortfolioLink();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', initPortfolio);
	} else {
		initPortfolio();
	}

	/* ----------------------------------------------------------------------
	   1. Theme Persistence + Dynamic Mobile Status Bar Theme Color
	   ---------------------------------------------------------------------- */
	function initTheme() {
		const themeToggle = document.getElementById('themeToggle');
		const themeColorMeta = document.getElementById('themeColorMeta');

		function applyTheme(theme) {
			const isLight = theme === 'light';
			document.body.classList.toggle('light', isLight);

			if (themeColorMeta) {
				themeColorMeta.setAttribute('content', isLight ? THEME_COLORS.light : THEME_COLORS.dark);
			}

			if (themeToggle) {
				themeToggle.setAttribute('aria-pressed', String(isLight));
			}
		}

		const savedTheme = readStorage('theme');
		applyTheme(savedTheme === 'light' ? 'light' : 'dark');

		if (!themeToggle) return;

		themeToggle.addEventListener('click', () => {
			const nextTheme = document.body.classList.contains('light') ? 'dark' : 'light';
			applyTheme(nextTheme);
			writeStorage('theme', nextTheme);
		});
	}

	/* ----------------------------------------------------------------------
	   2. Dynamic Copyright Year
	   ---------------------------------------------------------------------- */
	function initDynamicYear() {
		const yearEl = document.getElementById('year');
		if (yearEl) {
			yearEl.textContent = String(new Date().getFullYear());
		}
	}

	/* ----------------------------------------------------------------------
	   3. Mobile Navigation Drawer + Backdrop + Scroll Lock
	   ---------------------------------------------------------------------- */
	function initMobileMenu() {
		const btn = document.getElementById('mobileMenuBtn');
		const drawer = document.getElementById('mobileNav');
		const backdrop = document.getElementById('mobileNavBackdrop');
		const openCvBtnMobile = document.getElementById('openCvBtnMobile');

		if (!btn || !drawer) return;

		const legacyIcon = btn.querySelector('i.fas');

		function setDrawerState(isOpen) {
			drawer.classList.toggle('open', isOpen);
			if (backdrop) {
				backdrop.classList.toggle('open', isOpen);
				backdrop.setAttribute('aria-hidden', String(!isOpen));
			}
			document.documentElement.classList.toggle('nav-open', isOpen);
			document.body.classList.toggle('nav-open', isOpen);
			btn.setAttribute('aria-expanded', String(isOpen));
			btn.setAttribute(
				'aria-label',
				isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
			);
			// Inline SVG icons (.menu-icon-open / .menu-icon-close) switch via aria-expanded in CSS.
			if (legacyIcon) {
				legacyIcon.className = isOpen ? 'fas fa-times' : 'fas fa-bars';
			}
		}

		function closeDrawer(options = {}) {
			const { restoreFocus = false } = options;
			if (!drawer.classList.contains('open')) return;
			setDrawerState(false);
			if (restoreFocus && isElementVisible(btn)) {
				btn.focus();
			}
		}

		closeMobileNavDrawer = closeDrawer;

		btn.addEventListener('click', () => {
			const nextOpen = !drawer.classList.contains('open');
			setDrawerState(nextOpen);
		});

		drawer.querySelectorAll('a').forEach((link) => {
			link.addEventListener('click', () => closeDrawer());
		});

		if (backdrop) {
			backdrop.addEventListener('click', () => closeDrawer());
		}

		if (openCvBtnMobile) {
			openCvBtnMobile.addEventListener('click', () => closeDrawer());
		}

		document.addEventListener('keydown', (e) => {
			if (e.key === 'Escape' && drawer.classList.contains('open')) {
				closeDrawer({ restoreFocus: true });
			}
		});

		window.addEventListener(
			'resize',
			() => {
				if (window.innerWidth > 768 && drawer.classList.contains('open')) {
					closeDrawer();
				}
			},
			{ passive: true }
		);
	}

	/* ----------------------------------------------------------------------
	   4. Scroll Progress Bar, Back-to-Top & Dual-Nav Scroll Spy
	   ---------------------------------------------------------------------- */
	function initScrollEffects() {
		const progressBar = document.getElementById('scrollProgress');
		const backToTop = document.getElementById('backToTop');
		const header = document.querySelector('.site-header');
		const navLinks = Array.from(
			document.querySelectorAll('.nav-desktop .nav-link, .mobile-nav .nav-link')
		);
		const sections = Array.from(document.querySelectorAll('main section[id]'));

		if (backToTop) {
			backToTop.addEventListener('click', () => {
				const behavior = matchesMedia('(prefers-reduced-motion: reduce)') ? 'auto' : 'smooth';
				window.scrollTo({ top: 0, behavior });
			});
		}

		let ticking = false;

		function updateOnScroll() {
			const scrollTop = window.scrollY || window.pageYOffset || 0;
			const viewportHeight = window.innerHeight;
			const scrollHeight = document.documentElement.scrollHeight;
			const docHeight = scrollHeight - viewportHeight;
			const progress =
				docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;

			if (progressBar) {
				progressBar.style.width = `${progress}%`;
			}

			if (backToTop) {
				backToTop.classList.toggle('visible', scrollTop > 420);
			}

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
						if (sectionTop <= triggerPoint) {
							activeId = section.id;
						}
					}
				}

				navLinks.forEach((link) => {
					const isMatch = link.getAttribute('href') === `#${activeId}`;
					link.classList.toggle('active', isMatch);
					if (isMatch) {
						link.setAttribute('aria-current', 'page');
					} else {
						link.removeAttribute('aria-current');
					}
				});
			}

			ticking = false;
		}

		function requestUpdate() {
			if (!ticking) {
				window.requestAnimationFrame(updateOnScroll);
				ticking = true;
			}
		}

		window.addEventListener('scroll', requestUpdate, { passive: true });
		window.addEventListener('resize', requestUpdate, { passive: true });

		updateOnScroll();
	}

	/* ----------------------------------------------------------------------
	   5. Subtle Cursor Spotlight (Strictly Fine Pointer & Hover Capable)
	   ---------------------------------------------------------------------- */
	function initCursorSpotlight() {
		const spotlight = document.getElementById('cursorSpotlight');
		if (!spotlight) return;

		const prefersReduced = matchesMedia('(prefers-reduced-motion: reduce)');
		const supportsFineHover = matchesMedia('(hover: hover) and (pointer: fine)');
		if (prefersReduced || !supportsFineHover) return;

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

	/* ----------------------------------------------------------------------
	   6. Scroll Reveal via IntersectionObserver (With Graceful Fallback)
	   ---------------------------------------------------------------------- */
	function initScrollReveal() {
		const targets = document.querySelectorAll('.reveal');
		if (!targets.length) return;

		if (
			matchesMedia('(prefers-reduced-motion: reduce)') ||
			!('IntersectionObserver' in window)
		) {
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
			{
				threshold: 0.08,
				rootMargin: '0px 0px -24px 0px'
			}
		);

		targets.forEach((el) => observer.observe(el));
	}

	/* ----------------------------------------------------------------------
	   7. Project Category Filtering + Top-3 Preview Toggle & Dynamic Counter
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
				if (isVisible && revealVisible) {
					card.classList.add('is-visible');
				}
			});

			if (projectsCount) {
				if (currentFilter === 'all') {
					projectsCount.textContent = `Mostrando ${visibleSet.size} de ${totalCount} proyectos`;
				} else {
					projectsCount.textContent = `Mostrando ${visibleSet.size} de ${matchingCards.length} en esta categoría`;
				}
			}

			if (moreWrap && moreBtn && moreBtnText) {
				const showToggle = currentFilter === 'all' && matchingCards.length > INITIAL_LIMIT;
				moreWrap.classList.toggle('is-hidden', !showToggle);
				moreBtn.setAttribute('aria-expanded', String(isExpanded));

				const remaining = matchingCards.length - INITIAL_LIMIT;
				moreBtnText.textContent = isExpanded
					? 'Mostrar solo los 3 destacados'
					: `Ver más proyectos (+${remaining})`;
			}
		}

		function selectFilter(activeBtn, revealVisible) {
			currentFilter = activeBtn.dataset.filter || 'all';
			if (currentFilter === 'all') {
				isExpanded = false;
			}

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
					if (section) {
						section.scrollIntoView({ behavior: 'smooth', block: 'start' });
					}
				}
			});
		}

		// Initial collapsed render (top 3 featured projects)
		renderProjects(false);

		filterBtns.forEach((btn, index) => {
			btn.addEventListener('click', () => {
				selectFilter(btn, true);
			});

			btn.addEventListener('keydown', (e) => {
				let nextIndex = null;
				if (e.key === 'ArrowRight') {
					nextIndex = (index + 1) % filterBtns.length;
				} else if (e.key === 'ArrowLeft') {
					nextIndex = (index - 1 + filterBtns.length) % filterBtns.length;
				} else if (e.key === 'Home') {
					nextIndex = 0;
				} else if (e.key === 'End') {
					nextIndex = filterBtns.length - 1;
				}

				if (nextIndex !== null) {
					e.preventDefault();
					const targetBtn = filterBtns[nextIndex];
					targetBtn.focus();
					selectFilter(targetBtn, true);
				}
			});
		});
	}

	/* ----------------------------------------------------------------------
	   8. Project Case-Study Modal (Accessible + Contact Integration)
	   ---------------------------------------------------------------------- */
	function initProjectModal() {
		const modal = document.getElementById('projectModal');
		const closeBtn = document.getElementById('modalCloseBtn');
		const closeAction = document.getElementById('modalCloseAction');
		const contactAction = document.getElementById('modalContactAction');

		const modalImg = document.getElementById('modalImg');
		const modalStatus = document.getElementById('modalStatus');
		const modalMeta = document.getElementById('modalMeta');
		const modalTags = document.getElementById('modalTags');
		const modalTitle = document.getElementById('modalTitle');
		const modalDesc = document.getElementById('modalDesc');
		const modalFeatures = document.getElementById('modalFeatures');

		if (!modal) return;

		const modalDialog = modal.querySelector('.modal-dialog');
		let lastTrigger = null;
		let activeProjectTitle = '';

		const projectCatalog = {
			cremoso: {
				title: 'Cremoso — Gestión y POS para Cafetería',
				status: 'Destacado · .NET + MySQL',
				meta: '2025 · Sistema POS / Desktop & SQL',
				image: 'img/proyecto_cremoso.jpg',
				tags: ['.NET', 'C#', 'MySQL', 'POS', 'Inventario'],
				desc: 'Sistema integral de punto de venta (POS) y gestión administrativa diseñado específicamente para el ritmo operativo de cafeterías. Construido en .NET con base de datos relacional MySQL para garantizar consistencia transaccional y rapidez en mostrador.',
				features: [
					'Registro ágil de pedidos en mostrador con cálculo automático de subtotales, impuestos y cobro.',
					'Base de datos relacional MySQL estructurada para catálogo de bebidas, panadería, precios y ventas.',
					'Control de inventario de insumos críticos (café, lácteos, repostería) con seguimiento de stock.',
					'Panel de métricas diarias con ingresos, ticket promedio, volumen de órdenes y productos líderes.',
					'Interfaz ergonómica en modo oscuro diseñada para reducir fatiga visual en jornadas extensas.'
				]
			},
			'ia-trafico': {
				title: 'Modelo de IA para Predicción de Tráfico en Ayacucho',
				status: 'Investigación · Inteligencia Artificial',
				meta: '2025 · Investigación ML / Python',
				image: 'img/proyecto_ia_trafico.jpg',
				tags: ['Python', 'Machine Learning', 'Data Science', 'Análisis Espacial'],
				desc: 'Proyecto de investigación aplicada con inteligencia artificial orientado a la movilidad urbana en la ciudad de Ayacucho. Emplea algoritmos de aprendizaje automático y análisis de series temporales para anticipar congestión en vías clave.',
				features: [
					'Modelos predictivos en Python entrenados para estimar densidad vehicular y picos de congestión.',
					'Análisis espaciotemporal enfocado en arterias críticas de Ayacucho (Jr. San Martín, Av. Independencia, Av. Perú).',
					'Generación de mapas de calor para detectar puntos críticos y cuellos de botella en horas punta.',
					'Visualización de curvas de velocidad promedio, mezcla vehicular y estimación de demoras.',
					'Base analítica escalable para apoyar planificación de rutas y gestión del transporte urbano.'
				]
			},
			lavanderia: {
				title: 'WashFlow — Sistema Administrativo para Lavandería',
				status: 'En desarrollo activo',
				meta: 'En curso · Plataforma Operativa Full Stack',
				image: 'img/proyecto_lavanderia.jpg',
				tags: ['Full Stack', 'Base de Datos', 'Flujo Operativo', 'Trazabilidad'],
				desc: 'Plataforma de gestión integral en desarrollo para digitalizar y automatizar la operación diaria de lavanderías y tintorerías, brindando visibilidad completa del estado de cada orden desde la recepción hasta la entrega.',
				features: [
					'Trazabilidad visual por etapas: Recepción → Lavado → Secado → Planchado → Listo para entrega.',
					'Directorio de clientes con historial de servicios, órdenes activas y estado de cumplimiento.',
					'Emisión y seguimiento de órdenes con identificadores únicos y control de fechas de entrega.',
					'Control de caja y liquidación: registro de adelantos, saldos pendientes y facturación.',
					'Hoja de ruta activa: integración de seguimiento de reparto y alertas automáticas para clientes.'
				]
			},
			jhonote: {
				title: 'JhoNote — Dashboard de Gestión de Notas',
				status: 'Aplicación Web · React',
				meta: '2026 · Aplicación Web / React',
				image: 'img/proyecto2.png',
				tags: ['React', 'JavaScript', 'UI/UX', 'Productividad'],
				desc: 'Aplicación web interactiva enfocada en organización académica y personal. Combina gestión de tareas y notas con un tablero analítico de progreso, calendario mensual y sistema de notas fijadas.',
				features: [
					'Dashboard con indicadores en tiempo real de notas totales, completadas, pendientes y por vencer.',
					'Calendario interactivo integrado para visualizar vencimientos y planificación mensual.',
					'Sección de notas fijadas para priorizar exámenes, entregas y recordatorios importantes.',
					'Diseño limpio y consistente orientado a lectura cómoda y creación rápida de entradas.'
				]
			},
			'chrome-ext': {
				title: 'Tab Audio Recorder MP3 — Extensión de Chrome',
				status: 'Extensión de Navegador',
				meta: '2025 · Extensión Chrome / Audio API',
				image: 'img/proyecto3.png',
				tags: ['JavaScript', 'Chrome Extensions API', 'Audio Capture', 'MP3'],
				desc: 'Extensión nativa para navegadores basados en Chromium diseñada para capturar el audio reproducido en una pestaña específica de forma limpia, directa y sin software externo de escritorio.',
				features: [
					'Integración directa con las APIs de captura de pestaña del navegador Google Chrome.',
					'Interfaz emergente minimalista con temporizador preciso de grabación en tiempo real.',
					'Exportación y almacenamiento de sesiones de audio en formato MP3 desde el navegador.',
					'Arquitectura ligera de bajo consumo de memoria enfocada en productividad inmediata.'
				]
			},
			portfolio: {
				title: 'Portafolio Web Interactivo & Libro de Visitas',
				status: 'Web · Tiempo Real',
				meta: '2024–2026 · Frontend & Firebase Firestore',
				image: 'img/proyecto1.png',
				tags: ['HTML5', 'CSS3', 'JavaScript', 'Firebase Firestore'],
				desc: 'Evolución continua de mi portafolio profesional en la web: diseñado con arquitectura responsive, sistema dual de tema claro/oscuro persistente, catálogo filtrable e integración en tiempo real con Firebase Firestore.',
				features: [
					'Sistema de diseño modular con variables CSS y modo claro/oscuro persistido en localStorage.',
					'Catálogo de proyectos con filtrado dinámico por categoría y vista modal detallada.',
					'Libro de visitas conectado en tiempo real a Firebase Firestore con renderizado seguro contra XSS.',
					'Optimizado en accesibilidad, semántica HTML5, rendimiento y adaptación móvil.'
				]
			},
			'matricula-unsch': {
				title: 'Propuesta de Mejora de Matrícula UNSCH — Arquitectura de Alto Nivel',
				status: 'Propuesta · Arquitectura de Software',
				meta: '2025 · Arquitectura Distribuida / Alta Concurrencia',
				image: 'img/proyecto_matricula_unsch.jpg',
				tags: [
					'Arquitectura de Alto Nivel',
					'Alta Concurrencia',
					'Microservicios',
					'Redis Cache',
					'SQL Cluster',
					'UNSCH'
				],
				desc: 'Propuesta de rediseño arquitectónico de alto nivel para modernizar el sistema de matrícula universitaria de la UNSCH y eliminar las caídas durante ventanas de demanda pico. Combina escalabilidad horizontal, control de flujo mediante colas con backpressure, caché distribuido en Redis y replicación resiliente de base de datos para garantizar continuidad operativa e integridad de vacantes.',
				features: [
					'Capa de borde (CDN/WAF) y balanceo de carga L7 con autoescalado horizontal para absorber picos masivos de matrícula.',
					'Sistema de cola virtual (backpressure) y API Gateway con rate limiting para proteger los servicios críticos.',
					'Desacoplamiento en microservicios de matrícula, validación de prerrequisitos y cupos con control de concurrencia optimista y bloqueos distribuidos en Redis.',
					'Clúster relacional SQL Primary/Replica con replicación y alta disponibilidad para garantizar la integridad transaccional de vacantes.',
					'Observabilidad y métricas en tiempo real (latencia p95, throughput de colas y salud de instancias) para operación sin caídas.'
				]
			},
			'bert-depresion': {
				title: 'Investigación: Análisis Predictivo Multilingüe de Síntomas Depresivos con BERT',
				status: 'Investigación · NLP & Deep Learning',
				meta: '2025 · Inteligencia Artificial / Modelos Transformer',
				image: 'img/proyecto_bert_depresion.jpg',
				tags: [
					'BERT',
					'mBERT / XLM-RoBERTa',
					'BETO',
					'NLP Multilingüe',
					'Python',
					'Salud Mental'
				],
				desc: 'Estudio de investigación académica orientado a evaluar la capacidad predictiva multilingüe y cross-lingual de arquitecturas Transformer basadas en BERT (mBERT, XLM-RoBERTa y BETO) para identificar indicadores lingüísticos asociados a síntomas depresivos en distintos idiomas, con rigor metodológico e interpretabilidad semántica.',
				features: [
					'Evaluación comparativa de arquitecturas Transformer multilingües y monolingües (mBERT, XLM-RoBERTa y BETO en español).',
					'Análisis de transferencia cross-lingual y zero-shot entre textos en español, inglés y portugués con alineación semántica.',
					'Fine-tuning supervisado y evaluación con métricas rigurosas (F1-Score, Precisión, Recall, matriz de confusión y curvas ROC-AUC).',
					'Interpretabilidad mediante pesos de atención por token y proyección de embeddings semánticos (t-SNE / UMAP).',
					'Enfoque ético y metodológico orientado al apoyo investigativo y la detección temprana en salud mental sin reemplazar el diagnóstico clínico.'
				]
			},
			'windows-net': {
				title: 'Personalización Avanzada de Windows con .NET',
				status: 'Aplicación Nativa · .NET / C#',
				meta: '2025 · Desktop Engineering / Windows API',
				image: 'img/proyecto_windows_net.jpg',
				tags: [
					'.NET',
					'C#',
					'WPF / WinUI',
					'Windows API',
					'Fluent Design',
					'Productividad'
				],
				desc: 'Utilidad de escritorio nativa para Windows desarrollada en .NET y C# que centraliza la personalización visual y operativa del entorno: temas y paletas de acento, efectos Acrylic y Mica en la barra de tareas, widgets flotantes de monitoreo y perfiles de sistema con un consumo mínimo de memoria.',
				features: [
					'Motor nativo en .NET y C# integrado con APIs de Windows (DWM / Win32) para efectos Acrylic y Mica en la barra de tareas y ventanas.',
					'Gestor de perfiles visuales y paletas de acento personalizadas con aplicación instantánea y reversión segura.',
					'Widgets flotantes minimalistas de monitoreo de recursos (CPU, GPU y memoria RAM) con mínimo impacto en el rendimiento.',
					'Panel de ajustes del shell y productividad (menú contextual moderno, escala de animaciones y optimización de inicio).',
					'Arquitectura modular de bajo consumo diseñada bajo lineamientos visuales Fluent Design para Windows 11.'
				]
			}
		};

		function openModal(projectId, triggerEl) {
			const data = projectCatalog[projectId];
			if (!data) return;

			if (typeof closeMobileNavDrawer === 'function') {
				closeMobileNavDrawer();
			}

			lastTrigger = triggerEl || null;
			activeProjectTitle = data.title;

			if (modalImg) {
				modalImg.src = data.image;
				modalImg.alt = `Vista previa de ${data.title}`;
			}
			if (modalStatus) {
				modalStatus.textContent = data.status;
			}
			if (modalMeta) {
				modalMeta.textContent = data.meta || '';
			}
			if (modalTitle) {
				modalTitle.textContent = data.title;
			}
			if (modalDesc) {
				modalDesc.textContent = data.desc;
			}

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

			modal.classList.add('active');
			modal.setAttribute('aria-hidden', 'false');
			if (modalDialog) {
				modalDialog.scrollTop = 0;
			}
			syncBodyScrollLock();

			if (closeBtn) {
				closeBtn.focus();
			}
		}

		function closeModal(options = {}) {
			const { restoreFocus = true } = options;
			if (!modal.classList.contains('active')) return;

			modal.classList.remove('active');
			modal.setAttribute('aria-hidden', 'true');
			syncBodyScrollLock();

			if (restoreFocus) {
				restoreFocusSafely(lastTrigger, null);
			}
		}

		document.querySelectorAll('.modal-trigger').forEach((trigger) => {
			trigger.addEventListener('click', (e) => {
				e.preventDefault();
				const projectId = trigger.dataset.project;
				if (projectId) {
					openModal(projectId, trigger);
				}
			});

			trigger.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' || e.key === ' ') {
					e.preventDefault();
					const projectId = trigger.dataset.project;
					if (projectId) {
						openModal(projectId, trigger);
					}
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
				const nameInput = document.getElementById('commentName');
				const textInput = document.getElementById('commentText');

				if (contactSection) {
					const behavior = matchesMedia('(prefers-reduced-motion: reduce)')
						? 'auto'
						: 'smooth';
					contactSection.scrollIntoView({ behavior });
				}

				if (textInput && titleCopy && !textInput.value.trim()) {
					textInput.value = `Hola Jhon, me gustaría consultar sobre el proyecto "${titleCopy}".`;
				}

				window.setTimeout(() => {
					if (nameInput) nameInput.focus();
				}, 450);
			});
		}

		modal.addEventListener('click', (e) => {
			if (e.target === modal) {
				closeModal();
			}
		});

		document.addEventListener('keydown', (e) => {
			if (!modal.classList.contains('active')) return;
			if (e.key === 'Escape') {
				closeModal();
			} else {
				trapFocusInModal(e, modal);
			}
		});
	}

	/* ----------------------------------------------------------------------
	   9. Executive Printable CV Modal (#cvModal)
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
			if (typeof closeMobileNavDrawer === 'function') {
				closeMobileNavDrawer();
			}

			lastTrigger = triggerEl || null;
			cvModal.classList.add('active');
			cvModal.setAttribute('aria-hidden', 'false');
			if (cvDialog) {
				cvDialog.scrollTop = 0;
			}
			syncBodyScrollLock();

			if (closeBtn) {
				closeBtn.focus();
			}
		}

		function closeCvModal() {
			if (!cvModal.classList.contains('active')) return;

			cvModal.classList.remove('active');
			cvModal.setAttribute('aria-hidden', 'true');
			document.body.classList.remove('printing-cv');
			syncBodyScrollLock();

			restoreFocusSafely(lastTrigger, mobileMenuBtn);
		}

		openTriggers.forEach((trigger) => {
			trigger.addEventListener('click', () => {
				openCvModal(trigger);
			});
		});

		if (closeBtn) closeBtn.addEventListener('click', closeCvModal);
		if (closeAction) closeAction.addEventListener('click', closeCvModal);

		if (printBtn) {
			printBtn.addEventListener('click', () => {
				let cleaned = false;
				let fallbackTimer = null;
				const printMql =
					typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;

				const cleanupPrint = () => {
					if (cleaned) return;
					cleaned = true;
					document.body.classList.remove('printing-cv');
					window.removeEventListener('afterprint', cleanupPrint);
					if (printMql && typeof printMql.removeEventListener === 'function') {
						printMql.removeEventListener('change', onPrintMediaChange);
					}
					if (fallbackTimer !== null) {
						window.clearTimeout(fallbackTimer);
						fallbackTimer = null;
					}
				};

				const onPrintMediaChange = (mqlEvent) => {
					if (!mqlEvent.matches) {
						cleanupPrint();
					}
				};

				document.body.classList.add('printing-cv');
				window.addEventListener('afterprint', cleanupPrint, { once: true });
				if (printMql && typeof printMql.addEventListener === 'function') {
					printMql.addEventListener('change', onPrintMediaChange);
				}

				window.print();

				fallbackTimer = window.setTimeout(() => {
					if (!printMql || !printMql.matches) {
						cleanupPrint();
					}
				}, 2000);
			});
		}

		cvModal.addEventListener('click', (e) => {
			if (e.target === cvModal) {
				closeCvModal();
			}
		});

		document.addEventListener('keydown', (e) => {
			if (!cvModal.classList.contains('active')) return;
			if (e.key === 'Escape') {
				closeCvModal();
			} else {
				trapFocusInModal(e, cvModal);
			}
		});
	}

	/* ----------------------------------------------------------------------
	   10. Copy Portfolio URL Button (Clipboard API + Fallback + Toast)
	   ---------------------------------------------------------------------- */
	async function copyTextToClipboard(text) {
		if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
			try {
				await navigator.clipboard.writeText(text);
				return true;
			} catch {
				// Fall through to execCommand fallback for non-HTTPS / file:// contexts
			}
		}

		const textarea = document.createElement('textarea');
		textarea.value = text;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.top = '-9999px';
		textarea.style.left = '-9999px';
		textarea.style.opacity = '0';
		document.body.appendChild(textarea);

		textarea.focus();
		textarea.select();
		textarea.setSelectionRange(0, text.length);

		let copied = false;
		try {
			copied = document.execCommand('copy');
		} catch {
			copied = false;
		} finally {
			document.body.removeChild(textarea);
		}

		return copied;
	}

	function initCopyPortfolioLink() {
		const copyBtn = document.getElementById('copyPortfolioLink');
		if (!copyBtn) return;

		copyBtn.addEventListener('click', async () => {
			const copied = await copyTextToClipboard(window.location.href);
			if (copied) {
				showToast('Enlace del portafolio copiado al portapapeles', 'success');
			} else {
				showToast('No se pudo copiar el enlace automáticamente', 'error');
			}
		});
	}
})();
