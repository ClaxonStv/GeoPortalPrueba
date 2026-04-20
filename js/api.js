
window.Api = (() => {
  const SUPABASE_URL = window.APP_CONFIG?.supabaseUrl;
  const SUPABASE_KEY = window.APP_CONFIG?.supabaseAnonKey;
  async function request(path, options = {}) {
    const response = await fetch(`${SUPABASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        ...(options.headers || {})
      }
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!response.ok) throw new Error((data && data.message) ? data.message : `HTTP ${response.status}`);
    return data;
  }
  async function rpc(name, body = {}) {
    return request(`/rest/v1/rpc/${name}`, { method: 'POST', body: JSON.stringify(body) });
  }
  async function insertReporte(payload) {
    return request('/rest/v1/reportes_ciudadanos', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify(payload)
    });
  }
  return { rpc, insertReporte };
})();
