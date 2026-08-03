import { describe, expect, test } from "vitest";
import {
  type DevAutoLoginEnv,
  evaluateDevAutoLogin,
  hostnameFromHostHeader,
} from "./dev-auto-login";

const FULL_ENV: DevAutoLoginEnv = {
  nodeEnv: "development",
  vercel: undefined,
  devAutoLogin: undefined,
  devOwnerEmail: "owner@dev.local",
  devOwnerPassword: "password123",
};

describe("evaluateDevAutoLogin", () => {
  test("returns true with full dev env + loopback host", () => {
    expect(evaluateDevAutoLogin(FULL_ENV, "localhost")).toBe(true);
  });

  test("returns false when NODE_ENV is production", () => {
    expect(
      evaluateDevAutoLogin({ ...FULL_ENV, nodeEnv: "production" }, "localhost"),
    ).toBe(false);
  });

  test("returns false when NODE_ENV is test (or anything not 'development')", () => {
    expect(
      evaluateDevAutoLogin({ ...FULL_ENV, nodeEnv: "test" }, "localhost"),
    ).toBe(false);
    expect(
      evaluateDevAutoLogin({ ...FULL_ENV, nodeEnv: undefined }, "localhost"),
    ).toBe(false);
  });

  test("returns false when VERCEL=1 (even on localhost)", () => {
    expect(
      evaluateDevAutoLogin({ ...FULL_ENV, vercel: "1" }, "localhost"),
    ).toBe(false);
  });

  test("returns false when DEV_AUTO_LOGIN=false (explicit opt-out)", () => {
    expect(
      evaluateDevAutoLogin({ ...FULL_ENV, devAutoLogin: "false" }, "localhost"),
    ).toBe(false);
  });

  test("returns false when DEV_OWNER_EMAIL is missing (fails closed)", () => {
    expect(
      evaluateDevAutoLogin(
        { ...FULL_ENV, devOwnerEmail: undefined },
        "localhost",
      ),
    ).toBe(false);
  });

  test("returns false when DEV_OWNER_PASSWORD is missing (fails closed)", () => {
    expect(
      evaluateDevAutoLogin(
        { ...FULL_ENV, devOwnerPassword: undefined },
        "localhost",
      ),
    ).toBe(false);
  });

  test("returns false on non-loopback hostnames", () => {
    expect(evaluateDevAutoLogin(FULL_ENV, "example.com")).toBe(false);
    expect(evaluateDevAutoLogin(FULL_ENV, "192.168.1.10")).toBe(false);
    expect(evaluateDevAutoLogin(FULL_ENV, "staging.kosmanager.app")).toBe(
      false,
    );
  });

  test("returns false when hostname is null (missing Host header)", () => {
    expect(evaluateDevAutoLogin(FULL_ENV, null)).toBe(false);
  });

  test("accepts all three loopback variants", () => {
    expect(evaluateDevAutoLogin(FULL_ENV, "localhost")).toBe(true);
    expect(evaluateDevAutoLogin(FULL_ENV, "127.0.0.1")).toBe(true);
    expect(evaluateDevAutoLogin(FULL_ENV, "::1")).toBe(true);
  });
});

describe("hostnameFromHostHeader", () => {
  test("strips the port from a typical Host header", () => {
    expect(hostnameFromHostHeader("localhost:3000")).toBe("localhost");
    expect(hostnameFromHostHeader("127.0.0.1:8080")).toBe("127.0.0.1");
  });

  test("returns the hostname unchanged when no port", () => {
    expect(hostnameFromHostHeader("localhost")).toBe("localhost");
  });

  test("handles bracketed IPv6", () => {
    expect(hostnameFromHostHeader("[::1]")).toBe("::1");
    expect(hostnameFromHostHeader("[::1]:3000")).toBe("::1");
  });

  test("is case-insensitive", () => {
    expect(hostnameFromHostHeader("LOCALHOST:3000")).toBe("localhost");
    expect(hostnameFromHostHeader("LocalHost")).toBe("localhost");
  });

  test("returns null for null/empty input", () => {
    expect(hostnameFromHostHeader(null)).toBeNull();
    expect(hostnameFromHostHeader("")).toBeNull();
  });
});
