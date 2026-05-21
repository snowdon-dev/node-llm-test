describe("config module_version", () => {
  it("uses 'dev' when __APP_VERSION__ is not defined", () => {
    const { module_version } = jest.requireActual("../config");
    expect(module_version).toBe("dev");
  });
});
