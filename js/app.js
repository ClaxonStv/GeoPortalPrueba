
(() => {
  const map = MapModule.initMap();
  UI.bindSidebarToggle();
  const state = { barrios: [], selectingReportPoint: false, contextLatLng: null };

  function layerVisual(tabla) {
    const colors = {
      agua_potable: '#2d9bf0',
      alcantarillado: '#7b61ff',
      barrios: '#ffb703',
      bomberos_wgs84: '#ef476f',
      policia_wgs84: '#118ab2',
      salud_wgs84: '#06d6a0',
      reportes_ciudadanos: '#fb8500'
    };
    return {
      iconColor: colors[tabla] || '#2676d8',
      iconText: MapModule.iconGlyphs[tabla] || '•'
    };
  }

  async function loadInitialData() {
    try {
      UI.setStatus('Cargando capas...');
      const capas = await Api.rpc('get_capas_disponibles');
      const wanted = ['agua_potable','alcantarillado','barrios','bomberos_wgs84','policia_wgs84','salud_wgs84'];
      const available = capas
        .filter(x => wanted.includes(x.nombre_capa))
        .map(x => ({
          nombre_capa: x.nombre_capa,
          label: MapModule.displayNames[x.nombre_capa] || x.nombre_capa,
          ...layerVisual(x.nombre_capa)
        }));

      if (!available.find(x => x.nombre_capa === 'reportes_ciudadanos')) {
        available.push({
          nombre_capa: 'reportes_ciudadanos',
          label: 'Reportes ciudadanos',
          ...layerVisual('reportes_ciudadanos')
        });
      }

      MapModule.state.activeLayers.add('barrios');
      MapModule.state.activeLayers.add('reportes_ciudadanos');

      UI.renderLayers(available, MapModule.state.activeLayers, handleToggleLayer);

      await loadLayer('barrios');
      await loadReportes();
      await loadBarrios();
      await loadBarrioLabels();

      UI.setStatus('Geoportal listo.');
    } catch (error) {
      UI.setStatus('Error cargando aplicación: ' + error.message);
    }
  }

  async function loadLayer(tabla) {
    const geojson = await Api.rpc('get_capa_geojson', { tabla });
    MapModule.setLayer(tabla, MapModule.makeLayer(tabla, geojson));
  }

  async function loadReportes() {
    try {
      const geojson = await Api.rpc('get_reportes_geojson');
      MapModule.setLayer('reportes_ciudadanos', MapModule.makeLayer('reportes_ciudadanos', geojson));
    } catch (_) {}
  }

  async function loadBarrios() {
    const data = await Api.rpc('list_barrios');
    state.barrios = (data || []).map(x => x.barrio).filter(Boolean);
  }

  async function loadBarrioLabels() {
    const geojson = await Api.rpc('get_barrios_labels');
    MapModule.setBarrioLabels(geojson);
  }

  async function refreshAlcantarilladoVisible() {
    if (!MapModule.state.activeLayers.has('alcantarillado')) return;
    const b = map.getBounds();
    const geojson = await Api.rpc('get_capa_geojson_bbox', {
      tabla: 'alcantarillado',
      xmin: b.getWest(),
      ymin: b.getSouth(),
      xmax: b.getEast(),
      ymax: b.getNorth()
    });
    MapModule.setLayer('alcantarillado', MapModule.makeLayer('alcantarillado', geojson));
  }

  async function handleToggleLayer(tabla, checked) {
    try {
      if (checked) {
        MapModule.state.activeLayers.add(tabla);
        if (tabla === 'alcantarillado') await refreshAlcantarilladoVisible();
        else if (tabla === 'reportes_ciudadanos') await loadReportes();
        else await loadLayer(tabla);
      } else {
        MapModule.state.activeLayers.delete(tabla);
        MapModule.removeLayer(tabla);
      }
    } catch (error) {
      UI.setStatus('Error con la capa ' + tabla + ': ' + error.message);
    }
  }

  UI.els.searchBarrio.addEventListener('input', () => {
    const text = UI.els.searchBarrio.value.trim().toLowerCase();
    if (!text) return UI.clearBarrioResults();
    const results = state.barrios.filter(x => x.toLowerCase().includes(text)).slice(0, 15);
    UI.renderBarrioResults(results, selectBarrio);
  });

  async function selectBarrio(nombre) {
    try {
      UI.clearBarrioResults();
      UI.els.searchBarrio.value = nombre;
      UI.setStatus('Consultando barrio...');
      const data = await Api.rpc('get_info_barrio', { nombre_barrio: nombre });
      UI.setBarrioInfo(data);
      if (data.geojson) MapModule.highlightBarrio(data.geojson);
      UI.setStatus('Barrio consultado.');
    } catch (error) {
      UI.els.infoBarrio.textContent = 'Error: ' + error.message;
    }
  }

  map.on('moveend zoomend', async () => {
    try { await refreshAlcantarilladoVisible(); } catch {}
  });

  map.on('click', async (e) => {
    UI.hideContextMenu();
    const latlng = e.latlng;
    MapModule.updateClickMarker(latlng);
    try {
      const distances = await Api.rpc('get_nearest_services', { lon: latlng.lng, lat: latlng.lat });
      UI.setClickInfo(latlng, distances);
    } catch (error) {
      UI.els.clickDistances.textContent = 'Error calculando distancias: ' + error.message;
    }

    if (state.selectingReportPoint) {
      UI.setReportCoordinates(latlng.lat, latlng.lng);
      MapModule.updateReportMarker(latlng);
      state.selectingReportPoint = false;
      UI.toggleReportMapMode(false);
      UI.setReportHint('Punto del reporte seleccionado desde el mapa.');
    }
  });

  map.getContainer().addEventListener('contextmenu', (ev) => ev.preventDefault());

  map.on('contextmenu', (e) => {
    state.contextLatLng = e.latlng;
    const point = map.mouseEventToContainerPoint(e.originalEvent);
    UI.showContextMenu(point.x + 18, point.y + 18);
  });

  document.addEventListener('click', (e) => {
    if (!UI.els.contextMenu.contains(e.target)) UI.hideContextMenu();
  });

  UI.els.ctxCoords.addEventListener('click', () => {
    if (!state.contextLatLng) return;
    UI.setReportCoordinates(state.contextLatLng.lat, state.contextLatLng.lng);
    MapModule.updateReportMarker(state.contextLatLng);
    UI.setReportHint('Punto del reporte tomado desde clic derecho.');
    UI.hideContextMenu();
  });

  UI.els.ctxGoogleMaps.addEventListener('click', () => {
    if (!state.contextLatLng) return;
    window.open(`https://www.google.com/maps?q=${state.contextLatLng.lat},${state.contextLatLng.lng}`, '_blank', 'noopener');
    UI.hideContextMenu();
  });

  UI.els.ctxStreetView.addEventListener('click', () => {
    if (!state.contextLatLng) return;
    window.open(`https://www.google.com/maps?layer=c&cbll=${state.contextLatLng.lat},${state.contextLatLng.lng}`, '_blank', 'noopener');
    UI.hideContextMenu();
  });

  UI.els.btnMiUbicacion.addEventListener('click', () => {
    if (!navigator.geolocation) return UI.setReportHint('Tu navegador no soporta geolocalización.');
    UI.setReportHint('Solicitando ubicación...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        UI.setReportCoordinates(lat, lng);
        const ll = L.latLng(lat, lng);
        MapModule.updateReportMarker(ll);
        map.setView(ll, Math.max(map.getZoom(), 17));
        UI.setReportHint('Ubicación cargada correctamente.');
      },
      (err) => UI.setReportHint('No se pudo obtener la ubicación: ' + err.message),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });

  UI.els.btnSeleccionMapa.addEventListener('click', () => {
    state.selectingReportPoint = !state.selectingReportPoint;
    UI.toggleReportMapMode(state.selectingReportPoint);
    UI.setReportHint(state.selectingReportPoint ? 'Haz clic en el mapa para fijar la ubicación del reporte.' : 'Selección manual cancelada.');
  });

  UI.els.btnGuardarReporte.addEventListener('click', async () => {
    try {
      const form = UI.getReportForm();
      if (!form.nombre) throw new Error('Ingrese el nombre.');
      if (!form.tipo) throw new Error('Seleccione el tipo de requerimiento.');
      if (!Number.isFinite(form.lat) || !Number.isFinite(form.longitud)) throw new Error('Debe definir latitud y longitud.');
      UI.els.btnGuardarReporte.disabled = true;
      UI.setReportHint('Guardando reporte...');
      await Api.insertReporte({
        nombre: form.nombre,
        tipo_requerimiento: form.tipo,
        comentarios: form.comentarios || null,
        lat: form.lat,
        longitud: form.longitud
      });
      UI.clearReportForm();
      UI.setReportHint('Reporte guardado correctamente.');
      if (MapModule.state.activeLayers.has('reportes_ciudadanos')) await loadReportes();
    } catch (error) {
      UI.setReportHint('Error al guardar: ' + error.message);
    } finally {
      UI.els.btnGuardarReporte.disabled = false;
    }
  });

  loadInitialData();
})();
