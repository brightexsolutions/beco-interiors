import { createServer } from 'node:http';
import { google } from 'googleapis';
import { DRIVE_SCOPE } from './google-store';

/**
 * pnpm backup:authorize
 *
 * One time, on a laptop: signs in as becointeriorsdev@gmail.com and prints
 * the refresh token the backup workflow uses. Needs BACKUP_GOOGLE_CLIENT_ID
 * and BACKUP_GOOGLE_CLIENT_SECRET from a Desktop app OAuth client in Beco's
 * Google Cloud project. See docs/DEPLOYMENT.md, Backups.
 *
 * The token goes straight into the GitHub secret and nowhere else: not a
 * file, not a chat, not the repository.
 */

const PORT = 53682;
const REDIRECT = `http://127.0.0.1:${PORT}`;

const main = async () => {
  const id = process.env.BACKUP_GOOGLE_CLIENT_ID;
  const secret = process.env.BACKUP_GOOGLE_CLIENT_SECRET;
  if (!id || !secret) {
    console.error('Set BACKUP_GOOGLE_CLIENT_ID and BACKUP_GOOGLE_CLIENT_SECRET first.');
    process.exit(2);
  }
  const client = new google.auth.OAuth2(id, secret, REDIRECT);
  const url = client.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: [DRIVE_SCOPE] });

  const code = await new Promise<string>((resolve, reject) => {
    const server = createServer((req, res) => {
      const params = new URL(req.url ?? '/', REDIRECT).searchParams;
      const got = params.get('code');
      res.end(got ? 'Signed in. You can close this tab.' : `Sign in failed: ${params.get('error') ?? 'no code'}`);
      server.close();
      if (got) resolve(got);
      else reject(new Error(params.get('error') ?? 'No code returned'));
    }).listen(PORT, '127.0.0.1');
    console.log('Open this link and sign in as becointeriorsdev@gmail.com:\n');
    console.log(url);
  });

  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) {
    console.error('Google returned no refresh token. Remove the app at myaccount.google.com/permissions and run this again.');
    process.exit(1);
  }
  console.log('\nRefresh token, for the BACKUP_GOOGLE_REFRESH_TOKEN secret:\n');
  console.log(tokens.refresh_token);
};

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
