import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test } from "vitest";
import { CombatRoundProvider } from "@/components/combat/CombatRoundProvider";
import { CharacterContext, useCharacterContext, useCombatRoundContext } from "@/lib/context";
import { useCharacter } from "./useCharacter";
import { regainRageUse, useToggleRage } from "./useRage";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let api: {
  toggle: () => void;
  round: ReturnType<typeof useCombatRoundContext>;
  char: ReturnType<typeof useCharacterContext>;
};

function Probe() {
  const toggle = useToggleRage();
  const round = useCombatRoundContext();
  const char = useCharacterContext();
  useEffect(() => {
    api = { toggle, round, char };
  });
  return null;
}
function App() {
  const char = useCharacter();
  return (
    <CharacterContext.Provider value={char}>
      <CombatRoundProvider>
        <Probe />
      </CombatRoundProvider>
    </CharacterContext.Provider>
  );
}

beforeEach(() => {
  localStorage.clear();
  container = document.createElement("div");
  root = createRoot(container);
  act(() => root.render(<App />));
});
afterEach(() => act(() => root.unmount()));

test("entering Rage spends a use and the Bonus Action, and is refused with none left", () => {
  const rage = () => api.char.character!.resources.rpiRages;
  const total = rage().total;
  act(() => api.round.setRound(1));
  act(() => api.toggle());
  expect(rage()).toMatchObject({ active: true, remaining: total - 1 });
  expect(api.round.used).toEqual(["bonus"]);

  act(() => api.toggle());
  expect(rage()).toMatchObject({ active: false, remaining: total - 1 });

  act(() => api.char.updateResources({ rpiRages: { ...rage(), remaining: 0, slots: rage().slots.map(() => false) } }));
  act(() => api.toggle());
  expect(rage().active).toBe(false);
});

test("a Short Rest gives back exactly one use, even with slots spent out of order", () => {
  const rages = { total: 3, remaining: 1, active: false, slots: [false, false, true] };
  expect(regainRageUse(rages)).toMatchObject({ remaining: 2, slots: [true, false, true] });
  const full = { total: 2, remaining: 2, active: false, slots: [true, true] };
  expect(regainRageUse(full)).toBe(full);
});
