/** PM2 — ejecutar desde la raíz del proyecto: pm2 start deploy/vps/ecosystem.config.cjs */
module.exports = {
  apps: [
    {
      name: 'econopharma-api',
      cwd: './server',
      script: 'index.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
