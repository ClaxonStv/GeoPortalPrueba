
window.MapModule = (() => {
  const state = {
    map: null,
    overlayLayers: {},
    activeLayers: new Set(),
    highlightBarrioLayer: null,
    barrioLabelsLayer: null,
    clickMarker: null,
    reportSelectionMarker: null
  };

  const displayNames = {
    agua_potable: 'Agua potable',
    alcantarillado: 'Alcantarillado',
    barrios: 'Barrios',
    bomberos_wgs84: 'Bomberos',
    policia_wgs84: 'Policía',
    salud_wgs84: 'Salud',
    reportes_ciudadanos: 'Reportes ciudadanos'
  };

  const iconGlyphs = {
    agua_potable: 'A',
    alcantarillado: 'AL',
    barrios: 'B',
    bomberos_wgs84: 'F',
    policia_wgs84: 'P',
    salud_wgs84: 'S',
    reportes_ciudadanos: 'R'
  };

  function initMap() {
    const map = L.map('map').setView([-2.17, -79.92], 13);
    const baseClaro = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20
    });
    const baseCalles = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 20
    });
    const baseSatelital = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 20
    });
    baseClaro.addTo(map);
    L.control.layers({ 'Mapa claro': baseClaro, 'Calles': baseCalles, 'Satelital': baseSatelital }, null, { collapsed: false, position: 'topright' }).addTo(map);
    state.map = map;
    return map;
  }

  function styleByLayer(tabla) {
    if (tabla === 'agua_potable') return { color: '#2d9bf0', weight: 2, fillColor: '#7ec9ff', fillOpacity: 0.5 };
    if (tabla === 'barrios') return { color: '#f4a300', weight: 1.5, fillColor: '#ffd166', fillOpacity: 0.14 };
    if (tabla === 'alcantarillado') return { color: '#7b61ff', weight: 2.2 };
    if (tabla === 'bomberos_wgs84') return { markerColor: '#ef476f' };
    if (tabla === 'policia_wgs84') return { markerColor: '#118ab2' };
    if (tabla === 'salud_wgs84') return { markerColor: '#06d6a0' };
    if (tabla === 'reportes_ciudadanos') return { markerColor: '#fb8500' };
    return { color: '#333', weight: 1 };
  }

  function createDivIcon(tabla) {
    const style = styleByLayer(tabla);
    const glyph = iconGlyphs[tabla] || '•';
    const html = `<div style="
      min-width:22px;height:22px;padding:0 6px;border-radius:11px;
      background:${style.markerColor || style.color || '#2676d8'};
      border:3px solid white;color:white;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 0 0 1px rgba(0,0,0,0.25), 0 2px 6px rgba(0,0,0,0.35);
      font-size:10px;font-weight:800;line-height:1;
    ">${glyph}</div>`;
    return L.divIcon({ html, className: '', iconSize: [24, 24], iconAnchor: [12, 12], popupAnchor: [0, -8] });
  }

  function popupHtml(tabla, feature) {
    const props = feature.properties || {};
    const entries = Object.entries(props);
    let html = `<div><strong>${displayNames[tabla] || tabla}</strong><hr style="margin:6px 0;">`;
    if (!entries.length) html += '<em>Sin atributos</em>';
    else {
      html += '<table class="attr">';
      for (const [k, v] of entries) html += `<tr><td><strong>${k}</strong></td><td>${v ?? ''}</td></tr>`;
      html += '</table>';
    }
    const g = feature.geometry;
    if (g && g.type === 'Point') {
      const [lng, lat] = g.coordinates;
      const gmaps = `https://www.google.com/maps?q=${lat},${lng}`;
      const street = `https://www.google.com/maps?layer=c&cbll=${lat},${lng}`;
      html += `<div class="popup-links">
        <a href="${gmaps}" target="_blank" rel="noopener noreferrer">Google Maps</a>
        <a href="${street}" target="_blank" rel="noopener noreferrer">Street View</a>
      </div>`;
    }
    return html + '</div>';
  }

  function makeLayer(tabla, geojson) {
    const style = styleByLayer(tabla);
    return L.geoJSON(geojson, {
      style: () => style,
      pointToLayer: (_, latlng) => L.marker(latlng, { icon: createDivIcon(tabla) }),
      onEachFeature: (feature, layer) => layer.bindPopup(popupHtml(tabla, feature))
    });
  }

  function setLayer(tabla, layer) {
    if (state.overlayLayers[tabla]) state.map.removeLayer(state.overlayLayers[tabla]);
    state.overlayLayers[tabla] = layer;
    layer.addTo(state.map);
  }
  function removeLayer(tabla) {
    if (state.overlayLayers[tabla]) {
      state.map.removeLayer(state.overlayLayers[tabla]);
      delete state.overlayLayers[tabla];
    }
  }
  function highlightBarrio(geojson) {
    if (state.highlightBarrioLayer) state.map.removeLayer(state.highlightBarrioLayer);
    state.highlightBarrioLayer = L.geoJSON(geojson, { style: { color: '#fb8500', weight: 3, fillColor: '#ffd166', fillOpacity: 0.32 } }).addTo(state.map);
    const bounds = state.highlightBarrioLayer.getBounds();
    if (bounds.isValid()) state.map.fitBounds(bounds, { padding: [24, 24] });
  }
  function setBarrioLabels(geojson) {
    if (state.barrioLabelsLayer) state.map.removeLayer(state.barrioLabelsLayer);
    state.barrioLabelsLayer = L.geoJSON(geojson, {
      pointToLayer: (feature, latlng) => L.marker(latlng, {
        icon: L.divIcon({ className: 'barrio-label', html: feature.properties?.barrio || '', iconSize: [110, 12], iconAnchor: [55, 6] }),
        interactive: false
      })
    }).addTo(state.map);
  }
  function updateClickMarker(latlng) {
    if (state.clickMarker) state.map.removeLayer(state.clickMarker);
    state.clickMarker = L.marker(latlng).addTo(state.map);
  }
  function updateReportMarker(latlng) {
    if (state.reportSelectionMarker) state.map.removeLayer(state.reportSelectionMarker);
    state.reportSelectionMarker = L.circleMarker(latlng, { radius: 8, color: '#fb8500', fillColor: '#ffb066', fillOpacity: 0.9, weight: 2 }).addTo(state.map);
  }
  return { state, initMap, makeLayer, setLayer, removeLayer, highlightBarrio, setBarrioLabels, updateClickMarker, updateReportMarker, displayNames, iconGlyphs };
})();
