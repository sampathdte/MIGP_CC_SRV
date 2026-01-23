function base64Nonce(len = 16) {
  const buf = Buffer.alloc(len);
  for (let i = 0; i < len; i++) buf[i] = Math.floor(Math.random() * 256);
  return buf.toString('base64');
}

function isoNow() {
  return new Date().toISOString();
}

function buildWsseHeader(headerNode, wsse) {
  const username = wsse.User || wsse.username || wsse.UserName;
  const password = wsse.Password || wsse.password;
  if (!username || !password) throw new Error('Missing wsse.username or wsse.password in config.');

  const nonce = base64Nonce();
  const created = isoNow();
  const includeCreated = false
  const passwordType = 'PasswordText';

  const security = headerNode.ele('wsse:Security', {
    'soapenv:mustUnderstand': '1',
    'xmlns:wsse': 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd',
    'xmlns:wsu': 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd'
  });

  const usernameToken = security.ele('wsse:UsernameToken');
  usernameToken.ele('wsse:Username').txt(String(username));
  
  const passwordEl = usernameToken.ele('wsse:Password', {
    'Type': `http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#${passwordType}`
  });
  passwordEl.txt(String(password));

  const nonceEl = usernameToken.ele('wsse:Nonce', {
    'EncodingType': 'http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary'
  });
  nonceEl.txt(nonce);

  if (includeCreated) {
    usernameToken.ele('wsu:Created').txt(created);
  }
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

module.exports = { buildWsseHeader };
