"use strict";

document.documentElement.classList.add("js");

const root = document.documentElement;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (value, min, max) =>
    Math.min(max, Math.max(min, value));

function smoothStep(start, end, value) {
    const x = clamp((value - start) / (end - start), 0, 1);
    return x * x * (3 - 2 * x);
}


/* =========================================
   01. MENU
========================================= */

const header = document.querySelector(".header");
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");
const navigation = document.getElementById("navigation");

menuToggle.addEventListener("click", () => {
    if (navigation.open) return;

    navigation.showModal();
    document.body.classList.add("menu-open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuClose.focus();
});

menuClose.addEventListener("click", () => {
    navigation.close();
});

navigation.addEventListener("close", () => {
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.focus({ preventScroll: true });
});

navigation.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navigation.close();
    });
});


/* =========================================
   02. SCROLL REVEAL
========================================= */

const revealElements = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window && !reducedMotion.matches) {

    const observer = new IntersectionObserver(
        (entries, obs) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                entry.target.classList.add("visible");
                obs.unobserve(entry.target);
            });
        },
        {
            threshold: 0.08,
            rootMargin: "0px 0px -30px 0px"
        }
    );

    revealElements.forEach(element => {
        observer.observe(element);
    });

} else {

    revealElements.forEach(element => {
        element.classList.add("visible");
    });

}


/* =========================================
   03. SIDE NAVIGATION
========================================= */

const sectionNavigation = document.querySelector(".section-navigation");
const navigationLinks = sectionNavigation.querySelectorAll("a");
const sections = document.querySelectorAll("main section");

function updateNavigation() {

    const scroll = window.scrollY;
    const marker = window.innerHeight * 0.4;

    let currentSection = "home";

    sections.forEach(section => {
        if (section.getBoundingClientRect().top <= marker) {
            currentSection = section.id;
        }
    });

    header.classList.toggle("scrolled", scroll > 80);

    sectionNavigation.classList.toggle(
        "visible",
        currentSection !== "home"
    );

    const projects = document.getElementById("projects");
    const rect = projects?.getBoundingClientRect();

    const projectsAtMenu =
        rect &&
        rect.top < window.innerHeight * 0.5 &&
        rect.bottom > window.innerHeight * 0.5;

    sectionNavigation.classList.toggle(
        "hidden-in-projects",
        currentSection === "projects" ||
        Boolean(projectsAtMenu)
    );

    navigationLinks.forEach(link => {

        const active = link.dataset.target === currentSection;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "location");
        } else {
            link.removeAttribute("aria-current");
        }

    });

}


/* =========================================
   04. EXPERTISE ACCORDION
========================================= */

const expertiseItems = document.querySelectorAll(".expertise-item");

expertiseItems.forEach(item => {

    item.addEventListener("toggle", () => {

        if (!item.open) return;

        expertiseItems.forEach(other => {
            if (other !== item) {
                other.open = false;
            }
        });

    });

});


/* =========================================
   05. IMMERSIVE HERO SCROLL
========================================= */

const heroSection = document.getElementById("home");
const heroPin = document.querySelector(".hero-pin");

let heroProgress = 0;

function updateHeroScroll() {

    if (!heroSection || !heroPin) return;

    const distance = Math.max(
        heroSection.offsetHeight - heroPin.offsetHeight,
        1
    );

    heroProgress = clamp(
        -heroSection.getBoundingClientRect().top / distance,
        0,
        1
    );

    const p = reducedMotion.matches ? 0 : heroProgress;

    const expansion = smoothStep(0, 0.9, p);

    root.style.setProperty(
        "--hero-zoom",
        1 + expansion * 5
    );

    root.style.setProperty(
        "--hero-gap",
        `${expansion * 60}px`
    );

    root.style.setProperty(
        "--hero-turn",
        `${expansion * 25}deg`
    );

    root.style.setProperty(
        "--ambient-opacity",
        reducedMotion.matches
            ? 1
            : smoothStep(0.25, 0.95, p)
    );

    root.style.setProperty(
        "--hero-scene-opacity",
        1 - smoothStep(0.7, 0.98, p)
    );

    root.style.setProperty(
        "--hero-copy-opacity",
        1 - smoothStep(0.02, 0.25, p)
    );

}


/* SCROLL EVENTS */

let scrollFrame = null;

function updateScroll() {

    updateNavigation();
    updateHeroScroll();

    scrollFrame = null;

}

function requestScrollUpdate() {

    if (scrollFrame === null) {
        scrollFrame = requestAnimationFrame(updateScroll);
    }

}

window.addEventListener(
    "scroll",
    requestScrollUpdate,
    { passive: true }
);

window.addEventListener("resize", requestScrollUpdate);
window.addEventListener("pageshow", requestScrollUpdate);

reducedMotion.addEventListener("change", requestScrollUpdate);

updateScroll();


/* =========================================
   06. THREE.JS — 3D HERO
========================================= */

async function initialize3D() {

    const canvas = document.getElementById("heroCanvas");
    const container = document.getElementById("heroScene");
    const fallback = document.getElementById("fallbackObject");

    if (!canvas || !container || !fallback) return;

    let renderer;

    try {

        const THREE = await import("three");

        const { RoomEnvironment } = await import(
            "three/addons/environments/RoomEnvironment.js"
        );


        /* COLOR SYSTEM */

        const accent = new THREE.Color(
            getComputedStyle(root)
                .getPropertyValue("--accent")
                .trim() || "#65ba7a"
        );


        /* SCENE AND CAMERA */

        const scene = new THREE.Scene();

        const camera = new THREE.PerspectiveCamera(
            38,
            1,
            0.1,
            100
        );

        camera.position.set(0, 0, 8.5);
        camera.lookAt(0, 0, 0);


        /* RENDERER */

        renderer = new THREE.WebGLRenderer({
            canvas,
            alpha: true,
            antialias: true,
            powerPreference: "high-performance"
        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );

        renderer.outputColorSpace = THREE.SRGBColorSpace;

        renderer.toneMapping = THREE.ACESFilmicToneMapping;

        renderer.toneMappingExposure = 1.2;

        renderer.setClearColor(0x000000, 0);


        /* REFLECTION ENVIRONMENT */

        const pmrem = new THREE.PMREMGenerator(renderer);
        const room = new RoomEnvironment();

        scene.environment = pmrem.fromScene(
            room,
            0.04
        ).texture;

        room.dispose?.();
        pmrem.dispose();


        /* LIGHTING */

        scene.add(
            new THREE.AmbientLight(0xffffff, 0.15)
        );

        function pointLight(intensity, x, y, z) {

            const light = new THREE.PointLight(
                accent,
                intensity,
                15,
                2
            );

            light.position.set(x, y, z);

            scene.add(light);

            return light;

        }

        const greenLight = pointLight(35, 2.5, 2, 3);
        const rimLight = pointLight(45, -2.5, 0, -2);
        const lowerLight = pointLight(18, 0, -3, 2);

        const whiteLight = new THREE.DirectionalLight(
            0xffffff,
            2
        );

        whiteLight.position.set(-3, 5, 4);

        scene.add(whiteLight);


        /* METALLIC MATERIALS */

        const shellMaterial = new THREE.MeshPhysicalMaterial({

            color: accent.clone().multiplyScalar(0.35),

            metalness: 0.9,

            roughness: 0.12,

            clearcoat: 1,

            clearcoatRoughness: 0.05,

            envMapIntensity: 0.85,

            emissive: accent,

            emissiveIntensity: 0.08

        });

        const innerMaterial = new THREE.MeshPhysicalMaterial({

            color: accent.clone().multiplyScalar(0.25),

            metalness: 0.92,

            roughness: 0.15,

            clearcoat: 1,

            envMapIntensity: 0.7,

            emissive: accent,

            emissiveIntensity: 0.1

        });


        /* GEOMETRY */

        const shape = new THREE.Shape();

        shape.moveTo(0.14, 0.22);

        shape.quadraticCurveTo(
            0.12, 0.12,
            0.24, 0.12
        );

        shape.lineTo(1.22, 0.12);

        shape.quadraticCurveTo(
            1.58, 0.12,
            1.34, 0.39
        );

        shape.lineTo(0.39, 1.4);

        shape.quadraticCurveTo(
            0.15, 1.65,
            0.14, 1.29
        );

        shape.closePath();

        const geometry = new THREE.ExtrudeGeometry(
            shape,
            {
                depth: 0.27,
                bevelEnabled: true,
                bevelThickness: 0.085,
                bevelSize: 0.065,
                bevelSegments: 5,
                curveSegments: 24,
                steps: 1
            }
        );

        geometry.translate(0, 0, -0.135);
        geometry.computeVertexNormals();


        /* ASSEMBLE OBJECT */

        const object = new THREE.Group();
        const panels = [];

        for (let i = 0; i < 4; i++) {

            const group = new THREE.Group();

            const panel = new THREE.Mesh(
                geometry,
                [
                    shellMaterial,
                    innerMaterial
                ]
            );

            group.add(panel);

            group.rotation.z = i * Math.PI / 2;

            group.position.z =
                i % 2 === 0 ? 0.025 : -0.025;

            object.add(group);
            panels.push(panel);

        }


        /* CENTRAL ENERGY CORE */

        const coreMaterial = new THREE.MeshPhysicalMaterial({

            color: accent,

            emissive: accent,

            emissiveIntensity: 2.5,

            metalness: 0.15,

            roughness: 0.15,

            clearcoat: 1

        });

        const core = new THREE.Mesh(
            new THREE.SphereGeometry(0.145, 48, 32),
            coreMaterial
        );

        core.position.z = 0.14;

        object.add(core);


        /* INTERNAL LIGHT */

        const coreLight = new THREE.PointLight(
            accent,
            3,
            3,
            2
        );

        coreLight.position.z = 0.35;

        object.add(coreLight);


        /* INNER BODY */

        const innerBody = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.85),
            innerMaterial
        );

        innerBody.scale.set(0.95, 0.95, 0.45);

        innerBody.position.z = -0.25;

        object.add(innerBody);

        object.rotation.set(-0.15, 0.2, 0);

        scene.add(object);


        /* MOUSE INTERACTION */

        const mouse = {
            x: 0,
            y: 0
        };

        window.addEventListener("pointermove", event => {

            if (event.pointerType === "touch") return;

            mouse.x =
                event.clientX / window.innerWidth * 2 - 1;

            mouse.y =
                1 - event.clientY / window.innerHeight * 2;

        }, { passive: true });

        document.documentElement.addEventListener(
            "pointerleave",
            () => {
                mouse.x = 0;
                mouse.y = 0;
            }
        );


        /* RESPONSIVE SCENE */

        function resizeScene() {

            const w = container.clientWidth;
            const h = container.clientHeight;

            if (!w || !h) return;

            camera.aspect = w / h;

            camera.position.z =
                camera.aspect < 0.85 ? 11.5 : 8.5;

            camera.updateProjectionMatrix();

            renderer.setSize(w, h, false);

        }

        window.addEventListener("resize", resizeScene);

        resizeScene();


        /* VISIBILITY */

        let heroVisible = true;
        let contextLost = false;

        if ("IntersectionObserver" in window) {

            const observer = new IntersectionObserver(
                entries => {
                    heroVisible = entries[0].isIntersecting;
                }
            );

            observer.observe(container);

        }


        /* WEBGL FALLBACK */

        canvas.addEventListener("webglcontextlost", event => {

            event.preventDefault();

            contextLost = true;

            fallback.classList.remove("hidden");

            canvas.style.visibility = "hidden";

        });

        canvas.addEventListener("webglcontextrestored", () => {

            contextLost = false;

            canvas.style.visibility = "visible";

            fallback.classList.add("hidden");

        });


        /* =================================
           ANIMATION LOOP
        ================================= */

        const clock = new THREE.Clock();

        function animate() {

            requestAnimationFrame(animate);

            if (
                contextLost ||
                !heroVisible ||
                document.hidden
            ) return;

            const stopped = reducedMotion.matches;

            const time = stopped
                ? 0
                : clock.getElapsedTime();

            const expansion = smoothStep(
                0,
                0.9,
                stopped ? 0 : heroProgress
            );

            const strength = stopped
                ? 0
                : 1 - expansion;


            /* OBJECT ROTATION */

            object.rotation.x = THREE.MathUtils.lerp(

                object.rotation.x,

                -0.15 + (
                    mouse.y * 0.3 +
                    Math.sin(time * 0.5) * 0.12
                ) * strength,

                0.04

            );

            object.rotation.y = THREE.MathUtils.lerp(

                object.rotation.y,

                0.2 + (
                    mouse.x * 0.45 +
                    Math.sin(time * 0.35) * 0.2
                ) * strength,

                0.04

            );

            object.rotation.z =
                expansion * 0.45 +
                Math.sin(time * 0.3) * 0.08 * strength;


            /* ZOOM INTO OBJECT */

            object.scale.setScalar(
                1 + expansion * 5.5
            );


            /* FLOATING MOVEMENT */

            object.position.y =
                Math.sin(time * 0.8) *
                0.08 *
                strength;


            /* OPENING PANELS */

            panels.forEach((panel, i) => {

                const idle = stopped
                    ? 0
                    : Math.sin(
                        time * 0.8 + i * 0.6
                    ) * 0.02 * strength;

                const separation =
                    expansion * 1.15 + idle;

                panel.position.set(
                    separation,
                    separation,
                    -expansion * 0.35
                );

                panel.rotation.set(
                    expansion * 0.4,
                    -expansion * 0.3,
                    0
                );

            });


            /* INTERNAL GLOW */

            innerMaterial.emissiveIntensity =
                0.1 + expansion * 2.5;

            shellMaterial.emissiveIntensity =
                0.08 + expansion * 0.5;


            /* ENERGY CORE */

            core.scale.setScalar(
                Math.max(
                    0.05,
                    1 - expansion * 0.95
                )
            );

            coreMaterial.emissiveIntensity =
                2.5 + expansion * 3;


            /* INNER BODY */

            const innerScale =
                1 - expansion * 0.85;

            innerBody.scale.set(
                0.95 * innerScale,
                0.95 * innerScale,
                0.45 * innerScale
            );


            /* EXPANDING LIGHT */

            greenLight.intensity =
                35 + expansion * 45;

            rimLight.intensity =
                45 + expansion * 65;

            lowerLight.intensity =
                18 + expansion * 35;

            coreLight.intensity =
                3 + expansion * 20;


            /* MOVING REFLECTIONS */

            greenLight.position.set(
                2.5 + Math.sin(time * 0.35) * 1.2,
                2 + Math.cos(time * 0.4) * 0.5,
                3
            );


            /* RENDER */

            renderer.render(scene, camera);

        }


        /* SHOW OBJECT */

        renderer.render(scene, camera);

        fallback.classList.add("hidden");

        animate();

    } catch (error) {

        console.warn(
            "3D unavailable. Using CSS fallback.",
            error
        );

        renderer?.dispose();

        fallback.classList.remove("hidden");

        canvas.style.display = "none";

    }

}


/* =========================================
   07. PROJECT CAROUSEL
========================================= */

const carousel = document.getElementById("projectCarousel");

if (carousel) {

    const stage = carousel.querySelector(".coverflow-stage");

    const cards = [
        ...carousel.querySelectorAll(".coverflow-card")
    ];

    const title = document.getElementById("carouselTitle");
    const category = document.getElementById("carouselCategory");
    const counter = document.getElementById("projectCounter");

    const prev = document.getElementById("prevProject");
    const next = document.getElementById("nextProject");

    const total = cards.length;

    let activeIndex = 0;
    let suppressClickUntil = 0;


    /* UPDATE CAROUSEL */

    function updateCarousel(animateText = true) {

        cards.forEach((card, index) => {

            const position =
                (index - activeIndex + total) % total;

            if (position === 0) {

    card.dataset.position = "active";

} else if (position === 1) {

    card.dataset.position = "right";

} else if (position === total - 1) {

    card.dataset.position = "left";

} else {

    card.dataset.position = "hidden";

}

const hidden = card.dataset.position === "hidden";

card.tabIndex = hidden ? -1 : 0;

card.setAttribute(
    "aria-hidden",
    String(hidden)
);

            if (position === 0) {

                card.setAttribute(
                    "aria-current",
                    "true"
                );

            } else {

                card.removeAttribute("aria-current");

            }

        });

        title.textContent =
            cards[activeIndex].dataset.title;

        category.textContent =
            cards[activeIndex].dataset.category;

        counter.textContent =
            `${String(activeIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;


        /* ANIMATE INFORMATION */

        if (
            animateText &&
            !reducedMotion.matches &&
            typeof title.animate === "function"
        ) {

            [title, category].forEach(element => {

                element.getAnimations().forEach(animation => {
                    animation.cancel();
                });

                element.animate(
                    [
                        {
                            opacity: 0,
                            transform: "translateY(12px)"
                        },
                        {
                            opacity: 1,
                            transform: "translateY(0)"
                        }
                    ],
                    {
                        duration: 500,
                        easing: "cubic-bezier(.22, 1, .36, 1)"
                    }
                );

            });

        }

    }


    /* SWITCH PROJECT */

    function move(step) {

        activeIndex =
            (activeIndex + step + total) % total;

        updateCarousel();

    }


    /* BUTTONS */

    prev.addEventListener("click", () => {
        move(-1);
    });

    next.addEventListener("click", () => {
        move(1);
    });


    /* CLICK ON PROJECT */

    cards.forEach((card, index) => {

        card.addEventListener("click", event => {

            if (Date.now() < suppressClickUntil) {

                event.preventDefault();
                return;

            }

            if (index !== activeIndex) {

                event.preventDefault();

                activeIndex = index;

                updateCarousel();

            }

        });

    });


    /* KEYBOARD NAVIGATION */

    carousel.addEventListener("keydown", event => {

        if (
            event.key === "ArrowRight" ||
            event.key === "ArrowLeft"
        ) {

            event.preventDefault();

            move(
                event.key === "ArrowRight"
                    ? 1
                    : -1
            );

        }

    });


    /* MOBILE SWIPE */

    let startX = 0;
    let startY = 0;

    stage.addEventListener("touchstart", event => {

        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;

    }, { passive: true });

    stage.addEventListener("touchend", event => {

        const dx =
            startX - event.changedTouches[0].clientX;

        const dy =
            startY - event.changedTouches[0].clientY;

        if (
            Math.abs(dx) > 50 &&
            Math.abs(dx) > Math.abs(dy)
        ) {

            suppressClickUntil = Date.now() + 400;

            move(dx > 0 ? 1 : -1);

        }

    }, { passive: true });

    if (total) {
        updateCarousel(false);
    }

}


/* =========================================
   08. INITIALIZATION
========================================= */

const year = document.getElementById("year");

if (year) {
    year.textContent = new Date().getFullYear();
}

initialize3D();