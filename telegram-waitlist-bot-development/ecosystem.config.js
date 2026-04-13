module.exports = {
  apps: [
    {
      name: "tawakkul-bot",
      script: "./index.js",
      cwd: "./bot",
      instances: 1,
      exec_mode: "cluster",
      
      // Environment variables
      env: {
        NODE_ENV: "production",
        PORT: 3001,
        LOG_LEVEL: "info",
      },
      
      // Process management
      autorestart: true,
      max_memory_restart: "500M",
      max_restarts: 10,
      min_uptime: "10s",
      
      // Logs
      output: "./logs/out.log",
      error: "./logs/err.log",
      combine_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      
      // Graceful shutdown
      kill_timeout: 5000,
      
      // Monitoring
      watch: false,
      ignore_watch: ["node_modules", "data.json", "backups"],
    },
  ],

  // Cluster deployment
  deploy: {
    production: {
      user: "node",
      host: "your-server.com",
      ref: "origin/main",
      repo: "https://github.com/your-username/telegram-waitlist-bot.git",
      path: "/var/www/telegram-waitlist-bot",
      "post-deploy": "npm install && pm2 start ecosystem.config.js --env production",
    },
  },
};
