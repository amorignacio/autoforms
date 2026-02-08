// Application configuration

const config = {
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || 'localhost',
    isDev: process.env.NODE_ENV !== 'production'
  },
  paths: {
    public: 'public',
    templates: 'templates',
    output: 'output'
  },
  forms: {
    form04: 'form04.pdf',
    form08: 'form08.pdf'
  }
};

export default config;
