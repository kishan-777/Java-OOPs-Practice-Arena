import localtunnel from 'localtunnel';
import fs from 'fs';

(async () => {
  try {
    const tunnel = await localtunnel({ port: 5173 });
    console.log('PUBLIC_URL:', tunnel.url);
    fs.writeFileSync('tunnel_url.txt', tunnel.url);
    tunnel.on('close', () => {
      console.log('Tunnel closed');
    });
  } catch (err) {
    console.error('Error starting tunnel:', err);
  }
})();
