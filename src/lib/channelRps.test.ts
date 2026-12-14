import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { calculateChannelRps } from "./channelRps";

describe("RPS canal = Valor bruto × Canal %", () => {
  test("aplica a porcentagem sobre o valor bruto", () => {
    strictEqual(calculateChannelRps(10000, 2.5), 250);
    strictEqual(calculateChannelRps(20000, 2.5), 500);
    strictEqual(calculateChannelRps(20000, 5), 1000);
  });
  test("arredonda o valor monetário para duas casas", () => {
    strictEqual(calculateChannelRps(12345.67, 1.23), 151.85);
  });
  test("canal vazio ou zero não gera RPS canal", () => {
    strictEqual(calculateChannelRps(10000, 0), 0);
    strictEqual(calculateChannelRps(0, 2.5), 0);
  });
});