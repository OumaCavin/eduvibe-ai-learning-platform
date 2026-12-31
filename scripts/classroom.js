// EduVibe - classrooms
// Author: Cavin Otieno (OumaCavin)
//
// A teacher creates a classroom and shares a six character code. Students
// join with the code and the teacher sees who has joined and how far each
// learner has got.

(function () {
    "use strict";

    let wired = false;
    let currentCode = "";

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined && text !== null) { node.textContent = text; }
        return node;
    }

    function requireAccount(context) {
        if (!context.service.configured) {
            context.toast("This deployment has no EduVibe service, so classrooms are unavailable.", "error");
            return false;
        }
        if (!context.service.signedIn) {
            context.toast("Sign in to use classrooms.", "error");
            return false;
        }
        return true;
    }

    function renderRoster(context, code, students) {
        const container = document.getElementById("classroomRoster");
        if (!container) { return; }
        container.innerHTML = "";

        if (!students || students.length === 0) {
            container.appendChild(make("p", "help", "No students have joined yet."));
            return;
        }

        const table = make("table", "roster-table");
        const head = make("thead");
        const headRow = make("tr");
        ["Learner", "Best", "Sessions", "Last seen"].forEach(function (label) {
            headRow.appendChild(make("th", null, label));
        });
        head.appendChild(headRow);
        table.appendChild(head);

        const body = make("tbody");
        students.forEach(function (student) {
            const row = make("tr");
            row.appendChild(make("td", null, student.displayName));
            row.appendChild(make("td", null, student.best + "%"));
            row.appendChild(make("td", null, String(student.sessions)));
            row.appendChild(make("td", null, student.last ? student.last.slice(0, 10) : "never"));
            body.appendChild(row);
        });
        table.appendChild(body);
        container.appendChild(table);
    }

    // The roster arrives over the network, so the area says that it is
    // loading rather than claiming that nobody has joined.
    function showRosterLoading() {
        const container = document.getElementById("classroomRoster");
        if (!container) { return; }
        container.innerHTML = "";
        container.appendChild(make("p", "help", "Loading the roster..."));
    }

    async function refreshRoster(context, code) {
        showRosterLoading();
        try {
            const result = await context.service.getRoster(code);
            renderRoster(context, code, result.students);
        } catch (error) {
            const container = document.getElementById("classroomRoster");
            if (container) {
                container.innerHTML = "";
                container.appendChild(make("p", "help", "The roster could not be loaded."));
            }
            context.toast(error.message, "error");
        }
    }

    function init(context) {
        if (wired) { return; }
        wired = true;

        const nameInput = document.getElementById("classroomName");
        const createButton = document.getElementById("classroomCreate");
        const created = document.getElementById("classroomCreated");
        const codeLabel = document.getElementById("classroomCode");
        const joinInput = document.getElementById("classroomJoinCode");
        const joinButton = document.getElementById("classroomJoin");
        const joined = document.getElementById("classroomJoined");

        if (createButton) {
            createButton.addEventListener("click", async function () {
                if (!requireAccount(context)) { return; }
                createButton.disabled = true;
                try {
                    const classroom = await context.service.createClassroom(nameInput ? nameInput.value.trim() : "");
                    currentCode = classroom.code;
                    if (codeLabel) { codeLabel.textContent = classroom.code; }
                    if (created) { created.hidden = false; }
                    context.toast("Classroom created. Share the code with your learners.", "success");
                    await refreshRoster(context, classroom.code);
                } catch (error) {
                    context.toast(error.message, "error");
                } finally {
                    createButton.disabled = false;
                }
            });
        }

        const refreshButton = document.getElementById("classroomRefresh");
        if (refreshButton) {
            refreshButton.addEventListener("click", async function () {
                if (!requireAccount(context)) { return; }
                if (!currentCode) {
                    context.toast("Create a classroom first.", "error");
                    return;
                }
                refreshButton.disabled = true;
                try {
                    await refreshRoster(context, currentCode);
                } finally {
                    refreshButton.disabled = false;
                }
            });
        }

        if (joinButton) {
            joinButton.addEventListener("click", async function () {
                if (!requireAccount(context)) { return; }
                const code = joinInput ? joinInput.value.trim().toUpperCase() : "";
                if (code.length !== 6) {
                    context.toast("A classroom code has six characters.", "error");
                    return;
                }
                joinButton.disabled = true;
                try {
                    const classroom = await context.service.joinClassroom(code);
                    if (joined) {
                        joined.innerHTML = "";
                        joined.appendChild(make("p", null, "Joined " + classroom.name + "."));
                        joined.appendChild(make("p", "classroom-code", classroom.code));
                        joined.hidden = false;
                    }
                    context.toast("Joined the classroom.", "success");
                } catch (error) {
                    context.toast(error.message, "error");
                } finally {
                    joinButton.disabled = false;
                }
            });
        }
    }

    window.EduVibeClassroom = { init: init };
})();
