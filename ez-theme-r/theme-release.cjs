const { version } = require('./package.json');
// Xboard uses this value as both the installed directory and the public URL segment.
const themeName = 'Whale-Network';
if (!/^[A-Za-z0-9_-]+$/.test(themeName)) throw new Error('Theme directory name must be URL-safe');
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid theme release version');
module.exports = {
  themeName,
  version,
  publicPath: '/theme/' + encodeURIComponent(themeName) + '/',
  archiveName: 'Whale-Network-Xboard-v' + version + '.zip',
};
