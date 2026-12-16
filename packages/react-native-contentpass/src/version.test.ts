import packageJson from '../package.json';
import { VERSION } from './version';

describe('VERSION', () => {
  it('matches the version in package.json (run scripts/sync-versions.js)', () => {
    expect(VERSION).toBe(packageJson.version);
  });
});
