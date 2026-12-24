module.exports = () => ({
  plugins: {
    autoprefixer: true,
    cssnano: {
      preset: [
        'default',
        {
          discardComments: {
            removeAll: true
          },
          reduceIdents: true,
          cssDeclarationSorter: true
        }
      ]
    }
  }
});
