/*
 * store.js — Guardado de datos.
 *
 * Todo se guarda en el propio dispositivo (localStorage del navegador).
 * Nada sale de aquí: no hay servidores, cuentas ni internet de por medio.
 */
window.TriStore = (function () {
  'use strict';

  const KEY = 'triangulo.v1';

  function defaults() {
    return { version: 1, onboarded: false, entries: [], draft: null };
  }

  let memory = null; // copia de seguridad si el navegador no deja guardar

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const data = JSON.parse(raw);
      return Object.assign(defaults(), data);
    } catch (e) {
      return memory || defaults();
    }
  }

  function write(data) {
    memory = data;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function update(fn) {
    const data = read();
    fn(data);
    return write(data);
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  return {
    newId,

    isAvailable() {
      try {
        localStorage.setItem(KEY + '.test', '1');
        localStorage.removeItem(KEY + '.test');
        return true;
      } catch (e) {
        return false;
      }
    },

    isOnboarded() { return read().onboarded; },
    setOnboarded() { update(d => { d.onboarded = true; }); },

    /* Registros completados, del más reciente al más antiguo. */
    entries() {
      return read().entries.slice().sort((a, b) => b.createdAt - a.createdAt);
    },
    getEntry(id) { return read().entries.find(e => e.id === id) || null; },
    saveEntry(entry) {
      return update(d => {
        const i = d.entries.findIndex(e => e.id === entry.id);
        if (i >= 0) d.entries[i] = entry; else d.entries.push(entry);
      });
    },
    deleteEntry(id) { return update(d => { d.entries = d.entries.filter(e => e.id !== id); }); },

    /* Borrador: el registro que se está rellenando ahora mismo. */
    getDraft() { return read().draft; },
    saveDraft(draft) { return update(d => { d.draft = draft; }); },
    clearDraft() { return update(d => { d.draft = null; }); },

    /* Copias de seguridad. */
    exportJSON() {
      const d = read();
      return JSON.stringify({ app: 'triangulo', version: 1, exportedAt: new Date().toISOString(), entries: d.entries }, null, 2);
    },
    importJSON(text) {
      const parsed = JSON.parse(text);
      const incoming = Array.isArray(parsed) ? parsed : parsed.entries;
      if (!Array.isArray(incoming)) throw new Error('El archivo no tiene el formato esperado.');
      let added = 0;
      update(d => {
        incoming.forEach(e => {
          if (!e || !e.id || !e.createdAt) return;
          if (!d.entries.some(x => x.id === e.id)) { d.entries.push(e); added++; }
        });
      });
      return added;
    },
    clearAll() {
      memory = null;
      try { localStorage.removeItem(KEY); } catch (e) { /* nada que borrar */ }
    }
  };
})();
