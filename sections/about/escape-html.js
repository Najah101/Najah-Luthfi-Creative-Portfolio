// Content goes into markup strings: a quote in an org or skill name must not end
// an attribute. Shared by experience-log.js (EDL) and skills-graph.js (nodes, inspector).
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
