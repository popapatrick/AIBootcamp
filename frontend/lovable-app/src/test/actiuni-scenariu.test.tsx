import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ActiuniBara from "@/components/actiuni/ActiuniBara";
import { scrierePermisa } from "@/lib/scenarii";

vi.mock("@/components/actiuni/RacordarePanel", () => ({ default: () => <div role="region" aria-label="racordare" /> }));
vi.mock("@/components/actiuni/FireMutatePanel", () => ({ default: () => <div role="region" aria-label="fire" /> }));
vi.mock("@/components/actiuni/TraseuPanel", () => ({ default: () => <div role="region" aria-label="traseu" /> }));

const props = { harta: { setOverlay: vi.fn(), setClic: vi.fn() }, data: "2026-11-12", onSucces: vi.fn(), onVezi: vi.fn() };
afterEach(cleanup);

describe("map actions share scenario write permission", () => {
  it.each([
    ["Cerere racordare casă", "racordare"],
    ["Fire mutate", "fire"],
    ["Generează traseu ultima oră", "traseu"],
  ])("disables %s in extreme and enables it in normal", (name, panel) => {
    const { rerender } = render(<ActiuniBara {...props} readOnly={!scrierePermisa("extrem")} />);
    const button = screen.getByRole("button", { name });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(screen.queryByRole("region", { name: panel })).toBeNull();
    rerender(<ActiuniBara {...props} readOnly={!scrierePermisa("normal")} />);
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(screen.getByRole("region", { name: panel })).toBeInTheDocument();
  });
});
