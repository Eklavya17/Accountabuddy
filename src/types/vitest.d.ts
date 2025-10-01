type VitestTestFn = (...args: unknown[]) => void;

interface VitestMock {
  (...args: unknown[]): unknown;
  mockResolvedValue(value: unknown): VitestMock;
  mockResolvedValueOnce?(value: unknown): VitestMock;
  mockRejectedValue?(value: unknown): VitestMock;
  mockReturnValue?(value: unknown): VitestMock;
  mockImplementation?(fn: (...args: unknown[]) => unknown): VitestMock;
}

interface VitestExpect {
  (value: unknown): unknown;
  any: (ctor: unknown) => unknown;
}

declare module "vitest" {
  export type UserConfigExport = unknown;
  export const describe: VitestTestFn;
  export const it: VitestTestFn;
  export const expect: VitestExpect;
  export const beforeEach: VitestTestFn;
  export const vi: {
    fn: (...args: unknown[]) => VitestMock;
  };
}

declare module "vitest/config" {
  import type { UserConfigExport } from "vitest";
  export function defineConfig(config: UserConfigExport): UserConfigExport;
  export default function defineConfig(config: UserConfigExport): UserConfigExport;
}
