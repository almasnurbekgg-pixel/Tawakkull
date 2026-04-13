# Multi-stage build for production deployment
FROM node:18-alpine as builder

WORKDIR /app

# Copy bot dependencies
COPY bot/package*.json ./bot/
RUN cd bot && npm install --only=production

# Runtime stage
FROM node:18-alpine

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Copy built node_modules
COPY --from=builder /app/bot ./bot

# Create necessary directories
RUN mkdir -p logs backups

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('https').get('http://localhost:' + (process.env.PORT || 3001) + '/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the bot
CMD ["node", "bot/index.js"]
