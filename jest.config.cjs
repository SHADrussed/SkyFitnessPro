module.exports = {
  testEnvironment: "jsdom",
  transform: {
    "^.+\\.tsx?$": [
      "ts-jest",
      {
        tsconfig: {
          module: "CommonJS",
          moduleResolution: "Node",
          esModuleInterop: true,
        },
      },
    ],
  },
  moduleNameMapper: { "\\.css$": "<rootDir>/styleMock.cjs" },
};
