   # Git Bride

   GitHub webhook to Discord bridge service built with Bun and TypeScript. Receives GitHub push events, issues, and pull requests, then forwards them to Discord with rich embed formatting.

   ## Features

   - 🚀 **Fast**: Built with Bun runtime
   - 📨 **Multi-Event Support**: Handles push events, issues, and pull requests
   - 🎨 **Rich Embeds**: Beautiful Discord notifications with author avatars and formatting
   - 🐛 **Issue Tracking**: Real-time notifications for opened, edited, closed, and reopened issues
   - 🔄 **Pull Request Updates**: Track PR creation, edits, merges, and status changes
   - 📝 **Detailed Logging**: Comprehensive console logging for debugging
   - 🔄 **Process Management**: PM2 support for production deployment
   - 🔐 **Security**: Webhook signature verification and localhost binding
   - 🌐 **Cloudflare Tunnel**: Support for secure deployment without exposing VPS IP

   ## 📁 Project Structure

   ```
   ├── 📄 .env.example
   ├── 📄 .gitignore
   ├── 📄 CONTRIBUTING.md
   ├── 📄 ecosystem.config.cjs
   ├── 📄 index.js
   ├── 📄 LICENSE
   ├── 📄 package.json
   ├── 📄 README.md
   └── 📄 tsconfig.json
   ```


   ## Installation

   ```bash
   bun install
   ```

   ## Development

   ```bash
   # Run in development mode
   bun run index.ts

   # Or use the npm script
   bun run start
   ```

   ## Production (PM2)

   ```bash
   # Start with PM2
   bun run pm2:start

   # View logs
   bun run pm2:logs

   # Monitor application
   bun run pm2:monit

   # Restart application
   bun run pm2:restart

   # Stop application
   bun run pm2:stop

   # Check application status
   pm2 status

   # Delete application
   bun run pm2:delete
   ```

   ### PM2 Configuration

   The application uses `ecosystem.config.cjs` for PM2 configuration. Environment variables can be set in:

   1. **Shell environment** (recommended for secrets):
      ```bash
      export DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
      export GITHUB_WEBHOOK_SECRET="your-secret-here"
      bun run pm2:start
      ```

   2. **Ecosystem file** (for development):
      ```javascript
      env: {
      DISCORD_WEBHOOK_URL: "your-webhook-url",
      GITHUB_WEBHOOK_SECRET: "your-secret"
      }
      ```

   ### Logging

   PM2 logs are stored in:
   - `./logs/out.log` - Standard output
   - `./logs/err.log` - Error logs
   - `./logs/combined.log` - Combined logs

   Use `bun run pm2:logs` to view real-time logs.

   ## Configuration

   ### Environment Variables
   Create a `.env` file or set environment variables:

   ```bash
   cp .env.example .env
   ```

   **Note:** For PM2 deployment, environment variables should be set in your shell environment or in the `ecosystem.config.cjs` file.

   ## Security Setup

   ### Cloudflare Tunnel (Recommended)
   For maximum security without exposing your VPS IP:

   1. **Setup Cloudflare Tunnel:**
      ```bash
      cloudflared tunnel create gh-bridge
      cloudflared tunnel route dns gh-bridge webhook.yourdomain.com
      ```

   2. **Configure tunnel service:**
      - Type: `HTTP`
      - URL: `localhost:3000`

   3. **Application automatically binds to localhost only** for security

   ### Traditional Setup (Less Secure)
   If not using Cloudflare Tunnel, ensure your firewall is properly configured.

   ## Webhook Setup

   1. **GitHub Repository Settings:**
      - Go to Settings → Webhooks → Add webhook
      - Payload URL: `https://webhook.yourdomain.com` (or your domain)
      - Content type: `application/json`
      - Secret: Use the same value as `GITHUB_WEBHOOK_SECRET`
      - Events: **Select "Let me select individual events"** and check:
      - ✅ **Pushes**
      - ✅ **Issues**
      - ✅ **Pull requests**

      *Alternatively, select "Send me everything" to receive all events.*

   2. **Supported Events:**

      **Push Events:**
      - Commit notifications with file changes
      - Author information and commit messages

      **Issues Events:**
      - Opened issues (green)
      - Edited issues (orange)
      - Closed issues (red)
      - Reopened issues (green)

      **Pull Request Events:**
      - Opened PRs (green)
      - Edited PRs (orange)
      - Closed PRs (red)
      - Reopened PRs (green)
      - Merged PRs (purple)

   3. **Security Features:**
      - ✅ Webhook signature verification
      - ✅ Localhost binding (127.0.0.1 only)
      - ✅ Event type validation
      - ✅ Comprehensive logging

   This project was created using `bun init` in bun v1.2.19. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.

   ## License
   This project is licensed under the [MIT License](LICENSE).