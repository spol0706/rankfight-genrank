/** @type {import("next").NextConfig} */
const config = {
  outputFileTracingIncludes: {
    "/og": [
      "./node_modules/pretendard/dist/public/static/alternative/Pretendard-ExtraBold.ttf",
    ],
  },
};
export default config;
