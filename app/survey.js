// Year-end check-in: a small card at the top of This Week's Albums linking to Nathan's Google Forms survey.
// Shows Dec 27, 2026 through Jan 10, 2027 (or any time with ?survey). "Not now" hides it. After someone opens the
// survey it shrinks to a thank-you line with a way back in ("Didn't finish? Open it again") until they hide it or the
// window ends. Change the dates or link here for the next one.
safe("survey card", () => {
  const URL = "https://forms.gle/UHx9Pi6KZWyDKNz58",
    FROM = "2026-12-27",
    TO = "2027-01-10",
    KEY = "ac.sv2026";
  const q = new URLSearchParams(location.search).has("survey"),
    d = new Date(),
    day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const st = store.get(KEY, null);
  if (!q && (day < FROM || day > TO || st === "hide")) return;
  const head = $("s-week") && $("s-week").querySelector(".head");
  if (!head) return;
  const c = el("div");
  c.className = "svy";
  c.setAttribute("role", "region");
  c.setAttribute("aria-labelledby", "svH");
  const draw = done => {
    c.classList.toggle("svDone", done);
    c.innerHTML = done
      ? `<p class="svt" id="svH"><span aria-hidden="true">🙌</span> Thanks for opening the club survey!</p><div class="svb"><a class="xb" id="svGo" href="${URL}" target="_blank" rel="noopener">Didn’t finish? Open it again<span class="sr"> (opens Google Forms in a new tab)</span></a><button type="button" class="wlink" id="svNo" aria-label="I’m done, hide the survey card">I’m done</button></div>`
      : `<div class="svx"><h3 id="svH">How's Album Club Going?</h3><p>Three minutes, no names. Tell Nathan what to keep and what to change in 2027.</p></div><div class="svb"><a class="xb" id="svGo" href="${URL}" target="_blank" rel="noopener">Take the survey<span class="sr"> (opens Google Forms in a new tab)</span></a><button type="button" class="wlink" id="svNo">Not now</button></div>`;
    c.querySelector("#svGo").onclick = () => {
      store.set(KEY, "done");
      if (!done) setTimeout(() => draw(true), 400);
    };
    c.querySelector("#svNo").onclick = () => {
      store.set(KEY, "hide");
      c.remove();
      toast(done ? "Thanks again! 🙌" : "Hidden. The survey link is in the group chat too.");
    };
  };
  // anyone who has opened it (including the old one-time "thanked" state) gets the thank-you line with the way back in
  draw(st === "done" || st === "thanked");
  head.after(c);
});
