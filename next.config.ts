import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import type { NextConfig } from 'next';

const require = createRequire(import.meta.url);
const surfaceWebArtifactPath = require.resolve('@ankhorage/surface/web');
const ioniconsFontPath = require.resolve('@react-native-vector-icons/ionicons/fonts/Ionicons.ttf');

type WebpackCompilation = { emitAsset: (name: string, source: unknown) => void };
type WebpackCompiler = {
  readonly hooks: {
    readonly thisCompilation: {
      tap: (name: string, listener: (compilation: WebpackCompilation) => void) => void;
    };
  };
};

function ioniconsAssetNames(): readonly string[] {
  const names = new Set<string>();
  const contents = readFileSync(surfaceWebArtifactPath, 'utf8');
  for (const match of contents.matchAll(/\.\/(Ionicons-[a-z0-9]+\.ttf)/gu)) names.add(match[1]);
  return [...names];
}

const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingIncludes: {
    '/*': ['./examples/typescript/my-app/**/*'],
  },
  output: 'standalone',
  rewrites: async () =>
    ioniconsAssetNames().map(assetName => ({
      destination: `/_next/static/chunks/${assetName}`,
      source: `/${assetName}`,
    })),
  turbopack: {
    resolveAlias: { 'react-native': 'react-native-web' },
  },
  webpack: (configuration, { webpack }) => ({
    ...configuration,
    plugins: [
      ...(configuration.plugins ?? []),
      {
        apply(compiler: WebpackCompiler) {
          const assetNames = ioniconsAssetNames();
          compiler.hooks.thisCompilation.tap('AtlasZoraWebFontAssetsPlugin', compilation => {
            const source = new webpack.sources.RawSource(readFileSync(ioniconsFontPath));
            for (const assetName of assetNames)
              compilation.emitAsset(`static/chunks/${assetName}`, source);
          });
        },
      },
    ],
    resolve: {
      ...configuration.resolve,
      alias: { ...configuration.resolve.alias, 'react-native$': 'react-native-web' },
      extensions: ['.web.tsx', '.web.ts', '.web.js', ...(configuration.resolve.extensions ?? [])],
    },
  }),
};

export default nextConfig;
