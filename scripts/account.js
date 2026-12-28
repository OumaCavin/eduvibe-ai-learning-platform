// EduVibe - account dialog
// Author: Cavin Otieno (OumaCavin)
//
// Accounts are optional. Without one the application keeps its local
// behaviour; with one the lesson library, the progress and the classrooms
// become available.

(function () {
    "use strict";

    let context = null;
    let elements = null;
    let wired = false;

    function collect() {
        if (elements) { return elements; }
        elements = {
            modal: document.getElementById("accountModal"),
            email: document.getElementById("accountEmail"),
            password: document.getElementById("accountPassword"),
            displayName: document.getElementById("accountDisplayName"),
            signedOut: document.getElementById("accountSignedOut"),
            signedIn: document.getElementById("accountSignedIn"),
            greeting: document.getElementById("accountGreeting"),
            signIn: document.getElementById("accountSignInButton"),
            register: document.getElementById("accountRegisterButton"),
            signOut: document.getElementById("accountSignOutButton"),
            serviceNote: document.getElementById("accountServiceNote"),
            navButton: document.getElementById("accountNavButton"),
            navState: document.getElementById("accountNavState")
        };
        return elements;
    }

    function showState(user) {
        const ui = collect();
        if (!ui.modal) { return; }

        const active = Boolean(user);
        ui.signedOut.hidden = active;
        ui.signedIn.hidden = !active;

        if (active) {
            ui.greeting.textContent = "Signed in as " + user.displayName + " (" + user.email + ").";
        }

        if (ui.serviceNote && context) {
            ui.serviceNote.hidden = context.service.configured;
        }

        if (ui.navButton) {
            ui.navButton.classList.toggle("signed-in", active);
            ui.navButton.setAttribute(
                "aria-label",
                active ? "Account, signed in as " + user.displayName : "Account, open the sign in dialog"
            );
        }

        if (ui.navState) {
            ui.navState.textContent = active ? user.displayName : "Guest";
        }
    }

    function open() {
        const ui = collect();
        if (!ui.modal) { return; }
        ui.modal.hidden = false;
        document.body.style.overflow = "hidden";
        if (ui.email) { ui.email.focus(); }
    }

    function close() {
        const ui = collect();
        if (!ui.modal) { return; }
        ui.modal.hidden = true;
        document.body.style.overflow = "";
    }

    async function submit(mode) {
        const ui = collect();
        const email = ui.email ? ui.email.value.trim() : "";
        const password = ui.password ? ui.password.value : "";
        const displayName = ui.displayName ? ui.displayName.value.trim() : "";

        if (mode === "register" && password.length < 10) {
            context.toast("Use a passphrase of at least 10 characters.", "error");
            return;
        }

        ui.signIn.disabled = true;
        ui.register.disabled = true;

        try {
            const user = mode === "register"
                ? await context.service.register(email, password, displayName)
                : await context.service.login(email, password);
            showState(user);
            context.toast(mode === "register" ? "Account created." : "Signed in.", "success");
            if (ui.password) { ui.password.value = ""; }
            close();
            await context.onSignedIn(user);
        } catch (error) {
            context.toast(error.message, "error");
        } finally {
            ui.signIn.disabled = false;
            ui.register.disabled = false;
        }
    }

    function init(serviceContext) {
        context = serviceContext;
        const ui = collect();
        if (!ui.modal) { return; }
        if (wired) { showState(context.user); return; }
        wired = true;

        document.querySelectorAll("[data-open-account]").forEach(function (button) {
            button.addEventListener("click", function () { open(); });
        });

        document.querySelectorAll("[data-close-account]").forEach(function (button) {
            button.addEventListener("click", function () { close(); });
        });

        ui.modal.addEventListener("keydown", function (event) {
            if (event.key === "Escape") { close(); }
        });

        if (ui.signIn) {
            ui.signIn.addEventListener("click", function () { submit("login"); });
        }
        if (ui.register) {
            ui.register.addEventListener("click", function () { submit("register"); });
        }

        if (ui.signOut) {
            ui.signOut.addEventListener("click", async function () {
                await context.service.signOut();
                showState(null);
                context.toast("Signed out. The lesson library needs an account.", "info");
                await context.onSignedOut();
            });
        }

        if (ui.password) {
            ui.password.addEventListener("keydown", function (event) {
                if (event.key === "Enter") { submit("login"); }
            });
        }

        showState(context.user);
    }

    window.EduVibeAccount = { init: init, showState: showState };
})();
