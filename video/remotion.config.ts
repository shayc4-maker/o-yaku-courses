import { Config } from '@remotion/cli/config';
import fs from 'node:fs';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
// Cloud sessions ship a Playwright headless shell (version varies); locally Remotion downloads its own.
const root = '/opt/pw-browsers';
try {
  const dir = fs.readdirSync(root).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop();
  const bin = dir && ['chrome-linux/headless_shell', 'chrome-headless-shell-linux64/chrome-headless-shell']
    .map((p) => `${root}/${dir}/${p}`).find((p) => fs.existsSync(p));
  if (bin) Config.setBrowserExecutable(bin);
} catch {
  /* not available — use Remotion's default browser */
}
