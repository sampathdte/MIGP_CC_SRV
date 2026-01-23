const axios = require('axios');

async function postSoap({ url, xml, timeoutMs = 60000 }) {
  try {
    const resp = await axios.post(url, xml, {
      timeout: timeoutMs,
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'Accept': 'text/xml'
      }
    });
    return resp.data;
  } catch (e) {
    const status = e.response?.status;
    const body = e.response?.data;
    const msg = status ? `SOAP backend error ${status}` : 'SOAP backend unreachable';
    const details = body ? String(body).slice(0, 1200) : (e.message || '');
    const err = new Error(`${msg}: ${details}`);
    err.status = status || 502;
    throw err;
  }
}

module.exports = { postSoap };
