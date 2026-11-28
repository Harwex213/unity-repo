import { rspack } from "@rspack/core";

// Snapshot builds (scripts/snapshot.mjs) set WIREFRAMES_OUT_DIR,
// so a snapshot does not overwrite the dist folder of `npm run build`.
const outDir = process.env.WIREFRAMES_OUT_DIR;

export default {
  entry: {
    main: "./src/main.tsx",
  },
  output: {
    filename: "[name].[contenthash].js",
    cssFilename: "[name].[contenthash].css",
    clean: true,
    ...(outDir ? { path: outDir } : {}),
  },
  resolve: {
    extensions: ["...", ".ts", ".tsx"],
  },
  module: {
    parser: {
      "css/auto": {
        namedExports: false,
      },
    },
    rules: [
      {
        test: /\.tsx?$/,
        loader: "builtin:swc-loader",
        options: {
          jsc: {
            parser: {
              syntax: "typescript",
              tsx: true,
            },
            transform: {
              react: {
                runtime: "automatic",
              },
            },
          },
        },
        type: "javascript/auto",
      },
      {
        test: /\.css$/i,
        type: "css/auto",
      },
    ],
  },
  plugins: [
    new rspack.HtmlRspackPlugin({
      template: "./index.html",
      filename: "index.html",
      chunks: ["main"],
    }),
  ],
  performance: {
    hints: false,
  },
  devServer: {
    hot: true,
    // The OS picks a free port. A fixed port lets a forgotten server answer
    // with a stale bundle.
    port: 0,
  },
};
