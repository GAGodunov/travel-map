const startView = {
  center: [51.197563595010706, 29.636742442971652],
  zoom: 2.3,
  bearing: 0,
  pitch: 0,
};

const map = new maplibregl.Map({
  container: "map",
  style: "https://tiles.openfreemap.org/styles/positron",
  ...startView, // берём настройки из startView
  minZoom: 2.3, // дальше отдалить нельзя
});

map.on("style.load", () => {
  map.setProjection({ type: "globe" });
});

map.on("load", () => {
  // ---------- СТРАНЫ ----------
  map.addSource("countries", {
    type: "geojson",
    data: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_admin_0_countries.geojson",
    generateId: true, // номер каждой стране
  });

  map.addLayer({
    id: "countries-fill",
    type: "fill",
    source: "countries",
    paint: {
      "fill-color": "#ff9ef2",
      "fill-opacity": [
        "case",
        ["boolean", ["feature-state", "hover"], false],
        0.2,
        0,
      ],
    },
  });

  let hoveredId = null;

  function setHover(id, value) {
    map.setFeatureState({ source: "countries", id }, { hover: value });
  }

  map.on("mousemove", "countries-fill", (e) => {
    if (hoveredId !== null) setHover(hoveredId, false);
    hoveredId = e.features[0].id;
    setHover(hoveredId, true);
  });

  map.on("mouseleave", "countries-fill", () => {
    if (hoveredId !== null) setHover(hoveredId, false);
    hoveredId = null;
  });

  // ---------- ОБЛАСТИ ----------
  map.addSource("regions", {
    type: "geojson",
    data: "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_1_states_provinces.geojson",
    generateId: true,
  });

  // сначала не показываем ни одной области
  const nothing = ["==", ["get", "adm0_a3"], ""];

  map.addLayer({
    id: "regions-fill",
    type: "fill",
    source: "regions",
    filter: nothing,
    paint: {
      "fill-color": "#ff9ef2",
      "fill-opacity": [
        "case",
        ["boolean", ["feature-state", "hover"], false],
        0.4,
        0,
      ],
    },
  });

  map.addLayer({
    id: "regions-line",
    type: "line",
    source: "regions",
    filter: nothing,
    paint: { "line-color": "#8e8e93", "line-width": 1 },
  });

  let selected = null;
  let regionId = null;
  let previousView = null; // вид планеты до клика
  let countryView = null; // начальный вид выбранной страны

  // ---------- КЛИК ПО СТРАНЕ ----------
  map.on("click", "countries-fill", (e) => {
    if (selected) return; // страна уже выбрана
    previousView = {
      center: map.getCenter(),
      zoom: map.getZoom(),
      bearing: map.getBearing(), // поворот
      pitch: map.getPitch(), // наклон
    };
    selected = e.features[0].properties.ADM0_A3;

    // прячем карту, но оставляем фон и свои слои
    map.getStyle().layers.forEach((layer) => {
      const ours = ["countries-fill", "regions-fill", "regions-line"];
      if (layer.type !== "background" && !ours.includes(layer.id)) {
        map.setLayoutProperty(layer.id, "visibility", "none");
      }
    });

    // страна становится белой
    map.setFilter("countries-fill", ["==", ["get", "ADM0_A3"], selected]);
    map.setPaintProperty("countries-fill", "fill-color", "#ffffff");
    map.setPaintProperty("countries-fill", "fill-opacity", 1);

    // показываем её области
    const onlyHere = ["==", ["get", "adm0_a3"], selected];
    map.setFilter("regions-fill", onlyHere);
    map.setFilter("regions-line", onlyHere);

    countryView = { center: e.lngLat, zoom: 4, bearing: 0, pitch: 0 };
    map.flyTo(countryView);
  });

  // ---------- НАВЕДЕНИЕ И КЛИК ПО ОБЛАСТИ ----------
  map.on("mousemove", "regions-fill", (e) => {
    if (regionId !== null)
      map.setFeatureState(
        { source: "regions", id: regionId },
        { hover: false },
      );
    regionId = e.features[0].id;
    map.setFeatureState({ source: "regions", id: regionId }, { hover: true });
  });

  map.on("mouseleave", "regions-fill", () => {
    if (regionId !== null)
      map.setFeatureState(
        { source: "regions", id: regionId },
        { hover: false },
      );
    regionId = null;
  });

  map.on("click", "regions-fill", (e) => {
    const region = e.features[0].properties;
    console.log(region.name_ru, region.iso_3166_2);
  });

  // ---------- КНОПКА НАЗАД ----------
  const backButton = document.querySelector(".back-button");

  map.on("click", "countries-fill", () => {
    backButton.hidden = false;
  });

  backButton.addEventListener("click", () => {
    selected = null;
    backButton.hidden = true;

    // возвращаем слои карты
    map.getStyle().layers.forEach((layer) => {
      map.setLayoutProperty(layer.id, "visibility", "visible");
    });

    // прячем области
    map.setFilter("regions-fill", nothing);
    map.setFilter("regions-line", nothing);

    // возвращаем все страны и подсветку
    map.setFilter("countries-fill", null);
    map.setPaintProperty("countries-fill", "fill-color", "#ff9ef2");
    map.setPaintProperty("countries-fill", "fill-opacity", [
      "case",
      ["boolean", ["feature-state", "hover"], false],
      0.2,
      0,
    ]);

    map.flyTo(previousView);
  });

  // ---------- КНОПКА «ДОМОЙ» ----------
  const homeButton = document.querySelector(".home-button");

  homeButton.addEventListener("click", () => {
    map.flyTo(selected ? countryView : startView);
  });
});
