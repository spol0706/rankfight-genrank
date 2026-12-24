/** @type {import("next").NextConfig} */
const config = {
  outputFileTracingIncludes: {
    "/**/opengraph-image": [
      "./node_modules/pretendard/dist/public/static/alternative/Pretendard-ExtraBold.ttf",
    ],
  },
};
export default config;
