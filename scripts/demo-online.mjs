// DEMO on the VPS (reachable from any phone): reset the separate demo server, then open POS + Boss on this laptop.
// The demo server is "shopflow-demo" on the VPS (port 4001, its own demo.db with SAMPLE data);
// the shop's real server ("shopflow", quan.t160.men) is never touched.
// Usage: node scripts/demo-online.mjs [--no-reset]
//   --no-reset  keep today's demo data (e.g. re-open the windows during the defence)
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const DEMO_URL = process.env.DEMO_URL ?? 'https://demo.t160.men';
// SSH host: an alias in ~/.ssh/config (HostName, User, IdentityFile), or user@host via DEMO_VPS.
const VPS = process.env.DEMO_VPS ?? 'shopflow-vps';
const KEY = join(homedir(), '.ssh', 'shopflow_vps');
const win = process.platform === 'win32';
const log = (s = '') => console.log(s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findBrowser() {
  const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  const la = process.env.LOCALAPPDATA ?? '';
  return [
    join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(la, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ].find((p) => existsSync(p));
}

function primaryArea() {
  const fallback = { x: 0, y: 0, w: 1536, h: 816 };
  if (!win) return fallback;
  const r = spawnSync('powershell', ['-NoProfile', '-Command', 'Add-Type -AssemblyName System.Windows.Forms; $a=[System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea; "$($a.X) $($a.Y) $($a.Width) $($a.Height)"'], { encoding: 'utf8' });
  const [x, y, w, h] = String(r.stdout).trim().split(/\s+/).map(Number);
  return w > 0 && h > 0 ? { x, y, w, h } : fallback;
}

function openWindow(url, { width, height, x, y, profile }) {
  const browser = findBrowser();
  if (!browser) {
    if (win) spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    return;
  }
  const dir = join(tmpdir(), 'shopflow-demo-online', profile);
  mkdirSync(dir, { recursive: true });
  spawn(browser, [`--app=${url}`, `--user-data-dir=${dir}`, `--window-size=${width},${height}`, `--window-position=${x},${y}`, '--no-first-run', '--no-default-browser-check'], {
    stdio: 'ignore',
    detached: true,
  }).unref();
}

log('==============================================================');
log('  SHOPFLOW DEMO TRÊN VPS  ·  dữ liệu MẪU riêng, không đụng quán thật');
log('==============================================================');

if (!process.argv.includes('--no-reset')) {
  log('Đang tạo lại dữ liệu demo trên VPS (30 ngày 5–7 triệu, hôm nay vài triệu)...');
  const r = spawnSync('ssh', [...(existsSync(KEY) ? ['-i', KEY] : []), '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', VPS, 'shopflow-demo-reset'], { encoding: 'utf8' });
  log(String(r.stdout ?? '').trim());
  if (r.status !== 0) {
    log(String(r.stderr ?? '').trim());
    log('[!] Không tạo lại được dữ liệu trên VPS (mạng hoặc SSH). Vẫn mở demo với dữ liệu đang có.');
  }
}

let ok = false;
for (let i = 0; i < 20 && !ok; i++) {
  ok = await fetch(`${DEMO_URL}/api/health`, { signal: AbortSignal.timeout(5000) }).then((r) => r.ok).catch(() => false);
  if (!ok) await sleep(1500);
}
if (!ok) {
  log(`\n[!] ${DEMO_URL} chưa vào được. Kiểm tra mạng, hoặc dùng lối tắt DỰ PHÒNG chạy trên laptop.`);
  process.exit(1);
}

const a = primaryArea();
const bossW = Math.min(480, Math.round(a.w * 0.3));
openWindow(`${DEMO_URL}/pos/`, { width: a.w - bossW, height: a.h, x: a.x, y: a.y, profile: 'pos' });
openWindow(`${DEMO_URL}/boss/`, { width: bossW, height: a.h, x: a.x + a.w - bossW, y: a.y, profile: 'boss' });

log('');
log('==============================================================');
log('  ĐÃ MỞ. Máy chủ demo chạy trên VPS, cửa sổ này có thể đóng.');
log('--------------------------------------------------------------');
log(`  POS  (laptop, bên trái):   ${DEMO_URL}/pos/`);
log(`  Boss (laptop, bên phải):   ${DEMO_URL}/boss/`);
log(`  Boss (ĐIỆN THOẠI, 4G/wifi): ${DEMO_URL}/boss/`);
log('--------------------------------------------------------------');
log('  Tài khoản MẪU:');
log('    POS : Kim (thu ngân) PIN 1111 · Minh PIN 2222 · Hiền (chủ) PIN 3333');
log('    Boss: chu / chu123456');
log('==============================================================');
