module.exports = ({ env }) => ({
  upload: {
    config: {
      provider: 'cloudinary',
      providerOptions: {
        cloud_name: env('CLOUDINARY_NAME'),
        api_key: env('CLOUDINARY_KEY'),
        api_secret: env('CLOUDINARY_SECRET'),
      },
      actionOptions: {
        upload: {},
        delete: {},
      },
    },
  },
  graphql: {
    config: {
      endpoint: '/graphql',
      shadowCRUD: true,
      // The front only sends fixed queries: in production, no landing page
      // (playground) and no schema introspection.
      landingPage: false,
      depthLimit: 10,
      defaultLimit: 100,
      maxLimit: 100,
      apolloServer: {
        introspection: false,
      },
    },
  },
});
