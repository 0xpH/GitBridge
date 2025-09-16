// index.ts
import { serve } from "bun";
import axios from "axios";
import crypto from "crypto";
import "dotenv/config";

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";
const GITHUB_WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || "";


function verifyGitHubSignature(payload: string, signature: string): boolean {
  if (!GITHUB_WEBHOOK_SECRET) {
    console.log("⚠️  Warning: GITHUB_WEBHOOK_SECRET not set, skipping signature verification");
    return true;
  }

  const hmac = crypto.createHmac('sha256', GITHUB_WEBHOOK_SECRET);
  const digest = hmac.update(payload, 'utf8').digest('hex');
  const expectedSignature = `sha256=${digest}`;

  return crypto.timingSafeEqual(
    Buffer.from(signature, 'utf8'),
    Buffer.from(expectedSignature, 'utf8')
  );
}

function formatIssueEmbed(issue: any, action: string, repo: string) {
  const colors: Record<string, number> = {
    opened: 0x00ff00,
    edited: 0xffa500,
    closed: 0xff0000,
    reopened: 0x00ff00
  };

  const titleMap: Record<string, string> = {
    opened: `Issue opened in ${repo}`,
    edited: `Issue edited in ${repo}`,
    closed: `Issue closed in ${repo}`,
    reopened: `Issue reopened in ${repo}`
  };

  return {
    title: titleMap[action] || `Issue ${action} in ${repo}`,
    description: issue.title,
    url: issue.html_url,
    color: colors[action] || 0x00d4aa,
    author: {
      name: issue.user.login,
      icon_url: `https://github.com/${issue.user.login}.png`
    },
    fields: [
      {
        name: "Issue",
        value: `#${issue.number}`,
        inline: true
      },
      {
        name: "State",
        value: issue.state,
        inline: true
      },
      {
        name: "Labels",
        value: issue.labels && issue.labels.length > 0
          ? issue.labels.map((label: any) => `\`${label.name}\``).join(", ")
          : "No labels",
        inline: false
      }
    ],
    footer: {
      text: "GitHub Issues",
      icon_url: "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png"
    },
    timestamp: new Date().toISOString()
  };
}

function formatPullRequestEmbed(pr: any, action: string, repo: string) {
  const colors: Record<string, number> = {
    opened: 0x00ff00,
    edited: 0xffa500,
    closed: 0xff0000,
    reopened: 0x00ff00,
    merged: 0x800080
  };

  const titleMap: Record<string, string> = {
    opened: `PR opened in ${repo}`,
    edited: `PR edited in ${repo}`,
    closed: `PR closed in ${repo}`,
    reopened: `PR reopened in ${repo}`,
    merged: `PR merged in ${repo}`
  };

  return {
    title: titleMap[action] || `PR ${action} in ${repo}`,
    description: pr.title,
    url: pr.html_url,
    color: colors[action] || 0x00d4aa,
    author: {
      name: pr.user.login,
      icon_url: `https://github.com/${pr.user.login}.png`
    },
    fields: [
      {
        name: "Pull Request",
        value: `#${pr.number}`,
        inline: true
      },
      {
        name: "State",
        value: pr.merged ? "merged" : pr.state,
        inline: true
      },
      {
        name: "Branch",
        value: `${pr.head.ref} → ${pr.base.ref}`,
        inline: true
      },
      {
        name: "Changes",
        value: `${pr.additions} additions, ${pr.deletions} deletions`,
        inline: true
      },
      {
        name: "Reviewers",
        value: pr.requested_reviewers && pr.requested_reviewers.length > 0
          ? pr.requested_reviewers.map((reviewer: any) => `@${reviewer.login}`).join(", ")
          : "No reviewers",
        inline: false
      }
    ],
    footer: {
      text: "GitHub Pull Requests",
      icon_url: "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png"
    },
    timestamp: new Date().toISOString()
  };
}

console.log("🚀 GitHub to Discord bridge server starting on port 3000");

serve({
  port: 3000,
  hostname: "127.0.0.1",
  fetch: async (req) => {
    const timestamp = new Date().toISOString();
    console.log(`\n[${timestamp}] 📨 Incoming request: ${req.method} ${req.url}`);
    if (req.method !== "POST") {
      console.log(`❌ Method not allowed: ${req.method}`);
      return new Response("Method not allowed", { status: 405 });
    }

    const signature = req.headers.get("x-hub-signature-256");
    const rawBody = await req.text();
    
    console.log(`📄 Raw body length: ${rawBody.length}`);
    console.log(`🔑 Signature: ${signature ? 'present' : 'missing'}`);
    
    if (signature && !verifyGitHubSignature(rawBody, signature)) {
      console.log(`🚫 Invalid webhook signature`);
      return new Response("Unauthorized", { status: 401 });
    }

    const event = req.headers.get("x-github-event");
    console.log(`📋 GitHub event type: ${event || 'none'}`);

    if (!event || !["push", "issues", "pull_request"].includes(event)) {
      console.log(`⏭️  Ignoring unsupported event: ${event}`);
      return new Response("Ignored event", { status: 200 });
    }

    let body;
    try {
      body = JSON.parse(rawBody);
    } catch (error) {
      console.log(`❌ JSON Parse Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      console.log(`📄 Raw body preview: ${rawBody.substring(0, 200)}...`);
      return new Response("Invalid JSON payload", { status: 400 });
    }
    
    let embeds = [];

    if (event === "push") {
      const commits = body.commits || [];
      const repo = body.repository?.full_name || "unknown/repo";
      const pusher = body.pusher?.name || "unknown";

      console.log(`📦 Repository: ${repo}`);
      console.log(`👤 Pusher: ${pusher}`);
      console.log(`📝 Commits received: ${commits.length}`);

      if (commits.length === 0) {
        console.log(`⚠️  No commits in push event`);
        return new Response("No commits", { status: 200 });
      }

      console.log(`🔄 Processing ${commits.length} commit(s) for Discord...`);

      embeds = commits.map((commit: any, index: number) => {
        console.log(`  📄 Commit ${index + 1}: ${commit.id.substring(0, 7)} by ${commit.author.name}`);
        console.log(`      Message: ${commit.message}`);
        const commitId = commit.id.substring(0, 7);
        const timestamp = new Date(commit.timestamp).toISOString();

        return {
          title: `New commit to ${repo}`,
          description: commit.message,
          color: 0x00d4aa,
          author: {
            name: commit.author.name,
            icon_url: `https://github.com/${commit.author.username}.png`
          },
          fields: [
            {
              name: "Commit",
              value: `[\`${commitId}\`](${commit.url})`,
              inline: true
            },
            {
              name: "Repository",
              value: repo,
              inline: true
            },
            {
              name: "Files changed",
              value: `${commit.added.length + commit.removed.length + commit.modified.length} files`,
              inline: true
            }
          ],
          footer: {
            text: "GitHub",
            icon_url: "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png"
          },
          timestamp
        };
      });
    } else if (event === "issues") {
      const action = body.action;
      const issue = body.issue;
      const repo = body.repository?.full_name || "unknown/repo";

      console.log(`📦 Repository: ${repo}`);
      console.log(`🐛 Issue action: ${action}`);
      console.log(`📝 Issue #${issue.number}: ${issue.title} by ${issue.user.login}`);

      if (["opened", "edited", "closed", "reopened"].includes(action)) {
        embeds = [formatIssueEmbed(issue, action, repo)];
      }
    } else if (event === "pull_request") {
      const action = body.action;
      const pr = body.pull_request;
      const repo = body.repository?.full_name || "unknown/repo";

      console.log(`📦 Repository: ${repo}`);
      console.log(`🔄 PR action: ${action}`);
      console.log(`📝 PR #${pr.number}: ${pr.title} by ${pr.user.login}`);

      if (["opened", "edited", "closed", "reopened", "merged"].includes(action)) {
        embeds = [formatPullRequestEmbed(pr, action, repo)];
      }
    }

    if (embeds.length > 0) {
      const embedsToSend = embeds.slice(0, 10);
      console.log(`🎯 Sending ${embedsToSend.length} embed(s) to Discord...`);

      try {
        await axios.post(DISCORD_WEBHOOK_URL, {
          embeds: embedsToSend
        });
        console.log(`✅ Successfully sent to Discord!`);
      } catch (error) {
        console.error(`❌ Failed to send to Discord:`, error instanceof Error ? error.message : 'Unknown error');
        throw error;
      }
    }

    console.log(`🎉 Request processed successfully\n`);
    return new Response("OK", { status: 200 });
  },
});
