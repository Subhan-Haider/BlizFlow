require('esbuild').buildSync({
  entryPoints: [require.resolve('./tools.js')],
  outfile: require('node:path').join(__dirname,'desktop.bundle.js'),
  bundle: true, platform: 'browser', minify: true, target: 'chrome130'
});
