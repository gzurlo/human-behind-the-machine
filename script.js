
// =========================================
// THE HUMAN BEHIND THE MACHINE
// Interactive website functionality
// =========================================

"use strict";

const $ = id => document.getElementById(id);

const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
);

// =========================================
// SCROLL PROGRESS & REVEALS
// =========================================

function updateScrollProgress() {

    const total =
        document.documentElement.scrollHeight -
        window.innerHeight;

    const progress = total > 0
        ? window.scrollY / total * 100
        : 0;

    $("scroll-progress").style.width =
        `${Math.min(100, Math.max(0, progress))}%`;
}

window.addEventListener(
    "scroll",
    updateScrollProgress,
    { passive: true }
);

window.addEventListener("resize", updateScrollProgress);

updateScrollProgress();

if (!reducedMotion.matches &&
    "IntersectionObserver" in window) {

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("in-view");
                observer.unobserve(entry.target);

            }

        });

    }, {
        threshold: 0.08
    });

    document.querySelectorAll(
        ".section > h2, .section > .section-intro"
    ).forEach(element => {

        element.classList.add("reveal-on-scroll");
        observer.observe(element);

    });
}

// =========================================
// 3D NEURAL NETWORK
// =========================================

(() => {

    const canvas = $("neural-canvas");
    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    let width = 0;
    let height = 0;
    let rotation = 0;

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    let humanMode = false;
    let paused = reducedMotion.matches;
    let lastTime = 0;

    const nodes = [];
    const connections = [];

    const nodeCount = 260;

    // Fibonacci sphere distribution.

    for (let i = 0; i < nodeCount; i++) {

        const y = 1 - 2 * (i + 0.5) / nodeCount;

        const radius = Math.sqrt(1 - y * y);

        const angle =
            i * Math.PI * (3 - Math.sqrt(5));

        nodes.push({

            x: radius * Math.cos(angle),
            y: y,
            z: radius * Math.sin(angle),

            // Symbolic designation, not measured data.
            human: i % 7 === 0

        });
    }

    for (let i = 0; i < nodes.length; i++) {

        for (let j = i + 1; j < nodes.length; j++) {

            const distance = Math.hypot(
                nodes[i].x - nodes[j].x,
                nodes[i].y - nodes[j].y,
                nodes[i].z - nodes[j].z
            );

            if (distance < 0.30) {
                connections.push([i, j]);
            }
        }
    }

    function resize() {

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        width = canvas.clientWidth;
        height = canvas.clientHeight;

        canvas.width = width * ratio;
        canvas.height = height * ratio;

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    resize();

    window.addEventListener("resize", resize);

    canvas.addEventListener("pointermove", event => {

        if (paused) return;

        const rect = canvas.getBoundingClientRect();

        targetX =
            (event.clientX - rect.left) / rect.width - 0.5;

        targetY =
            (event.clientY - rect.top) / rect.height - 0.5;
    });

    canvas.addEventListener("pointerleave", () => {
        targetX = 0;
        targetY = 0;
    });

    function updatePause() {

        $("pause-network").textContent = paused
            ? "Resume rotation"
            : "Pause rotation";
    }

    updatePause();

    $("pause-network").addEventListener("click", () => {

        paused = !paused;
        updatePause();

    });

    $("human-layer").addEventListener("click", () => {

        humanMode = !humanMode;

        $("human-layer").setAttribute(
            "aria-pressed",
            String(humanMode)
        );

        $("human-layer").textContent = humanMode
            ? "Show machine layer"
            : "Reveal human layer";

        $("network-description").textContent = humanMode
            ? "Amber nodes symbolize human contributions. Their number and distribution have no statistical meaning."
            : "Conceptual network visualization. Nodes do not represent measured worker counts.";

    });

    function project(node, angleX, angleY, radius) {

        const x =
            node.x * Math.cos(angleY) -
            node.z * Math.sin(angleY);

        let z =
            node.x * Math.sin(angleY) +
            node.z * Math.cos(angleY);

        const y =
            node.y * Math.cos(angleX) -
            z * Math.sin(angleX);

        z =
            node.y * Math.sin(angleX) +
            z * Math.cos(angleX);

        const scale = 3.5 / (3.5 - z);

        return {
            x: width / 2 + x * radius * scale,
            y: height / 2 + y * radius * scale,
            z: z,
            scale: scale,
            human: node.human
        };
    }

    function draw(time) {

        const delta = lastTime
            ? Math.min(time - lastTime, 50)
            : 16.7;

        lastTime = time;

        if (!paused) {

            rotation += delta * 0.00035;

            mouseX += (targetX - mouseX) * 0.045;
            mouseY += (targetY - mouseY) * 0.045;

        }

        ctx.clearRect(0, 0, width, height);

        if (width <= 0 || height <= 0) {

            requestAnimationFrame(draw);
            return;

        }

        const radius = Math.min(
            width * 0.34,
            height * 0.35
        );

        const points = nodes.map(node =>

            project(
                node,
                mouseY * 1.4 + 0.15,
                rotation + mouseX * 2.5,
                radius
            )

        );

        // Ambient illumination.

        const glow = ctx.createRadialGradient(
            width / 2, height / 2, 0,
            width / 2, height / 2, radius * 1.5
        );

        glow.addColorStop(
            0,
            humanMode
                ? "rgba(255,184,107,0.10)"
                : "rgba(164,255,204,0.10)"
        );

        glow.addColorStop(1, "transparent");

        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        // Network connections.

        connections.forEach(([i, j]) => {

            const a = points[i];
            const b = points[j];

            const opacity =
                0.05 + ((a.z + b.z + 2) / 4) * 0.32;

            const color =
                humanMode && (a.human || b.human)
                    ? "255,184,107"
                    : "164,255,204";

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);

            ctx.strokeStyle =
                `rgba(${color},${opacity})`;

            ctx.lineWidth = 0.7;
            ctx.stroke();

        });

        // Orbiting technical rings.

        ctx.save();

        ctx.translate(width / 2, height / 2);
        ctx.rotate(rotation * 0.25);

        for (let i = 0; i < 3; i++) {

            ctx.beginPath();

            ctx.ellipse(
                0, 0,
                radius * 1.35,
                radius * (0.3 + i * 0.12),
                i * Math.PI / 3,
                0,
                Math.PI * 2
            );

            ctx.strokeStyle =
                "rgba(101,168,255,0.13)";

            ctx.lineWidth = 0.7;
            ctx.stroke();

        }

        ctx.restore();

        // Draw points from back to front.

        points.sort((a, b) => a.z - b.z)
            .forEach(node => {

                const highlighted =
                    humanMode && node.human;

                const size =
                    (highlighted ? 4 : 1.8) *
                    node.scale;

                ctx.beginPath();

                ctx.arc(
                    node.x,
                    node.y,
                    size,
                    0,
                    Math.PI * 2
                );

                ctx.fillStyle = highlighted
                    ? "#ffb86b"
                    : `rgba(164,255,204,${
                        0.3 + (node.z + 1) * 0.33
                    })`;

                ctx.shadowBlur = highlighted ? 15 : 5;

                ctx.shadowColor = highlighted
                    ? "#ffb86b"
                    : "#a4ffcc";

                ctx.fill();

            });

        ctx.shadowBlur = 0;

        requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);

})();

// =========================================
// INTERACTIVE CHATBOT
// =========================================

(() => {

    const prompts = [

        {
            question: "How does AI learn?",
            answer:
                "AI systems learn patterns from training data. Human workers can help prepare that data, evaluate outputs, and improve system behavior."
        },

        {
            question: "Can AI think independently?",
            answer:
                "AI can generate complex responses, but those capabilities depend on training processes, computational infrastructure, and human decisions. Convincing language is not necessarily evidence of independent thought."
        },

        {
            question: "Who trains AI?",
            answer:
                "AI development can involve researchers, engineers, data annotators, human evaluators, and safety specialists. Their contributions help shape the behavior of AI systems."
        },

        {
            question: "Is AI completely automated?",
            answer:
                "Many computational processes are automated, but developing and maintaining AI can require substantial human involvement. The apparent independence of the interface can obscure this labor."
        }

    ];

    const buttons =
        document.querySelectorAll(".prompt-option");

    let typingTimer;
    let processingTimer;

    function respond(index) {

        clearTimeout(typingTimer);
        clearTimeout(processingTimer);

        const prompt = prompts[index];

        $("user-prompt").textContent = prompt.question;

        buttons.forEach(button => {

            const active =
                Number(button.dataset.prompt) === index;

            button.classList.toggle("active", active);

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

        $("ai-response").classList.remove("typing");

        if (reducedMotion.matches) {

            $("ai-response").setAttribute(
                "aria-live",
                "polite"
            );

            $("ai-response").textContent = prompt.answer;

            $("response-status").textContent = "COMPLETE";

            return;

        }

        $("ai-response").setAttribute("aria-live", "off");

        $("ai-response").textContent = "Processing...";

        $("response-status").textContent = "PROCESSING";

        processingTimer = setTimeout(() => {

            $("ai-response").textContent = "";

            $("ai-response").classList.add("typing");

            $("response-status").textContent = "GENERATING";

            let character = 0;

            function type() {

                character += 2;

                $("ai-response").textContent =
                    prompt.answer.slice(0, character);

                if (character < prompt.answer.length) {

                    typingTimer = setTimeout(type, 18);

                } else {

                    $("ai-response").classList.remove(
                        "typing"
                    );

                    $("response-status").textContent =
                        "COMPLETE";

                    $("ai-response").setAttribute(
                        "aria-live",
                        "polite"
                    );

                }

            }

            type();

        }, 450);

    }

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            respond(Number(button.dataset.prompt));

        });

    });

    $("reveal-button").addEventListener("click", () => {

        const show = $("workforce").hidden;

        $("workforce").hidden = !show;

        $("reveal-button").setAttribute(
            "aria-expanded",
            String(show)
        );

        $("reveal-button").textContent = show
            ? "Hide the human infrastructure"
            : "Inspect the human infrastructure ↗";

        $("visibility-status").textContent = show
            ? "Revealed"
            : "Hidden";

        $("visibility-status").classList.toggle(
            "amber-text",
            show
        );

        if (show) {

            $("workforce").scrollIntoView({
                block: "nearest",
                behavior: reducedMotion.matches
                    ? "instant"
                    : "smooth"
            });

        }

    });

})();

// =========================================
// TIME-BASED AI LIFECYCLE
// =========================================

(() => {

    const stages = [

        {
            title: "Data Preparation",
            role: "DATA ANNOTATION",
            text:
                "People select, organize, clean, and label examples that may be used to train AI.",
            question:
                "Who decides which categories are used?"
        },

        {
            title: "Model Training",
            role: "RESEARCH & ENGINEERING",
            text:
                "Researchers and engineers design systems, select training methods, and make decisions about model behavior.",
            question:
                "Whose knowledge and priorities shape the system?"
        },

        {
            title: "Human Evaluation",
            role: "EVALUATION & SAFETY",
            text:
                "Human evaluators can compare responses, identify errors, assess harmful outputs, and provide feedback.",
            question:
                "What working conditions support responsible evaluation?"
        },

        {
            title: "Deployment",
            role: "MAINTENANCE & MONITORING",
            text:
                "After deployment, teams may monitor failures, investigate problems, update systems, and respond to changing conditions.",
            question:
                "Who is responsible when the system causes harm?"
        }

    ];

    let activeStage = 0;

    const canvas = $("lifecycle-canvas");
    const ctx = canvas.getContext("2d");

    let width = 0;
    let height = 0;

    function resize() {

        if (!ctx) return;

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        width = canvas.clientWidth;
        height = canvas.clientHeight;

        canvas.width = width * ratio;
        canvas.height = height * ratio;

        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        draw(0);

    }

    function draw(time) {

        if (!ctx) return;

        ctx.clearRect(0, 0, width, height);

        const labels = [
            "DATA",
            "TRAINING",
            "EVALUATION",
            "DEPLOYMENT"
        ];

        const spacing = width / 4;
        const radius = Math.min(spacing * 0.31, 57);
        const centerY = height * 0.43;

        for (let i = 0; i < 4; i++) {

            const centerX = spacing * (i + 0.5);

            const color = i === activeStage
                ? "#ffb86b"
                : i < activeStage
                    ? "#a4ffcc"
                    : "#3d4c54";

            // Links between development stages.

            if (i < 3) {

                ctx.beginPath();

                ctx.moveTo(centerX + radius, centerY);

                ctx.lineTo(
                    centerX + spacing - radius,
                    centerY
                );

                ctx.strokeStyle = i < activeStage
                    ? "#a4ffcc"
                    : "#263238";

                ctx.lineWidth = 1.5;
                ctx.stroke();

                if (i < activeStage) {

                    const position = reducedMotion.matches
                        ? 0.5
                        : (time * 0.0006) % 1;

                    const start = centerX + radius;
                    const end = centerX + spacing - radius;

                    ctx.beginPath();

                    ctx.arc(
                        start + (end - start) * position,
                        centerY,
                        3,
                        0,
                        Math.PI * 2
                    );

                    ctx.fillStyle = "#a4ffcc";
                    ctx.fill();

                }

            }

            // Concentric network rings.

            for (let ring = 1; ring <= 3; ring++) {

                ctx.beginPath();

                ctx.arc(
                    centerX,
                    centerY,
                    radius * ring / 3,
                    0,
                    Math.PI * 2
                );

                ctx.strokeStyle = color;
                ctx.globalAlpha = 0.22;
                ctx.stroke();

            }

            ctx.globalAlpha = 1;

            // Animated points.

            for (let j = 0; j < 16; j++) {

                const movement = reducedMotion.matches
                    ? 0
                    : time * 0.00025;

                const angle =
                    j * Math.PI / 8 +
                    movement * (i + 1);

                const r = radius * (
                    j % 2 === 0 ? 1 : 0.65
                );

                const x =
                    centerX + Math.cos(angle) * r;

                const y =
                    centerY + Math.sin(angle) * r;

                ctx.beginPath();
                ctx.moveTo(centerX, centerY);
                ctx.lineTo(x, y);

                ctx.strokeStyle = color;
                ctx.globalAlpha = 0.13;
                ctx.stroke();

                ctx.globalAlpha = 1;

                ctx.beginPath();
                ctx.arc(x, y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = color;
                ctx.fill();

            }

            ctx.beginPath();

            ctx.arc(
                centerX,
                centerY,
                i === activeStage ? 8 : 5,
                0,
                Math.PI * 2
            );

            ctx.fillStyle = color;
            ctx.fill();

            ctx.font =
                `${width < 500 ? 8 : 11}px monospace`;

            ctx.textAlign = "center";
            ctx.fillStyle = color;

            ctx.fillText(
                labels[i],
                centerX,
                centerY + radius + 28
            );

        }

    }

    function setStage(index) {

        activeStage = index;

        const stage = stages[index];

        $("lifecycle-slider").value = index;

        $("stage-counter").textContent =
            `0${index + 1} / 04`;

        $("stage-title").textContent = stage.title;

        $("stage-role").textContent =
            `HUMAN CONTRIBUTION / ${stage.role}`;

        $("stage-text").textContent = stage.text;

        $("stage-question").textContent = stage.question;

        document.querySelectorAll("[data-stage]")
            .forEach(button => {

                const active =
                    Number(button.dataset.stage) === index;

                button.classList.toggle("active", active);

                button.setAttribute(
                    "aria-pressed",
                    String(active)
                );

            });

        draw(0);

    }

    $("lifecycle-slider").addEventListener("input", event => {

        setStage(Number(event.target.value));

    });

    document.querySelectorAll("[data-stage]")
        .forEach(button => {

            button.addEventListener("click", () => {

                setStage(Number(button.dataset.stage));

            });

        });

    resize();
    window.addEventListener("resize", resize);

    function animate(time) {

        draw(time);
        requestAnimationFrame(animate);

    }

    if (!reducedMotion.matches) {

        requestAnimationFrame(animate);

    }

    setStage(0);

})();

// =========================================
// HUMAN WORKER SIMULATION
// =========================================

(() => {

    const tasks = [

        {
            type: "SENTIMENT CLASSIFICATION",

            title: "Classify this message.",

            content:
                "The delivery was late, but the support team was helpful.",

            options: [
                "Positive",
                "Negative",
                "Mixed or context-dependent"
            ],

            feedback: [
                "The message includes a positive experience, but a positive-only label loses the complaint about delivery.",
                "The message includes a negative experience, but a negative-only label loses the positive experience with support.",
                "This label preserves more of the message's ambiguity. Real annotation systems may not always offer this option."
            ]
        },

        {
            type: "MODEL EVALUATION",

            title: "Evaluate the AI response.",

            content:
                "AI systems are always correct because they are trained on large datasets.",

            options: [
                "Accept response",
                "Request correction",
                "Flag for further review"
            ],

            feedback: [
                "Large datasets do not guarantee accuracy. Accepting this response would overlook an important error.",
                "A correction is appropriate. AI systems can generate incorrect information regardless of dataset size.",
                "Further review can be useful when an evaluator needs additional evidence or expertise."
            ]
        },

        {
            type: "CONTEXTUAL JUDGMENT",

            title: "Interpret the meaning.",

            content:
                "Great. Another three-hour delay. Exactly what I needed today.",

            options: [
                "Positive",
                "Negative or sarcastic",
                "Insufficient context"
            ],

            feedback: [
                "The literal wording sounds positive, but the surrounding context suggests sarcasm.",
                "Sarcasm is a reasonable interpretation. Human judgment is important when literal words and intended meaning differ.",
                "Acknowledging uncertainty is valuable. Without additional context, the speaker's exact intention cannot be known."
            ]
        }

    ];

    let currentTask = 0;
    let completed = 0;
    let selected = false;
    let startTime = null;
    let finished = false;

    function updateTimer() {

        if (startTime === null || finished) return;

        const seconds = Math.floor(
            (Date.now() - startTime) / 1000
        );

        const minutes =
            String(Math.floor(seconds / 60)).padStart(2, "0");

        const remainder =
            String(seconds % 60).padStart(2, "0");

        $("elapsed-time").textContent =
            `${minutes}:${remainder}`;

    }

    setInterval(updateTimer, 1000);

    function renderTask() {

        selected = false;

        const task = tasks[currentTask];

        $("task-counter").textContent =
            `0${currentTask + 1} / 03`;

        $("task-type").textContent = task.type;
        $("task-title").textContent = task.title;
        $("task-content").textContent = task.content;

        $("task-options").replaceChildren();

        $("task-feedback").hidden = true;

        $("next-task").disabled = true;

        $("next-task").textContent =
            currentTask === tasks.length - 1
                ? "Complete simulation →"
                : "Next task →";

        task.options.forEach((option, index) => {

            const button = document.createElement("button");

            button.textContent = option;
            button.setAttribute("aria-pressed", "false");

            button.addEventListener("click", () => {

                if (startTime === null) {
                    startTime = Date.now();
                }

                $("task-options")
                    .querySelectorAll("button")
                    .forEach(item => {

                        item.classList.remove("selected");

                        item.setAttribute(
                            "aria-pressed",
                            "false"
                        );

                    });

                button.classList.add("selected");

                button.setAttribute(
                    "aria-pressed",
                    "true"
                );

                $("task-feedback").textContent =
                    task.feedback[index];

                $("task-feedback").hidden = false;

                $("next-task").disabled = false;

                if (!selected) {

                    selected = true;
                    completed++;

                    $("completed-count").textContent =
                        completed;

                    $("task-progress-bar").style.width =
                        `${completed / tasks.length * 100}%`;

                }

            });

            $("task-options").appendChild(button);

        });

    }

    $("next-task").addEventListener("click", () => {

        if (!selected || finished) return;

        if (currentTask < tasks.length - 1) {

            currentTask++;
            renderTask();

        } else {

            updateTimer();
            finished = true;

            $("task-type").textContent =
                "SIMULATION COMPLETE";

            $("task-title").textContent =
                "Your work has been quantified.";

            $("task-content").textContent =
                "The dashboard recorded how many tasks you completed and how much time elapsed. It did not record the complexity of your decisions, your uncertainty, or the effort required to interpret context.";

            $("task-options").replaceChildren();

            $("task-feedback").textContent =
                "A productivity metric is a partial representation of labor. It should not be confused with a complete measure of a worker's value or well-being.";

            $("task-feedback").hidden = false;

            $("next-task").disabled = true;

            $("next-task").textContent =
                "Simulation complete";

        }

    });

    $("reset-tasks").addEventListener("click", () => {

        currentTask = 0;
        completed = 0;
        selected = false;
        startTime = null;
        finished = false;

        $("completed-count").textContent = "0";
        $("elapsed-time").textContent = "00:00";

        $("task-progress-bar").style.width = "0%";

        renderTask();

    });

    renderTask();

})();

// =========================================
// COMPENSATION CALCULATOR
// =========================================

(() => {

    const money = value =>
        new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD"
        }).format(value);

    function calculate() {

        const wage = Number($("wage").value);

        const paid = Number($("paid-hours").value);

        const unpaid = Number($("unpaid-hours").value);

        const totalHours = paid + unpaid;

        const earnings = wage * paid;

        const effective = earnings / totalHours;

        const reduction =
            (1 - effective / wage) * 100;

        $("wage-value").textContent = money(wage);

        $("paid-value").textContent =
            `${paid} hours`;

        $("unpaid-value").textContent =
            `${unpaid} hours`;

        $("daily-earnings").textContent =
            money(earnings);

        $("effective-wage").textContent =
            money(effective);

        $("paid-bar").style.width =
            `${paid / totalHours * 100}%`;

        $("unpaid-bar").style.width =
            `${unpaid / totalHours * 100}%`;

        $("wage-impact").textContent =
            `Including unpaid work-related time reduces effective hourly compensation by ${reduction.toFixed(1)}% in this hypothetical scenario.`;

    }

    ["wage", "paid-hours", "unpaid-hours"]
        .forEach(id => {

            $(id).addEventListener("input", calculate);

        });

    calculate();

})();

// =========================================
// ETHICAL REFLECTION
// =========================================

(() => {

    const reflections = {

        pay:
            "Fair compensation requires considering the full time and effort involved in work, rather than focusing only on completed tasks.",

        safety:
            "Worker safety includes reasonable workloads, appropriate mental health support, and protection from harmful working conditions.",

        transparency:
            "Transparency can help users understand the human processes behind AI and make it easier to ask institutions about their labor practices.",

        voice:
            "Worker participation means giving the people affected by technological systems meaningful opportunities to influence their design, evaluation, and governance."

    };

    const buttons =
        document.querySelectorAll("[data-reflection]");

    buttons.forEach(button => {

        button.setAttribute("aria-pressed", "false");

        button.addEventListener("click", () => {

            buttons.forEach(item => {

                item.classList.remove("selected");

                item.setAttribute(
                    "aria-pressed",
                    "false"
                );

            });

            button.classList.add("selected");

            button.setAttribute(
                "aria-pressed",
                "true"
            );

            $("reflection-result").textContent =
                reflections[button.dataset.reflection];

        });

    });

})();
