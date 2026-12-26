// Both studies use the same Three.js renderer, buildings and vehicle models.
if (document.body.dataset.study === "central") import("./central.js");
else import("./streets.js");
