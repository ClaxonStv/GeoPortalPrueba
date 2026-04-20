
window.UI = (() => {
  const els = {
    appShell: document.getElementById('appShell'),
    sidebar: document.getElementById('sidebar'),
    toggleSidebar: document.getElementById('toggleSidebar'),
    status: document.getElementById('status'),
    layers: document.getElementById('layers'),
    searchBarrio: document.getElementById('searchBarrio'),
    resultadosBarrio: document.getElementById('resultadosBarrio'),
    infoBarrio: document.getElementById('infoBarrio'),
    clickCoords: document.getElementById('clickCoords'),
    clickDistances: document.getElementById('clickDistances'),
    btnGoogleMaps: document.getElementById('btnGoogleMaps'),
    btnStreetView: document.getElementById('btnStreetView'),
    repNombre: document.getElementById('repNombre'),
    repTipo: document.getElementById('repTipo'),
    repComentarios: document.getElementById('repComentarios'),
    repLat: document.getElementById('repLat'),
    repLng: document.getElementById('repLng'),
    btnMiUbicacion: document.getElementById('btnMiUbicacion'),
    btnSeleccionMapa: document.getElementById('btnSeleccionMapa'),
    btnGuardarReporte: document.getElementById('btnGuardarReporte'),
    reporteHint: document.getElementById('reporteHint'),
    contextMenu: document.getElementById('contextMenu'),
    ctxCoords: document.getElementById('ctxCoords'),
    ctxGoogleMaps: document.getElementById('ctxGoogleMaps'),
    ctxStreetView: document.getElementById('ctxStreetView')
  };

  function setStatus(msg) { els.status.textContent = msg; }
  function setClickInfo(latlng, distances) {
    els.clickCoords.textContent = `Lat: ${latlng.lat.toFixed(6)} | Lng: ${latlng.lng.toFixed(6)}`;
    els.clickDistances.innerHTML = `
      <div class="distance-grid">
        <div class="distance-item"><span class="distance-label">Bomberos</span><span class="distance-value">${distances.bomberos_m ?? 0} m</span></div>
        <div class="distance-item"><span class="distance-label">Policía</span><span class="distance-value">${distances.policia_m ?? 0} m</span></div>
        <div class="distance-item"><span class="distance-label">Salud</span><span class="distance-value">${distances.salud_m ?? 0} m</span></div>
      </div>
    `;
    els.btnGoogleMaps.href = `https://www.google.com/maps?q=${latlng.lat.toFixed(6)},${latlng.lng.toFixed(6)}`;
    els.btnStreetView.href = `https://www.google.com/maps?layer=c&cbll=${latlng.lat.toFixed(6)},${latlng.lng.toFixed(6)}`;
    els.btnGoogleMaps.classList.remove('hidden');
    els.btnStreetView.classList.remove('hidden');
  }
  function renderLayers(items, activeSet, onToggle) {
    els.layers.innerHTML = '';
    items.forEach(item => {
      const label = document.createElement('label');
      label.className = 'layer-item';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = activeSet.has(item.nombre_capa);
      cb.addEventListener('change', () => onToggle(item.nombre_capa, cb.checked));
      const icon = document.createElement('span');
      icon.className = 'layer-icon';
      icon.textContent = item.iconText;
      icon.style.background = item.iconColor;
      const txt = document.createElement('span');
      txt.textContent = item.label;
      label.appendChild(cb);
      label.appendChild(icon);
      label.appendChild(txt);
      els.layers.appendChild(label);
    });
  }
  function renderBarrioResults(items, onSelect) {
    els.resultadosBarrio.innerHTML = '';
    items.forEach(name => {
      const item = document.createElement('div');
      item.className = 'resultado-item';
      item.textContent = name;
      item.addEventListener('click', () => onSelect(name));
      els.resultadosBarrio.appendChild(item);
    });
  }
  function clearBarrioResults() { els.resultadosBarrio.innerHTML = ''; }
  function setBarrioInfo(data) {
    els.infoBarrio.innerHTML = `
      <div><span class="info-label">Barrio: </span>${data.barrio ?? ''}</div>
      <div><span class="info-label">Alcantarillado: </span>${data.alcantarillado_m ?? 0} m</div>
      <div><span class="info-label">Bomberos: </span>${data.bomberos ? 'Sí' : 'No'}</div>
      <div><span class="info-label">Policía: </span>${data.policia ? 'Sí' : 'No'}</div>
      <div><span class="info-label">Salud: </span>${data.salud ? 'Sí' : 'No'}</div>
    `;
  }
  function setReportHint(text) { els.reporteHint.textContent = text; }
  function setReportCoordinates(lat, lng) { els.repLat.value = Number(lat).toFixed(6); els.repLng.value = Number(lng).toFixed(6); }
  function getReportForm() {
    return {
      nombre: els.repNombre.value.trim(),
      tipo: els.repTipo.value.trim(),
      comentarios: els.repComentarios.value.trim(),
      lat: parseFloat(els.repLat.value),
      longitud: parseFloat(els.repLng.value)
    };
  }
  function clearReportForm() { els.repNombre.value=''; els.repTipo.value=''; els.repComentarios.value=''; }
  function toggleReportMapMode(active) { els.btnSeleccionMapa.classList.toggle('mode-active', active); }
  function bindSidebarToggle() {
    els.toggleSidebar.addEventListener('click', () => {
      if (window.innerWidth <= 980) {
        els.sidebar.classList.toggle('open');
      } else {
        els.appShell.classList.toggle('sidebar-collapsed');
      }
    });
  }
  function showContextMenu(x, y) {
    els.contextMenu.style.left = `${x}px`;
    els.contextMenu.style.top = `${y}px`;
    els.contextMenu.classList.remove('hidden');
  }
  function hideContextMenu() { els.contextMenu.classList.add('hidden'); }
  return { els, setStatus, setClickInfo, renderLayers, renderBarrioResults, clearBarrioResults, setBarrioInfo, setReportHint, setReportCoordinates, getReportForm, clearReportForm, toggleReportMapMode, bindSidebarToggle, showContextMenu, hideContextMenu };
})();
