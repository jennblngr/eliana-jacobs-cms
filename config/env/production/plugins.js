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
      // The front only sends fixed queries: in production, no playground
      // and no schema introspection. Both must be set to false here, since
      // this file is merged over config/plugins.js, where they are enabled.
      playgroundAlways: false,
      depthLimit: 10,
      defaultLimit: 100,
      amountLimit: 100,
      apolloServer: {
        introspection: false,
      },
    },
  },
});
