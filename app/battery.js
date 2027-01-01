// battery: pause decorations that are off screen, and go easy on data savers
(() => {
  const io = new IntersectionObserver(es =>
    es.forEach(e => {
      e.target.classList.toggle("offs", !e.isIntersecting);
      e.target.classList.contains("deck") && (window.deckOff = !e.isIntersecting);
    })
  );
  ["wrapped", "lights", "holbar"].forEach(id => {
    const e = $(id);
    e && io.observe(e);
  });
  const d = document.querySelector(".deck");
  d && io.observe(d);
})();
