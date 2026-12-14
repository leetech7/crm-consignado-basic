import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { calculateChannelRps, calculateStoreValue, calculateTotalRps } from "./channelRps";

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

describe("Valor loja = Saldo A × % Loja RPS", () => {
  test("aplica a porcentagem sobre Saldo A", () => {
    strictEqual(calculateStoreValue(8000, 2.5), 200);
    strictEqual(calculateStoreValue(9000, 2.5), 225);
    strictEqual(calculateStoreValue(9000, 5), 450);
  });
  test("preserva duas casas decimais da taxa e arredonda o valor", () => {
    strictEqual(calculateStoreValue(12345.67, 1.23), 151.85);
  });
  test("taxa vazia ou saldo zero retorna zero", () => {
    strictEqual(calculateStoreValue(8000, 0), 0);
    strictEqual(calculateStoreValue(0, 2.5), 0);
  });
});

test("Total RPS soma RPS canal e Valor loja", () => {
  strictEqual(calculateTotalRps(250, 200), 450);
  strictEqual(calculateTotalRps(151.85, 78.12), 229.97);
  strictEqual(calculateTotalRps(250, 0), 250);
  strictEqual(calculateTotalRps(0, 200), 200);
});